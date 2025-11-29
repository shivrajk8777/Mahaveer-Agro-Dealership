import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EmployeeRole from '@/models/EmployeeRole';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';
import bcrypt from 'bcryptjs';

// GET - Fetch all employees
export async function GET(request) {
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


    const employees = await User.find({ role: 'employee', isActive: true })
      .populate('employeeRole', 'roleName roleDescription')
      .populate('createdBy', 'name email firstName lastName')
      .populate('updatedBy', 'name email firstName lastName')
      .select('-password')
      .sort({ createdAt: -1 })
      .lean(); // Convert to plain JavaScript objects

    // Transform response to match expected format
    const transformedEmployees = employees.map(emp => {
      // Combine firstName and lastName for createdBy if available
      if (emp.createdBy && emp.createdBy.firstName && emp.createdBy.lastName) {
        emp.createdBy.name = `${emp.createdBy.firstName} ${emp.createdBy.lastName}`;
      }
      if (emp.updatedBy && emp.updatedBy.firstName && emp.updatedBy.lastName) {
        emp.updatedBy.name = `${emp.updatedBy.firstName} ${emp.updatedBy.lastName}`;
      }

      return {
        _id: emp._id,
        userName: emp.userName,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        phoneNumber: emp.phoneNumber,
        role: emp.employeeRole, // Map employeeRole to role for backward compatibility
        employeeRole: emp.employeeRole,
        createdBy: emp.createdBy,
        updatedBy: emp.updatedBy,
        isActive: emp.isActive,
        createdAt: emp.createdAt,
        updatedAt: emp.updatedAt
      };
    });

    return NextResponse.json({
      success: true,
      employees: transformedEmployees,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/employees error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch employees' },
      { status: 500 }
    );
  }
}

// POST - Create new employee
export async function POST(request) {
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

    const body = await request.json();
    const { userName, firstName, lastName, email, password, confirmPassword, phoneNumber, role } = body;

    // Validation
    if (!userName || !firstName || !lastName || !email || !password || !role) {
      return NextResponse.json(
        { success: false, message: 'All required fields must be filled' },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: 'Passwords do not match' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Check if username already exists
    const existingUsername = await User.findOne({ userName });
    if (existingUsername) {
      return NextResponse.json(
        { success: false, message: 'Username already exists' },
        { status: 400 }
      );
    }

    // Check if email already exists in User collection
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already exists' },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const employee = new User({
      userName,
      firstName,
      lastName,
      email: email.toLowerCase(),
      password: hashedPassword,
      phoneNumber,
      role: 'employee',
      employeeRole: role,
      createdBy: decoded.id,
    });

    await employee.save();

    await employee.populate('employeeRole', 'roleName roleDescription');
    await employee.populate('createdBy', 'name email firstName lastName');

    // Remove password from response and transform to match expected format
    const employeeObj = employee.toObject();
    delete employeeObj.password;
    employeeObj.role = employeeObj.employeeRole;

    return NextResponse.json({
      success: true,
      message: 'Employee created successfully',
      employee: employeeObj,
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/employees error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create employee' },
      { status: 500 }
    );
  }
}
