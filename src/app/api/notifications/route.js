import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Notification from '@/models/Notification';
import User from '@/models/User';
import Enquiry from '@/models/Enquiry';
import { verifyJwt } from '@/lib/jwt';

export async function GET(request) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;

    if (!token) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = await verifyJwt(token);
    if (!decoded || !decoded.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Check User collection
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unreadOnly') === 'true';

    // Build query - show unscheduled notifications OR scheduled notifications whose scheduled date/time has arrived
    const now = new Date();
    const query = {
      recipient: decoded.id,
      $or: [
        { isScheduled: false },
        { isScheduled: { $exists: false } },
        { isScheduled: null },
        { isScheduled: true, scheduledFor: { $lte: now } }
      ]
    };
    if (unreadOnly) {
      query.isRead = false;
    }

    // Fetch notifications
    const notifications = await Notification.find(query)
      .populate('assignedBy', 'firstName lastName email name')
      .populate('enquiry', 'enquiryNumber name')
      .sort({ createdAt: -1 })
      .limit(50);

    // Count unread notifications (only those whose scheduled time has arrived)
    const unreadCount = await Notification.countDocuments({
      recipient: decoded.id,
      isRead: false,
      $or: [
        { isScheduled: false },
        { isScheduled: { $exists: false } },
        { isScheduled: null },
        { isScheduled: true, scheduledFor: { $lte: now } }
      ]
    });

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch notifications', error: error.message },
      { status: 500 }
    );
  }
}
