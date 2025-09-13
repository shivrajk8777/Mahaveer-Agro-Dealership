import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/users/[id] - Get specific user details
export async function GET(request, { params }) {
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

    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
    }

    // Await params before using its properties
    const { id } = await params;
    const user = await User.findById(id, { password: 0 }).lean();

    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    const formattedUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive ?? true,
      permissions: user.permissions || {},
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    return NextResponse.json({ success: true, user: formattedUser });

  } catch (err) {
    console.error('Fetch user error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// PATCH /api/users/[id] - Update user details and permissions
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

    // Check if user has permission to update users
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Access denied. Only admins can update users.' }, { status: 403 });
    }

    const { name, role, permissions, isActive } = await request.json();

    // Await params before using its properties
    const { id } = await params;
    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // Prevent admins from modifying other admins
    if (user.role === 'admin' && requestingUser._id.toString() !== id) {
      return NextResponse.json({ success: false, message: 'Cannot modify other admin users' }, { status: 403 });
    }

    // Update user fields
    if (name !== undefined) user.name = name;
    if (role !== undefined) {
      const validRoles = ['subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'];
      if (validRoles.includes(role)) {
        user.role = role;
      } else {
        return NextResponse.json({ success: false, message: 'Invalid role. Only subadmin, manager, manufacturing_plant, crm, and service_engineer roles are allowed.' }, { status: 400 });
      }
    }
    if (permissions !== undefined) user.permissions = permissions;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();

    return NextResponse.json({ 
      success: true, 
      message: 'User updated successfully',
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        permissions: user.permissions,
        updatedAt: user.updatedAt
      }
    });

  } catch (err) {
    console.error('Update user error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// DELETE /api/users/[id] - Delete user
export async function DELETE(request, { params }) {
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

    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Access denied. Only admins can delete users.' }, { status: 403 });
    }

    // Await params before using its properties
    const { id } = await params;
    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // Prevent deletion of admin users and self-deletion
    if (user.role === 'admin') {
      return NextResponse.json({ success: false, message: 'Cannot delete admin users' }, { status: 403 });
    }

    if (requestingUser._id.toString() === id) {
      return NextResponse.json({ success: false, message: 'Cannot delete your own account' }, { status: 403 });
    }

    await User.findByIdAndDelete(id);

    return NextResponse.json({ 
      success: true, 
      message: 'User deleted successfully'
    });

  } catch (err) {
    console.error('Delete user error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
