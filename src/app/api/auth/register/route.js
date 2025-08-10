import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';

// POST /api/auth/register -> { name?, email, password }
export async function POST(request) {
  try {
    const { name = '', email, password, role = 'admin' } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ success: false, message: 'Email and password are required' }, { status: 400 });
    }

    await connectToDatabase();

    const existing = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existing) {
      return NextResponse.json({ success: false, message: 'Email already in use' }, { status: 409 });
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await User.create({ name, email: email.toLowerCase(), password: hash, role });

    return NextResponse.json({ success: true, user: { id: String(user._id), email: user.email, name: user.name, role: user.role } }, { status: 201 });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
