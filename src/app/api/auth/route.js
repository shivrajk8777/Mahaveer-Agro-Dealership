import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { signJwt, verifyJwt } from '@/lib/jwt';

// GET /api/auth -> Verify token from Authorization: Bearer <token>
export async function GET(request) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.substring(7) : null;

  if (!token) {
    return NextResponse.json({ success: false, message: 'Missing token' }, { status: 401 });
  }

  const payload = await verifyJwt(token);
  if (!payload) {
    return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
  }

  // Get user with permissions
  await connectToDatabase();
  
  // Check if it's an employee or admin user
  if (payload.userType === 'employee') {
    const employee = await Employee.findById(payload.id)
      .populate('role', 'roleName menuPermissions')
      .select('-password')
      .lean();
    
    if (!employee) {
      return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 401 });
    }

    return NextResponse.json({ 
      success: true, 
      user: { 
        id: payload.id, 
        email: employee.email,
        userName: employee.userName,
        name: employee.firstName + ' ' + employee.lastName, 
        role: employee.role?.roleName || 'employee',
        userType: 'employee',
        isActive: employee.isActive ?? true,
        menuPermissions: employee.role?.menuPermissions || []
      } 
    });
  } else {
    const user = await User.findById(payload.id, { password: 0 }).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 401 });
    }

    const userRole = user.role || payload.role || 'admin';
    return NextResponse.json({ 
      success: true, 
      user: { 
        id: payload.id, 
        email: payload.email, 
        name: payload.name, 
        role: userRole,
        userType: userRole, // 'admin', 'dealer', 'distributor', etc.
        isActive: user.isActive ?? true,
        permissions: user.permissions || {},
        menuPermissions: [] // Users (admin/dealer/distributor) have access based on role filtering in header
      } 
    });
  }
}

// POST /api/auth -> Login with { email/username, password }
export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, message: 'Email/Username and password are required' }, { status: 400 });
    }

    await connectToDatabase();

    // First, try to find user (admin/dealer/distributor) by email
    const user = await User.findOne({ email: email.toLowerCase() }).lean();
    if (user) {
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
      }

      const userRole = user.role || 'admin';
      const token = await signJwt({ 
        id: String(user._id), 
        email: user.email, 
        name: user.name || '', 
        role: userRole,
        userType: userRole // 'admin', 'dealer', 'distributor', etc.
      }, '7d');

      return NextResponse.json({ success: true, token, userType: userRole });
    }

    // If not found, try to find employee by email or username
    const employee = await Employee.findOne({
      $or: [
        { email: email.toLowerCase() },
        { userName: email }
      ]
    }).populate('role', 'roleName menuPermissions').lean();

    if (!employee) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    if (!employee.isActive) {
      return NextResponse.json({ success: false, message: 'Account is inactive' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, employee.password);
    if (!valid) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    const token = await signJwt({ 
      id: String(employee._id), 
      email: employee.email,
      userName: employee.userName,
      name: employee.firstName + ' ' + employee.lastName,
      role: employee.role?.roleName || 'employee',
      userType: 'employee',
      menuPermissions: employee.role?.menuPermissions || []
    }, '7d');

    return NextResponse.json({ success: true, token, userType: 'employee' });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
