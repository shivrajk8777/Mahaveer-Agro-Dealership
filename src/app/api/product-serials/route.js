import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import ProductSerial from '@/models/ProductSerial';
import Product from '@/models/Product';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all product serial numbers
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const productId = searchParams.get('productId') || '';
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 50;
    const skip = (page - 1) * limit;

    // Build query
    const query = { isActive: true };
    
    if (productId) {
      query.product = productId;
    }
    
    if (search) {
      query.$or = [
        { serialNumber: { $regex: search, $options: 'i' } },
      ];
    }

    // Fetch serial numbers with pagination
    const serials = await ProductSerial.find(query)
      .populate('product', 'name price image')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await ProductSerial.countDocuments(query);

    return NextResponse.json({
      success: true,
      data: serials,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalSerials: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('GET /api/product-serials error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch product serial numbers' },
      { status: 500 }
    );
  }
}

// POST - Create multiple product serial numbers
export async function POST(request) {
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

    const { productId, serialNumbers } = await request.json();

    // Validation
    if (!productId || !serialNumbers || !Array.isArray(serialNumbers)) {
      return NextResponse.json(
        { success: false, message: 'Product ID and serial numbers array are required' },
        { status: 400 }
      );
    }

    if (serialNumbers.length === 0) {
      return NextResponse.json(
        { success: false, message: 'At least one serial number is required' },
        { status: 400 }
      );
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    // Clean and validate serial numbers
    const cleanSerials = serialNumbers
      .map(sn => sn.trim().toUpperCase())
      .filter(sn => sn.length > 0);

    if (cleanSerials.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No valid serial numbers provided' },
        { status: 400 }
      );
    }

    // Check for duplicates in the input array
    const duplicatesInInput = cleanSerials.filter((item, index) => 
      cleanSerials.indexOf(item) !== index
    );

    if (duplicatesInInput.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Duplicate serial numbers in input: ${duplicatesInInput.join(', ')}` 
        },
        { status: 400 }
      );
    }

    // Check for existing serial numbers in database
    const existingSerials = await ProductSerial.find({
      serialNumber: { $in: cleanSerials },
      isActive: true
    }).populate('product', 'name');

    if (existingSerials.length > 0) {
      const existingDetails = existingSerials.map(es => 
        `${es.serialNumber} (Product: ${es.product.name})`
      );
      return NextResponse.json(
        { 
          success: false, 
          message: `Serial numbers already exist: ${existingDetails.join(', ')}` 
        },
        { status: 409 }
      );
    }

    // Create serial number documents
    const serialDocs = cleanSerials.map(serialNumber => ({
      product: productId,
      serialNumber,
      createdBy: decoded.id,
    }));

    // Bulk insert
    const createdSerials = await ProductSerial.insertMany(serialDocs);

    // Populate the created documents
    const populatedSerials = await ProductSerial.find({
      _id: { $in: createdSerials.map(cs => cs._id) }
    })
    .populate('product', 'name price image')
    .populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      message: `Successfully added ${createdSerials.length} serial numbers`,
      data: populatedSerials,
      summary: {
        total: createdSerials.length,
        product: product.name,
        serialNumbers: cleanSerials,
      }
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/product-serials error:', error);
    
    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { success: false, message: messages.join(', ') },
        { status: 400 }
      );
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      const duplicateKey = Object.keys(error.keyPattern)[0];
      const duplicateValue = error.keyValue[duplicateKey];
      return NextResponse.json(
        { success: false, message: `Serial number '${duplicateValue}' already exists` },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Failed to create product serial numbers' },
      { status: 500 }
    );
  }
}
