import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { verifyJwt } from '@/lib/jwt';
import CreatedProduct from '@/models/CreatedProduct';
import Product from '@/models/Product';
import mongoose from 'mongoose';

// GET - Fetch single created product
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    const { id } = params;
    
    const createdProduct = await CreatedProduct.findById(id)
      .populate('product', 'name image price')
      .populate('createdBy', 'name email');
    
    if (!createdProduct || !createdProduct.isActive) {
      return NextResponse.json(
        { success: false, message: 'Created product not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: createdProduct
    });
    
  } catch (error) {
    console.error('GET /api/created-products/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch created product' },
      { status: 500 }
    );
  }
}

// PUT - Update created product
export async function PUT(request, { params }) {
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
    
    const { id } = params;
    const body = await request.json();
    const { productId, productSerial, spareParts } = body;
    
    // Find the existing product
    const existingProduct = await CreatedProduct.findById(id);
    if (!existingProduct || !existingProduct.isActive) {
      return NextResponse.json(
        { success: false, message: 'Created product not found' },
        { status: 404 }
      );
    }
    
    // Validate required fields
    if (!productId || !productSerial) {
      return NextResponse.json(
        { success: false, message: 'Product and product serial are required' },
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
    
    // Check if product serial is already used by another product
    const existingProductWithSerial = await CreatedProduct.findOne({
      productSerial: productSerial,
      _id: { $ne: id },
      isActive: true
    });
    
    if (existingProductWithSerial) {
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
          _id: { $ne: id },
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
    
    // Update the product
    existingProduct.product = productId;
    existingProduct.productSerial = productSerial;
    existingProduct.spareParts = validatedSpareParts;
    
    await existingProduct.save();
    
    // Populate the updated product for response
    await existingProduct.populate([
      { path: 'product', select: 'name image price' },
      { path: 'createdBy', select: 'name email' }
    ]);
    
    return NextResponse.json({
      success: true,
      message: 'Product updated successfully',
      data: existingProduct
    });
    
  } catch (error) {
    console.error('PUT /api/created-products/[id] error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Product serial or spare serial already exists' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update product' },
      { status: 500 }
    );
  }
}

// DELETE - Soft delete created product
export async function DELETE(request, { params }) {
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
    
    const { id } = params;
    
    const createdProduct = await CreatedProduct.findById(id);
    if (!createdProduct || !createdProduct.isActive) {
      return NextResponse.json(
        { success: false, message: 'Created product not found' },
        { status: 404 }
      );
    }
    
    // Soft delete
    createdProduct.isActive = false;
    await createdProduct.save();
    
    return NextResponse.json({
      success: true,
      message: 'Product deleted successfully'
    });
    
  } catch (error) {
    console.error('DELETE /api/created-products/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
