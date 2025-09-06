import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

// Dynamic import to ensure we get the latest Product model
const getProductModel = async () => {
  const { default: Product } = await import('@/models/Product');
  return Product;
};

// GET - Fetch single product
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    const Product = await getProductModel();
    const product = await Product.findById(params.id)
      .populate('createdBy', 'name email');

    if (!product || !product.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error('GET /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

// PUT - Update product
export async function PUT(request, { params }) {
  try {
    await connectToDatabase();
    const Product = await getProductModel();
    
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

    const product = await Product.findById(params.id);
    if (!product || !product.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const name = formData.get('name');
    const basePrice = formData.get('basePrice');
    const baseDiscount = formData.get('baseDiscount');
    const discountedPrice = formData.get('discountedPrice');
    const image = formData.get('image');

    // Validation
    if (!name || !basePrice || !discountedPrice || isNaN(basePrice) || parseFloat(basePrice) < 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid product data' },
        { status: 400 }
      );
    }

    if (baseDiscount && (isNaN(baseDiscount) || parseFloat(baseDiscount) < 0 || parseFloat(baseDiscount) > 100)) {
      return NextResponse.json(
        { success: false, message: 'Base discount must be between 0 and 100' },
        { status: 400 }
      );
    }

    if (isNaN(discountedPrice) || parseFloat(discountedPrice) < 0) {
      return NextResponse.json(
        { success: false, message: 'Discounted price must be greater than or equal to 0' },
        { status: 400 }
      );
    }

    if (parseFloat(discountedPrice) > parseFloat(basePrice)) {
      return NextResponse.json(
        { success: false, message: 'Discounted price cannot be greater than base price' },
        { status: 400 }
      );
    }

    // Update fields
    product.name = name.trim();
    product.basePrice = parseFloat(basePrice);
    product.discountedPrice = parseFloat(discountedPrice);
    product.updatedBy = decoded.id; // Set the user who is updating
    
    if (baseDiscount !== null && baseDiscount !== undefined) {
      product.baseDiscount = parseFloat(baseDiscount);
    }
    
    // Ensure updatedAt is set
    product.updatedAt = new Date();
    
    console.log('Updating product with updatedBy:', decoded.id);

    // Handle image update
    if (image && image.size > 0) {
      // Delete old image from Cloudinary if it exists
      if (product.image) {
        try {
          const publicId = product.image.split('/').pop().split('.')[0];
          await cloudinary.uploader.destroy(`products/${publicId}`);
        } catch (error) {
          console.log('Error deleting old image:', error);
        }
      }

      // Upload new image
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      const uploadResponse = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: 'products',
            transformation: [
              { width: 800, height: 600, crop: 'limit' },
              { quality: 'auto' }
            ]
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(buffer);
      });

      product.image = uploadResponse.secure_url;
    }

    await product.save();
    await product.populate([
      { path: 'createdBy', select: 'name email' },
      { path: 'updatedBy', select: 'name email' }
    ]);

    return NextResponse.json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });

  } catch (error) {
    console.error('PUT /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update product' },
      { status: 500 }
    );
  }
}

// PATCH - Update product status
export async function PATCH(request, { params }) {
  try {
    await connectToDatabase();
    const Product = await getProductModel();
    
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

    const { isActive } = await request.json();
    
    if (typeof isActive !== 'boolean') {
      return NextResponse.json(
        { success: false, message: 'isActive must be a boolean value' },
        { status: 400 }
      );
    }

    const product = await Product.findById(params.id);
    if (!product) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    // Update status
    product.isActive = isActive;
    await product.save();
    await product.populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      message: `Product ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: product,
    });

  } catch (error) {
    console.error('PATCH /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update product status' },
      { status: 500 }
    );
  }
}

// DELETE - Delete product (soft delete)
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const Product = await getProductModel();
    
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

    const product = await Product.findById(params.id);
    if (!product || !product.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    // Soft delete - just mark as inactive
    product.isActive = false;
    await product.save();

    return NextResponse.json({
      success: true,
      message: 'Product deleted successfully',
    });

  } catch (error) {
    console.error('DELETE /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
