import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { verifyJwt } from '@/lib/jwt';
import CreatedProduct from '@/models/CreatedProduct';
import Product from '@/models/Product';
import mongoose from 'mongoose';

// GET - Fetch all created products
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const productId = searchParams.get('productId') || '';
    
    const skip = (page - 1) * limit;
    
    // Build query
    let query = { isActive: true };
    
    if (search) {
      query.$or = [
        { 'product.name': { $regex: search, $options: 'i' } },
        { productSerial: { $regex: search, $options: 'i' } },
        { 'spareParts.spareName': { $regex: search, $options: 'i' } },
        { 'spareParts.spareSerial': { $regex: search, $options: 'i' } }
      ];
    }
    
    if (productId) {
      query.product = productId;
    }
    
    // Fetch created products with populated data
    const createdProducts = await CreatedProduct.find(query)
      .populate('product', 'name image price')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    // Get total count
    const total = await CreatedProduct.countDocuments(query);
    
    return NextResponse.json({
      success: true,
      data: createdProducts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('GET /api/created-products error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch created products' },
      { status: 500 }
    );
  }
}

// POST - Create new product
export async function POST(request) {
  try {
    await connectToDatabase();
    
    // Verify JWT token
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }
    
    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    const { productId, productSerial, spareParts } = body;
    
    // Validate required fields
    if (!productId || !productSerial) {
      return NextResponse.json(
        { success: false, message: 'Product and product serial are required' },
        { status: 400 }
      );
    }
    
    // Ensure productSerial is a string and sanitize it
    const sanitizedProductSerial = String(productSerial).trim().toUpperCase();
    
    // Check if product exists
    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }
    
    // Check if product serial is already used
    const existingProduct = await CreatedProduct.findOne({
      productSerial: sanitizedProductSerial,
      isActive: true
    });
    
    if (existingProduct) {
      return NextResponse.json(
        { success: false, message: 'Product serial is already used in another product' },
        { status: 400 }
      );
    }
    
    // Validate spare parts if provided
    const validatedSpareParts = [];
    if (spareParts && spareParts.length > 0) {
      for (const sparePart of spareParts) {
        const { spareSerial } = sparePart;
        
        // Check if spare serial is already used in another product
        const existingSpareUsage = await CreatedProduct.findOne({
          'spareParts.spareSerial': spareSerial,
          isActive: true
        });
        
        if (existingSpareUsage) {
          return NextResponse.json(
            { success: false, message: `Spare serial ${spareSerial} is already used in another product` },
            { status: 400 }
          );
        }
        
        // Get spare name from spare serials collection
        const SpareSerial = mongoose.model('SpareSerial');
        const spareSerialDoc = await SpareSerial.findOne({ serialNumber: spareSerial, isActive: true }).populate('spare', 'name');
        
        if (!spareSerialDoc) {
          return NextResponse.json(
            { success: false, message: `Spare serial ${spareSerial} not found` },
            { status: 404 }
          );
        }
        
        validatedSpareParts.push({
          spareSerial: spareSerial,
          spareName: spareSerialDoc.spare.name
        });
      }
    }
    
    // Create the product
    const createdProduct = new CreatedProduct({
      product: productId,
      productSerial: sanitizedProductSerial,
      spareParts: validatedSpareParts,
      createdBy: decoded.id
    });
    
    await createdProduct.save();
    
    // Populate the created product for response
    await createdProduct.populate([
      { path: 'product', select: 'name image price' },
      { path: 'createdBy', select: 'name email' }
    ]);
    
    return NextResponse.json({
      success: true,
      message: 'Product created successfully',
      data: createdProduct
    });
    
  } catch (error) {
    console.error('POST /api/created-products error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Product serial or spare serial already exists' },
        { status: 400 }
      );
    }
    
    // Handle ObjectId casting errors specifically
    if (error.name === 'CastError' && error.kind === 'ObjectId') {
      return NextResponse.json(
        { success: false, message: `Invalid format for ${error.path}. Expected a valid identifier.` },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create product' },
      { status: 500 }
    );
  }
}
