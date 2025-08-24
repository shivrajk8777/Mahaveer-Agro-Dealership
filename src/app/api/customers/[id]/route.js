import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Customer from '@/models/Customer';
import Dealer from '@/models/Dealer';
import { verifyJwt } from '@/lib/jwt';

// GET - Get a specific customer
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = await verifyJwt(token);
    
    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Find the dealer associated with this user
    const dealer = await Dealer.findOne({ userId: decoded.id });
    if (!dealer) {
      return NextResponse.json({ error: 'Dealer not found' }, { status: 404 });
    }

    const { id } = params;

    // Find customer and ensure it belongs to this dealer
    const customer = await Customer.findOne({ 
      _id: id, 
      dealerId: dealer._id,
      isActive: true 
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json({ customer });

  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT - Update a customer
export async function PUT(request, { params }) {
  try {
    await connectToDatabase();
    
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = await verifyJwt(token);
    
    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Find the dealer associated with this user
    const dealer = await Dealer.findOne({ userId: decoded.id });
    if (!dealer) {
      return NextResponse.json({ error: 'Dealer not found' }, { status: 404 });
    }

    const { id } = params;
    const body = await request.json();

    // Find customer and ensure it belongs to this dealer
    const customer = await Customer.findOne({ 
      _id: id, 
      dealerId: dealer._id,
      isActive: true 
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Check if mobile number is being changed and if it already exists
    if (body.mobile && body.mobile !== customer.mobile) {
      const existingCustomer = await Customer.findOne({ 
        dealerId: dealer._id, 
        mobile: body.mobile,
        _id: { $ne: id } // Exclude current customer
      });

      if (existingCustomer) {
        return NextResponse.json({ 
          error: 'Customer with this mobile number already exists' 
        }, { status: 400 });
      }
    }

    // Update customer
    const updatedCustomer = await Customer.findByIdAndUpdate(
      id,
      { ...body },
      { new: true, runValidators: true }
    );

    return NextResponse.json({ 
      message: 'Customer updated successfully',
      customer: updatedCustomer 
    });

  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Soft delete a customer
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = await verifyJwt(token);
    
    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Find the dealer associated with this user
    const dealer = await Dealer.findOne({ userId: decoded.id });
    if (!dealer) {
      return NextResponse.json({ error: 'Dealer not found' }, { status: 404 });
    }

    const { id } = params;

    // Find customer and ensure it belongs to this dealer
    const customer = await Customer.findOne({ 
      _id: id, 
      dealerId: dealer._id,
      isActive: true 
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Soft delete by setting isActive to false
    await Customer.findByIdAndUpdate(id, { isActive: false });

    return NextResponse.json({ message: 'Customer deleted successfully' });

  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
