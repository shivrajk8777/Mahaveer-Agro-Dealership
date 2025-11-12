import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import SpareStock from '@/models/SpareStock';
import { verifyJwt } from '@/lib/jwt';

// PUT - Update spare stock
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
    const { spare, hasSerialNumber, quantity, serialNumbers, origin, date } = body;

    // Validation
    if (!spare || !origin || !date) {
      return NextResponse.json(
        { success: false, message: 'Spare, origin, and date are required' },
        { status: 400 }
      );
    }

    if (!hasSerialNumber && (!quantity || quantity <= 0)) {
      return NextResponse.json(
        { success: false, message: 'Valid quantity is required for items without serial numbers' },
        { status: 400 }
      );
    }

    if (hasSerialNumber && (!serialNumbers || serialNumbers.length === 0)) {
      return NextResponse.json(
        { success: false, message: 'At least one serial number is required for items with serial numbers' },
        { status: 400 }
      );
    }

    // Find and update stock
    const stock = await SpareStock.findById(id);
    
    if (!stock) {
      return NextResponse.json(
        { success: false, message: 'Stock not found' },
        { status: 404 }
      );
    }

    // Update fields
    stock.spare = spare;
    stock.hasSerialNumber = hasSerialNumber;
    stock.origin = origin;
    stock.date = date;
    stock.updatedBy = decoded.id;

    if (hasSerialNumber) {
      stock.serialNumbers = serialNumbers;
      stock.quantity = undefined;
    } else {
      stock.quantity = quantity;
      stock.serialNumbers = undefined;
    }

    await stock.save();
    
    await stock.populate('spare', 'name category image');
    await stock.populate('createdBy', 'name email');
    await stock.populate('updatedBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Stock updated successfully',
      stock: stock,
    });

  } catch (error) {
    console.error('PUT /api/spare-stocks/[id] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update stock' },
      { status: 500 }
    );
  }
}

// DELETE - Delete spare stock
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

    // Soft delete - set isActive to false
    const stock = await SpareStock.findByIdAndUpdate(
      id,
      { isActive: false, updatedBy: decoded.id },
      { new: true }
    );

    if (!stock) {
      return NextResponse.json(
        { success: false, message: 'Stock not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Stock deleted successfully',
    });

  } catch (error) {
    console.error('DELETE /api/spare-stocks/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete stock' },
      { status: 500 }
    );
  }
}
