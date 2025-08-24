import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Customer from '@/models/Customer';
import Dealer from '@/models/Dealer';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch customers for a specific dealer
export async function GET(request) {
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

    // Get query parameters for search and pagination
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const skip = (page - 1) * limit;

    // Build search query
    let query = { dealerId: dealer._id, isActive: true };
    
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    // Fetch customers with pagination
    const customers = await Customer.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const total = await Customer.countDocuments(query);

    return NextResponse.json({
      customers,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalCustomers: total,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Create a new customer
export async function POST(request) {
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

    const body = await request.json();
    const { fullName, mobile, email, address, city, state, pincode, registrationDate } = body;

    // Validate required fields
    if (!fullName || !mobile || !address) {
      return NextResponse.json({ 
        error: 'Missing required fields: fullName, mobile, and address are required' 
      }, { status: 400 });
    }

    // Check if customer with same mobile already exists for this dealer
    const existingCustomer = await Customer.findOne({ 
      dealerId: dealer._id, 
      mobile: mobile 
    });

    if (existingCustomer) {
      return NextResponse.json({ 
        error: 'Customer with this mobile number already exists' 
      }, { status: 400 });
    }

    // Create new customer
    const customer = new Customer({
      dealerId: dealer._id,
      fullName,
      mobile,
      email,
      address,
      city,
      state,
      pincode,
      registrationDate: registrationDate ? new Date(registrationDate) : new Date()
    });

    await customer.save();

    return NextResponse.json({ 
      message: 'Customer registered successfully',
      customer 
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
