import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Spare from '@/models/Spare';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

// GET - Fetch single spare
export async function GET(request, { params }) {
  try {
    await connectToDatabase();

    // Await params in Next.js 15
    const { id } = await params;

    const spare = await Spare.findById(id)
      .populate('createdBy', 'name email firstName lastName')
      .populate('updatedBy', 'name email firstName lastName')
      .populate('product', 'name')
      .lean();

    if (!spare) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }

    // Transform names
    if (spare.createdBy && spare.createdBy.firstName && spare.createdBy.lastName) {
      spare.createdBy.name = `${spare.createdBy.firstName} ${spare.createdBy.lastName}`;
    }
    if (spare.updatedBy && spare.updatedBy.firstName && spare.updatedBy.lastName) {
      spare.updatedBy.name = `${spare.updatedBy.firstName} ${spare.updatedBy.lastName}`;
    }

    return NextResponse.json({
      success: true,
      spare,
    });
  } catch (error) {
    console.error('GET /api/spares/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch spare' },
      { status: 500 }
    );
  }
}

// PUT - Update spare
export async function PUT(request, { params }) {
  try {
    await connectToDatabase();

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
        { status: 404 }
      );
    }

    const spare = await Spare.findById(id);
    if (!spare) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const product = formData.get('product');
    const spareCode = formData.get('spareCode');
    const name = formData.get('name');
    const dealerPrice = formData.get('dealerPrice');
    const dealerDiscount = formData.get('dealerDiscount');
    const dealerDiscountPrice = formData.get('dealerDiscountPrice');
    const customerPrice = formData.get('customerPrice');
    const customerDiscount = formData.get('customerDiscount');
    const customerDiscountPrice = formData.get('customerDiscountPrice');
    const gst = formData.get('gst');
    const image = formData.get('image');

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Spare name is required' },
        { status: 400 }
      );
    }

    if (!dealerPrice || !customerPrice) {
      return NextResponse.json(
        { success: false, message: 'Dealer price and customer price are required' },
        { status: 400 }
      );
    }

    if (isNaN(dealerPrice) || parseFloat(dealerPrice) <= 0) {
      return NextResponse.json(
        { success: false, message: 'Dealer price must be greater than 0' },
        { status: 400 }
      );
    }

    if (isNaN(customerPrice) || parseFloat(customerPrice) <= 0) {
      return NextResponse.json(
        { success: false, message: 'Customer price must be greater than 0' },
        { status: 400 }
      );
    }

    if (gst && (isNaN(gst) || parseFloat(gst) < 0 || parseFloat(gst) > 100)) {
      return NextResponse.json(
        { success: false, message: 'GST must be between 0 and 100%' },
        { status: 400 }
      );
    }

    // Handle image upload if new image provided
    let imageUrl = spare.image; // Keep existing image by default
    if (image && image.size > 0) {
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const uploadResponse = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: 'spares',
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

      imageUrl = uploadResponse.secure_url;
    }

    // Update spare
    if (product) spare.product = product;
    if (spareCode) spare.spareCode = spareCode.trim();
    spare.name = name.trim();
    spare.image = imageUrl;
    spare.dealerPrice = parseFloat(dealerPrice);
    spare.dealerDiscount = parseFloat(dealerDiscount) || 0;
    spare.dealerDiscountPrice = parseFloat(dealerDiscountPrice);
    spare.customerPrice = parseFloat(customerPrice);
    spare.customerDiscount = parseFloat(customerDiscount) || 0;
    spare.customerDiscountPrice = parseFloat(customerDiscountPrice);
    if (gst) spare.gst = parseFloat(gst);
    spare.updatedBy = decoded.id;
    spare.updatedAt = new Date();

    await spare.save();
    await spare.populate('createdBy', 'name email firstName lastName');
    await spare.populate('updatedBy', 'name email firstName lastName');
    await spare.populate('product', 'name');

    // Transform to plain object and fix names
    const spareObj = spare.toObject();
    if (spareObj.createdBy && spareObj.createdBy.firstName && spareObj.createdBy.lastName) {
      spareObj.createdBy.name = `${spareObj.createdBy.firstName} ${spareObj.createdBy.lastName}`;
    }
    if (spareObj.updatedBy && spareObj.updatedBy.firstName && spareObj.updatedBy.lastName) {
      spareObj.updatedBy.name = `${spareObj.updatedBy.firstName} ${spareObj.updatedBy.lastName}`;
    }

    return NextResponse.json({
      success: true,
      message: 'Spare updated successfully',
      spare: spareObj,
    });

  } catch (error) {
    console.error('PUT /api/spares/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update spare' },
      { status: 500 }
    );
  }
}

// DELETE - Delete spare
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();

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

    const spare = await Spare.findById(id);
    if (!spare) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }

    await Spare.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Spare deleted successfully',
    });

  } catch (error) {
    console.error('DELETE /api/spares/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete spare' },
      { status: 500 }
    );
  }
}