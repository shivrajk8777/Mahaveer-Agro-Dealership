import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// PATCH /api/users/[id]/status - Update user active status
export async function PATCH(request, { params }) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Check if user has permission to update user status
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Access denied. Only admins can update user status.' }, { status: 403 });
    }

    const { isActive } = await request.json();

    if (typeof isActive !== 'boolean') {
      return NextResponse.json({ success: false, message: 'isActive must be a boolean value' }, { status: 400 });
    }

    // Await params before using its properties
    const { id } = await params;
    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // Prevent deactivating admin users and self
    if (user.role === 'admin') {
      return NextResponse.json({ success: false, message: 'Cannot modify admin user status' }, { status: 403 });
    }

    if (requestingUser._id.toString() === id) {
      return NextResponse.json({ success: false, message: 'Cannot modify your own status' }, { status: 403 });
    }

    // Update user status
    user.isActive = isActive;
    await user.save();

    return NextResponse.json({ 
      success: true, 
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      user: {
        id: String(user._id),
        isActive: user.isActive,
        updatedAt: user.updatedAt
      }
    });

  } catch (err) {
    console.error('Update user status error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
