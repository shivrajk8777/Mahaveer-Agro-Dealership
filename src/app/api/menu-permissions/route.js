import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EmployeeRole from '@/models/EmployeeRole';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch role with menu permissions
export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    const roleId = searchParams.get('roleId');

    if (roleId) {
      const role = await EmployeeRole.findById(roleId);
      if (!role) {
        return NextResponse.json(
          { success: false, message: 'Role not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        role: role,
      }, { status: 200 });
    }

    const roles = await EmployeeRole.find({ isActive: true })
      .select('roleName roleDescription menuPermissions')
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      roles: roles,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/menu-permissions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch permissions' },
      { status: 500 }
    );
  }
}

// POST - Update menu permissions for a role
export async function POST(request) {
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

    const body = await request.json();
    const { roleId, menuPermissions } = body;

    if (!roleId) {
      return NextResponse.json(
        { success: false, message: 'Role ID is required' },
        { status: 400 }
      );
    }

    const role = await EmployeeRole.findById(roleId);
    if (!role) {
      return NextResponse.json(
        { success: false, message: 'Role not found' },
        { status: 404 }
      );
    }

    console.log('Updating role:', role.roleName);
    console.log('Old permissions:', role.menuPermissions);
    console.log('New permissions:', menuPermissions);

    role.menuPermissions = menuPermissions || [];
    role.updatedBy = decoded.id;
    await role.save();

    console.log('Saved permissions:', role.menuPermissions);

    return NextResponse.json({
      success: true,
      message: 'Menu permissions updated successfully',
      role: role,
    }, { status: 200 });

  } catch (error) {
    console.error('POST /api/menu-permissions error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update permissions' },
      { status: 500 }
    );
  }
}
