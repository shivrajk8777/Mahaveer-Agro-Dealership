import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Employee from '@/models/Employee';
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

    const employees = await Employee.find({ isActive: true })
      .populate('role', 'roleName roleDescription')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .select('-password')
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      employees: employees,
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
    const existingUsername = await Employee.findOne({ userName });
    if (existingUsername) {
      return NextResponse.json(
        { success: false, message: 'Username already exists' },
        { status: 400 }
      );
    }

    // Check if email already exists in Employee collection
    const existingEmail = await Employee.findOne({ email });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already exists' },
        { status: 400 }
      );
    }

    // Check if email already exists in User collection (dealers/distributors/admins)
    const existingUserEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingUserEmail) {
      return NextResponse.json(
        { success: false, message: 'Email already registered in the system' },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const employee = new Employee({
      userName,
      firstName,
      lastName,
      email,
      password: hashedPassword,
      phoneNumber,
      role,
      createdBy: decoded.id,
    });

    await employee.save();
    
    await employee.populate('role', 'roleName roleDescription');
    await employee.populate('createdBy', 'name email');

    // Remove password from response
    const employeeObj = employee.toObject();
    delete employeeObj.password;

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
