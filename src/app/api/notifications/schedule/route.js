import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Notification from '@/models/Notification';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export async function POST(request) {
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

    const { enquiryId, employeeId, scheduledDate, title, message } = await request.json();

    if (!enquiryId || !scheduledDate) {
      return NextResponse.json({
        success: false,
        message: 'Enquiry ID and Scheduled Date are required'
      }, { status: 400 });
    }

    // Verify enquiry exists
    const enquiry = await Enquiry.findById(enquiryId);
    if (!enquiry) {
      return NextResponse.json({ success: false, message: 'Enquiry not found' }, { status: 404 });
    }

    // Determine recipient - use employeeId if specified, otherwise default to current logged-in user (decoded.id)
    let recipientId = (employeeId && employeeId.trim()) ? employeeId : decoded.id;

    if (employeeId && employeeId.trim()) {
      const employee = await User.findById(employeeId);
      if (!employee) {
        return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 404 });
      }
    }

    // Create scheduled notification
    const notification = await Notification.create({
      recipient: recipientId,
      type: 'enquiry_updated',
      title: title || 'Scheduled Enquiry Reminder',
      message: message || `Follow up on enquiry #${enquiry.enquiryNumber} from ${enquiry.name}`,
      enquiry: enquiryId,
      assignedBy: decoded.id,
      scheduledFor: new Date(scheduledDate),
      isScheduled: true,
    });

    return NextResponse.json({
      success: true,
      message: 'Notification scheduled successfully',
      notification,
    });
  } catch (error) {
    console.error('Error scheduling notification:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to schedule notification', error: error.message },
      { status: 500 }
    );
  }
}
