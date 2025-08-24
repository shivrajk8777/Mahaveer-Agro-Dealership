import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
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
  const user = await User.findById(payload.id, { password: 0 }).lean();
  if (!user) {
    return NextResponse.json({ success: false, message: 'User not found' }, { status: 401 });
  }

  return NextResponse.json({ 
    success: true, 
    user: { 
      id: payload.id, 
      email: payload.email, 
      name: payload.name, 
      role: payload.role,
      isActive: user.isActive ?? true,
      permissions: user.permissions || {}
    } 
  });
}

// POST /api/auth -> Login with { email, password }
export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, message: 'Email and password are required' }, { status: 400 });
    }

    await connectToDatabase();

    const user = await User.findOne({ email: email.toLowerCase() }).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }

    const token = await signJwt({ id: String(user._id), email: user.email, name: user.name || '', role: user.role || 'admin' }, '7d');

    return NextResponse.json({ success: true, token });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
