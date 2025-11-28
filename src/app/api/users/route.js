import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/users - Fetch all users (admin only)
export async function GET(request) {
  try {
    await connectToDatabase();

    // Verify authorization
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;

    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Check if user has permission to view users
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Access denied. Only admins can view users.' }, { status: 403 });
    }

    // Fetch all users except passwords
    const users = await User.find({}, { password: 0 })
      .sort({ createdAt: -1 })
      .lean();

    // Format the response
    const formattedUsers = users.map(user => {
      const displayName = user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : (user.name || '');

      return {
        id: String(user._id),
        name: displayName,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isActive: user.isActive ?? true,
        permissions: user.permissions || {},
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };
    });

    return NextResponse.json({
      success: true,
      users: formattedUsers,
      total: formattedUsers.length
    });

  } catch (err) {
    console.error('Fetch users error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
