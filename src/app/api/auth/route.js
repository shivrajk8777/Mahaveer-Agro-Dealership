import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import EmployeeRole from '@/models/EmployeeRole';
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

  // Query User collection and populate employeeRole if needed
  const user = await User.findById(payload.id)
    .populate('employeeRole', 'roleName menuPermissions')
    .select('-password')
    .lean();

  if (!user) {
    return NextResponse.json({ success: false, message: 'User not found' }, { status: 401 });
  }

  // Build response based on user role
  if (user.role === 'employee') {
    return NextResponse.json({
      success: true,
      user: {
        id: payload.id,
        email: user.email,
        userName: user.userName,
        name: user.firstName + ' ' + user.lastName,
        role: 'employee',
        roleName: user.employeeRole?.roleName || 'Employee',
        userType: 'employee',
        isActive: user.isActive ?? true,
        menuPermissions: user.employeeRole?.menuPermissions || []
      }
    });
  } else {
    const userRole = user.role || payload.role || 'admin';
    // For admin/dealer/distributor, combine firstName and lastName if available, fallback to name
    const displayName = user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : (user.name || payload.name || '');

    return NextResponse.json({
      success: true,
      user: {
        id: payload.id,
        email: payload.email,
        name: displayName,
        firstName: user.firstName,
        lastName: user.lastName,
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

    // Find user by email or userName (for employees) in User collection
    const user = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { userName: email }
      ]
    }).populate('employeeRole', 'roleName menuPermissions').lean();

    if (!user) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ success: false, message: 'Account is inactive' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    // Build token payload based on user role
    let tokenPayload;
    let userType;

    if (user.role === 'employee') {
      tokenPayload = {
        id: String(user._id),
        email: user.email,
        userName: user.userName,
        name: user.firstName + ' ' + user.lastName,
        firstName: user.firstName,
        lastName: user.lastName,
        role: 'employee',
        roleName: user.employeeRole?.roleName || 'Employee',
        userType: 'employee',
        menuPermissions: user.employeeRole?.menuPermissions || []
      };
      userType = 'employee';
    } else {
      const userRole = user.role || 'admin';
      const displayName = user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : (user.name || '');

      tokenPayload = {
        id: String(user._id),
        email: user.email,
        name: displayName,
        firstName: user.firstName,
        lastName: user.lastName,
        role: userRole,
        userType: userRole
      };
      userType = userRole;
    }

    const token = await signJwt(tokenPayload, '7d');

    return NextResponse.json({ success: true, token, userType });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ success: false, message: err.message || 'Server error' }, { status: 500 });
  }
}
