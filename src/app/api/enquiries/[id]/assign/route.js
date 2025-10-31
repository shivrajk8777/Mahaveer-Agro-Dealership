import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import Notification from '@/models/Notification';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { verifyJwt } from '@/lib/jwt';

export async function POST(request, { params }) {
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

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // Only admin can assign enquiries
    if (currentUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Only admin can assign enquiries' }, { status: 403 });
    }

    const { id } = params;
    const { employeeId } = await request.json();

    if (!employeeId) {
      return NextResponse.json({ success: false, message: 'Employee ID is required' }, { status: 400 });
    }

    // Check if employee exists (check both User and Employee collections)
    let employee = await User.findById(employeeId);
    if (!employee) {
      employee = await Employee.findById(employeeId);
      if (!employee) {
        return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 404 });
      }
    }

    // Find and update enquiry
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return NextResponse.json({ success: false, message: 'Enquiry not found' }, { status: 404 });
    }

    // Store previous assignee for notification
    const previousAssignee = enquiry.assignedTo;

    // Update enquiry - this replaces the previous assignedTo with the new one
    enquiry.assignedTo = employeeId;
    enquiry.updatedBy = currentUser._id;
    await enquiry.save();

    // If there was a previous assignee and it's different from the new one, notify them
    if (previousAssignee && previousAssignee.toString() !== employeeId.toString()) {
      await Notification.create({
        recipient: previousAssignee,
        type: 'enquiry_updated',
        title: 'Enquiry Reassigned',
        message: `Enquiry #${enquiry.enquiryNumber} from ${enquiry.name} has been reassigned to another employee.`,
        enquiry: enquiry._id,
        assignedBy: currentUser._id,
      });
    }

    // Create notification for the newly assigned employee
    await Notification.create({
      recipient: employeeId,
      type: 'enquiry_assigned',
      title: 'New Enquiry Assigned',
      message: `Enquiry #${enquiry.enquiryNumber} from ${enquiry.name} has been assigned to you.`,
      enquiry: enquiry._id,
      assignedBy: currentUser._id,
    });

    // Populate the assignedTo field for response
    await enquiry.populate('assignedTo', 'firstName lastName email');

    return NextResponse.json({
      success: true,
      message: 'Enquiry assigned successfully',
      enquiry,
    });
  } catch (error) {
    console.error('Error assigning enquiry:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to assign enquiry', error: error.message },
      { status: 500 }
    );
  }
}
