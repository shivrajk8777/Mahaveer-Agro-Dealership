import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import ProductSerial from '@/models/ProductSerial';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch single product serial number
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    const serial = await ProductSerial.findById(params.id)
      .populate('product', 'name price image')
      .populate('createdBy', 'name email');

    if (!serial || !serial.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product serial number not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: serial,
    });
  } catch (error) {
    console.error('GET /api/product-serials/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch product serial number' },
      { status: 500 }
    );
  }
}

// DELETE - Delete product serial number (soft delete)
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

    const serial = await ProductSerial.findById(params.id);
    if (!serial || !serial.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product serial number not found' },
        { status: 404 }
      );
    }

    // Soft delete - just mark as inactive
    serial.isActive = false;
    await serial.save();

    return NextResponse.json({
      success: true,
      message: 'Product serial number deleted successfully',
    });

  } catch (error) {
    console.error('DELETE /api/product-serials/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete product serial number' },
      { status: 500 }
    );
  }
}
