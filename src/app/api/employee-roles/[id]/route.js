import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EmployeeRole from '@/models/EmployeeRole';
import { verifyJwt } from '@/lib/jwt';

// PUT - Update employee role
export async function PUT(request, { params }) {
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

    const { id } = params;
    const body = await request.json();
    const { roleName, roleDescription, websiteUser } = body;

    // Validation
    if (!roleName || !roleDescription) {
      return NextResponse.json(
        { success: false, message: 'Role name and description are required' },
        { status: 400 }
      );
    }

    // Check if role exists
    const role = await EmployeeRole.findById(id);
    if (!role) {
      return NextResponse.json(
        { success: false, message: 'Role not found' },
        { status: 404 }
      );
    }

    // Check if another role with same name exists
    const existingRole = await EmployeeRole.findOne({ 
      roleName: { $regex: new RegExp('^' + roleName + '$', 'i') },
      _id: { $ne: id }
    });

    if (existingRole) {
      return NextResponse.json(
        { success: false, message: 'Role with this name already exists' },
        { status: 400 }
      );
    }

    // Update role
    role.roleName = roleName;
    role.roleDescription = roleDescription;
    role.websiteUser = websiteUser || false;
    role.updatedBy = decoded.id;

    await role.save();
    await role.populate('createdBy', 'name email');
    await role.populate('updatedBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Role updated successfully',
      role: role,
    }, { status: 200 });

  } catch (error) {
    console.error('PUT /api/employee-roles/[id] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update role' },
      { status: 500 }
    );
  }
}

// DELETE - Delete employee role
export async function DELETE(request, { params }) {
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

    const { id } = params;

    // Check if role exists
    const role = await EmployeeRole.findById(id);
    if (!role) {
      return NextResponse.json(
        { success: false, message: 'Role not found' },
        { status: 404 }
      );
    }

    // Soft delete
    role.isActive = false;
    role.updatedBy = decoded.id;
    await role.save();

    return NextResponse.json({
      success: true,
      message: 'Role deleted successfully',
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE /api/employee-roles/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete role' },
      { status: 500 }
    );
  }
}
