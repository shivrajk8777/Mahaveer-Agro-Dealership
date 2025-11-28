import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';

// POST /api/auth/seed -> guarded by SEED_SECRET env via header X-Seed-Secret
export async function POST(request) {
  const seedSecret = process.env.SEED_SECRET;
  if (!seedSecret) {
    return NextResponse.json({ success: false, message: 'Seeding disabled' }, { status: 403 });
  }
  const headerSecret = request.headers.get('x-seed-secret');
  if (headerSecret !== seedSecret) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { name, firstName, lastName, email, password = 'pass123', role = 'admin' } = await request.json();
    if (!email) {
      return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
    }

    await connectToDatabase();

    const existing = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existing) {
      return NextResponse.json({ success: true, message: 'User already exists', user: { id: String(existing._id), email: existing.email } });
    }

    const hash = await bcrypt.hash(password, 10);

    // Support both old (name) and new (firstName/lastName) format
    const userData = {
      email: email.toLowerCase(),
      password: hash,
      role
    };

    if (firstName && lastName) {
      userData.firstName = firstName;
      userData.lastName = lastName;
    } else if (name) {
      // Backward compatibility: split name into firstName and lastName
      const nameParts = name.split(' ');
      userData.firstName = nameParts[0] || 'Admin';
      userData.lastName = nameParts.slice(1).join(' ') || 'User';
    } else {
      userData.firstName = 'Admin';
      userData.lastName = 'User';
    }

    const user = await User.create(userData);

    const displayName = `${user.firstName} ${user.lastName}`;
    return NextResponse.json({
      success: true,
      user: {
        id: String(user._id),
        email: user.email,
        name: displayName,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    }, { status: 201 });
  } catch (err) {
    console.error('Seed error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
