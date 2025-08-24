import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import SpareSerial from '@/models/SpareSerial';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch single spare serial number
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    const serial = await SpareSerial.findById(params.id)
      .populate('spare', 'name price image')
      .populate('createdBy', 'name email');

    if (!serial || !serial.isActive) {
      return NextResponse.json(
        { success: false, message: 'Spare serial number not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: serial,
    });
  } catch (error) {
    console.error('GET /api/spare-serials/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch spare serial number' },
      { status: 500 }
    );
  }
}

// DELETE - Delete spare serial number (soft delete)
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const serial = await SpareSerial.findById(params.id);
    if (!serial || !serial.isActive) {
      return NextResponse.json(
        { success: false, message: 'Spare serial number not found' },
        { status: 404 }
      );
    }

    // Soft delete - just mark as inactive
    serial.isActive = false;
    await serial.save();

    return NextResponse.json({
      success: true,
      message: 'Spare serial number deleted successfully',
    });

  } catch (error) {
    console.error('DELETE /api/spare-serials/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete spare serial number' },
      { status: 500 }
    );
  }
}
