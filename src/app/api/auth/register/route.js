import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import { verifyJwt, signJwt } from '@/lib/jwt';

export async function POST(request) {
  try {
    await connectToDatabase();

    // Verify that the requester is an admin
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.substring(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Check if the requester is an admin
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Only admins can create users' }, { status: 403 });
    }

    const { name, email, phone, role, password, confirmPassword, permissions } = await request.json();

    // Validation
    if (!name || !email || !phone || !role || !password || !confirmPassword) {
      return NextResponse.json({ success: false, message: 'All fields are required' }, { status: 400 });
    }

    if (password !== confirmPassword) {
      return NextResponse.json({ success: false, message: 'Passwords do not match' }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ success: false, message: 'Invalid email format' }, { status: 400 });
    }

    // Validate role - allow all valid roles except admin
    const validRoles = ['subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ success: false, message: 'Invalid role. Only subadmin, manager, manufacturing_plant, crm, and service_engineer roles are allowed.' }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existingUser) {
      return NextResponse.json({ success: false, message: 'User with this email already exists' }, { status: 409 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user with permissions
    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      isActive: true,
      permissions: permissions || {}, // Use provided permissions or empty object
    });

    return NextResponse.json({ 
      success: true, 
      message: 'User created successfully',
      user: {
        id: String(newUser._id),
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      }
    }, { status: 201 });

  } catch (err) {
    console.error('User creation error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}