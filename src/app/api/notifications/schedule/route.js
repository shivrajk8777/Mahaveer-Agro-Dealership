import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Notification from '@/models/Notification';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import Employee from '@/models/Employee';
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

    // Check both User and Employee collections
    let currentUser = await User.findById(decoded.id);
    let isEmployee = false;
    
    if (!currentUser) {
      currentUser = await Employee.findById(decoded.id);
      if (!currentUser) {
        return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
      }
      isEmployee = true;
    }

    const { enquiryId, employeeId, scheduledDate, title, message } = await request.json();

    if (!enquiryId || !scheduledDate) {
      return NextResponse.json({ 
        success: false, 
        message: 'Enquiry ID and Scheduled Date are required' 
      }, { status: 400 });
    }

    // Determine recipient based on role
    let recipientId = employeeId;
    
    // If employee (not admin), they can only schedule for themselves
    if (isEmployee || currentUser.role === 'employee') {
      recipientId = decoded.id;
    } else {
      // Admin must specify an employee
      if (!employeeId) {
        return NextResponse.json({ 
          success: false, 
          message: 'Employee ID is required for admin' 
        }, { status: 400 });
      }
      
      // Verify employee exists
      let employee = await User.findById(employeeId);
      if (!employee) {
        employee = await Employee.findById(employeeId);
        if (!employee) {
          return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 404 });
        }
      }
    }

    // Verify enquiry exists
    const enquiry = await Enquiry.findById(enquiryId);
    if (!enquiry) {
      return NextResponse.json({ success: false, message: 'Enquiry not found' }, { status: 404 });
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
