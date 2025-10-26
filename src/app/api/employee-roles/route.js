import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EmployeeRole from '@/models/EmployeeRole';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all employee roles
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

    const roles = await EmployeeRole.find({ isActive: true })
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      roles: roles,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/employee-roles error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch roles' },
      { status: 500 }
    );
  }
}

// POST - Create new employee role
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
    const { roleName, roleDescription, websiteUser } = body;

    // Validation
    if (!roleName || !roleDescription) {
      return NextResponse.json(
        { success: false, message: 'Role name and description are required' },
        { status: 400 }
      );
    }

    // Check if role already exists
    const existingRole = await EmployeeRole.findOne({ 
      roleName: { $regex: new RegExp('^' + roleName + '$', 'i') }
    });

    if (existingRole) {
      return NextResponse.json(
        { success: false, message: 'Role with this name already exists' },
        { status: 400 }
      );
    }

    const role = new EmployeeRole({
      roleName,
      roleDescription,
      websiteUser: websiteUser || false,
      createdBy: decoded.id,
    });

    await role.save();
    
    await role.populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Role created successfully',
      role: role,
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/employee-roles error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create role' },
      { status: 500 }
    );
  }
}
