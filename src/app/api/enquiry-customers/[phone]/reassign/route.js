import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { verifyJwt } from '@/lib/jwt';

// POST - Reassign customer to different employee (Admin only)
export async function POST(request, { params }) {
  try {
    await connectToDatabase();
    
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded || !decoded.id) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await User.findById(decoded.id).select('role');
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Only admin can reassign customers' },
        { status: 403 }
      );
    }

    const { phone } = params;
    const body = await request.json();
    const { newEmployeeId } = body;

    if (!newEmployeeId) {
      return NextResponse.json(
        { success: false, message: 'New employee ID is required' },
        { status: 400 }
      );
    }

    // Verify new employee exists
    const newEmployee = await Employee.findById(newEmployeeId);
    if (!newEmployee) {
      return NextResponse.json(
        { success: false, message: 'Employee not found' },
        { status: 404 }
      );
    }

    // Find and update customer
    const customer = await EnquiryCustomer.findOne({ 
      phone: phone,
      isActive: true 
    });

    if (!customer) {
      return NextResponse.json(
        { success: false, message: 'Customer not found' },
        { status: 404 }
      );
    }

    customer.assignedEmployee = newEmployeeId;
    customer.updatedBy = decoded.id;
    await customer.save();

    await customer.populate('assignedEmployee', 'firstName lastName email');

    return NextResponse.json({
      success: true,
      message: 'Customer reassigned successfully',
      customer: customer,
    }, { status: 200 });

  } catch (error) {
    console.error('POST /api/enquiry-customers/[phone]/reassign error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to reassign customer' },
      { status: 500 }
    );
  }
}
