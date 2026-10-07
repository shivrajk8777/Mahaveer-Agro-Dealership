import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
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

    // Await params in Next.js 15
    const { id } = await params;

    const Product = await getProductModel();
    const product = await Product.findById(id)
      .populate('category', 'name description')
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

    // Await params in Next.js 15
    const { id } = await params;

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

    // Check if user exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 401 }
      );
    }

    const product = await Product.findById(id);
    if (!product) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const name = formData.get('name');
    const category = formData.get('category');
    const dealershipPrice = formData.get('dealershipPrice');
    const dealershipDiscount = formData.get('dealershipDiscount');
    const dealershipDiscountPrice = formData.get('dealershipDiscountPrice');
    const customerPrice = formData.get('customerPrice');
    const customerDiscount = formData.get('customerDiscount');
    const customerDiscountPrice = formData.get('customerDiscountPrice');
    const gst = formData.get('gst');
    const hsnCode = formData.get('hsnCode');
    const image = formData.get('image');
    const description = formData.get('description');

    // Validation
    if (!name || !category || !dealershipPrice || !customerPrice || !hsnCode) {
      return NextResponse.json(
        { success: false, message: 'Please fill all required fields: name, category, prices, and HSN code' },
        { status: 400 }
      );
    }

    const dPrice = parseFloat(dealershipPrice);
    if (isNaN(dPrice) || dPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Dealership price must be greater than 0' },
        { status: 400 }
      );
    }

    const cPrice = parseFloat(customerPrice);
    if (isNaN(cPrice) || cPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Customer price must be greater than 0' },
        { status: 400 }
      );
    }

    const dDiscount = parseFloat(dealershipDiscount !== null && dealershipDiscount !== undefined && dealershipDiscount !== '' ? dealershipDiscount : 0);
    if (isNaN(dDiscount) || dDiscount < 0 || dDiscount > 100) {
      return NextResponse.json(
        { success: false, message: 'Dealership discount must be between 0 and 100' },
        { status: 400 }
      );
    }

    const cDiscount = parseFloat(customerDiscount !== null && customerDiscount !== undefined && customerDiscount !== '' ? customerDiscount : 0);
    if (isNaN(cDiscount) || cDiscount < 0 || cDiscount > 100) {
      return NextResponse.json(
        { success: false, message: 'Customer discount must be between 0 and 100' },
        { status: 400 }
      );
    }

    const gstVal = parseFloat(gst !== null && gst !== undefined && gst !== '' ? gst : 0);
    if (isNaN(gstVal) || gstVal < 0 || gstVal > 100) {
      return NextResponse.json(
        { success: false, message: 'GST must be between 0 and 100' },
        { status: 400 }
      );
    }

    const finalDDiscountPrice = dealershipDiscountPrice && !isNaN(parseFloat(dealershipDiscountPrice))
      ? parseFloat(dealershipDiscountPrice)
      : parseFloat((dPrice - (dPrice * dDiscount / 100)).toFixed(2));

    const finalCDiscountPrice = customerDiscountPrice && !isNaN(parseFloat(customerDiscountPrice))
      ? parseFloat(customerDiscountPrice)
      : parseFloat((cPrice - (cPrice * cDiscount / 100)).toFixed(2));

    // Update fields
    product.name = name.trim();
    product.category = category;
    product.dealershipPrice = dPrice;
    product.dealershipDiscount = dDiscount;
    product.dealershipDiscountPrice = finalDDiscountPrice;
    product.customerPrice = cPrice;
    product.customerDiscount = cDiscount;
    product.customerDiscountPrice = finalCDiscountPrice;
    product.gst = gstVal;
    product.hsnCode = hsnCode.trim();
    product.updatedBy = decoded.id; // Set the user who is updating

    if (typeof description === 'string') {
      product.description = description.trim();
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
      { path: 'category', select: 'name description' },
      { path: 'createdBy', select: 'name email firstName lastName' },
      { path: 'updatedBy', select: 'name email firstName lastName' }
    ]);

    // Format employee names
    const productObj = product.toObject();
    if (productObj.createdBy && productObj.createdBy.firstName) {
      productObj.createdBy.name = `${productObj.createdBy.firstName} ${productObj.createdBy.lastName}`;
    }
    if (productObj.updatedBy && productObj.updatedBy.firstName) {
      productObj.updatedBy.name = `${productObj.updatedBy.firstName} ${productObj.updatedBy.lastName}`;
    }

    return NextResponse.json({
      success: true,
      message: 'Product updated successfully',
      data: productObj,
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

    // Await params in Next.js 15
    const { id } = await params;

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

    const product = await Product.findById(id);
    if (!product) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }

    // Soft delete - mark as inactive
    product.isActive = false;
    product.updatedBy = decoded.id;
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
