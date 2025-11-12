import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Notification from '@/models/Notification';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { verifyJwt } from '@/lib/jwt';

export async function DELETE(request, { params }) {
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

    // Check both User and Employee collections
    let currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      currentUser = await Employee.findById(decoded.id);
      if (!currentUser) {
        return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
      }
    }

    const { id } = params;

    // Find and delete notification (only if it belongs to the current user)
    const notification = await Notification.findOneAndDelete({
      _id: id,
      recipient: decoded.id,
    });

    if (!notification) {
      return NextResponse.json({ success: false, message: 'Notification not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete notification', error: error.message },
      { status: 500 }
    );
  }
}
