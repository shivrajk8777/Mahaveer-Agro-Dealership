import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Employee from '@/models/Employee';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';
import bcrypt from 'bcryptjs';

// PUT - Update employee
export async function PUT(request, { params }) {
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

    const { id } = params;
    const body = await request.json();
    const { userName, firstName, lastName, email, password, phoneNumber, role } = body;

    // Validation
    if (!userName || !firstName || !lastName || !email || !role) {
      return NextResponse.json(
        { success: false, message: 'All required fields must be filled' },
        { status: 400 }
      );
    }

    // Check if employee exists
    const employee = await Employee.findById(id);
    if (!employee) {
      return NextResponse.json(
        { success: false, message: 'Employee not found' },
        { status: 404 }
      );
    }

    // Check if username is taken by another employee
    const existingUsername = await Employee.findOne({ 
      userName,
      _id: { $ne: id }
    });
    if (existingUsername) {
      return NextResponse.json(
        { success: false, message: 'Username already exists' },
        { status: 400 }
      );
    }

    // Check if email is taken by another employee
    const existingEmail = await Employee.findOne({ 
      email,
      _id: { $ne: id }
    });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already exists' },
        { status: 400 }
      );
    }

    // Check if email is taken in User collection (dealers/distributors/admins)
    const existingUserEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingUserEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already registered in the system' },
        { status: 400 }
      );
    }

    // Update employee
    employee.userName = userName;
    employee.firstName = firstName;
    employee.lastName = lastName;
    employee.email = email;
    employee.phoneNumber = phoneNumber;
    employee.role = role;
    employee.updatedBy = decoded.id;

    // Update password if provided
    if (password && password.trim() !== '') {
      if (password.length < 6) {
        return NextResponse.json(
          { success: false, message: 'Password must be at least 6 characters' },
          { status: 400 }
        );
      }
      employee.password = await bcrypt.hash(password, 10);
    }

    await employee.save();
    await employee.populate('role', 'roleName roleDescription');
    await employee.populate('createdBy', 'name email');
    await employee.populate('updatedBy', 'name email');

    // Remove password from response
    const employeeObj = employee.toObject();
    delete employeeObj.password;

    return NextResponse.json({
      success: true,
      message: 'Employee updated successfully',
      employee: employeeObj,
    }, { status: 200 });

  } catch (error) {
    console.error('PUT /api/employees/[id] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update employee' },
      { status: 500 }
    );
  }
}

// DELETE - Delete employee
export async function DELETE(request, { params }) {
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

    const { id } = params;

    // Check if employee exists
    const employee = await Employee.findById(id);
    if (!employee) {
      return NextResponse.json(
        { success: false, message: 'Employee not found' },
        { status: 404 }
      );
    }

    // Soft delete
    employee.isActive = false;
    employee.updatedBy = decoded.id;
    await employee.save();

    return NextResponse.json({
      success: true,
      message: 'Employee deleted successfully',
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE /api/employees/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete employee' },
      { status: 500 }
    );
  }
}
