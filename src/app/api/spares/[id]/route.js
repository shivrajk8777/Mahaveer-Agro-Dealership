import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Spare from '@/models/Spare';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

// GET - Fetch single spare
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    const spare = await Spare.findById(params.id)
      .populate('createdBy', 'name email');

    if (!spare || !spare.isActive) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: spare,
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

    const spare = await Spare.findById(params.id);
    if (!spare || !spare.isActive) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const name = formData.get('name');
    const price = formData.get('price');
    const stock = formData.get('stock');
    const image = formData.get('image');

    // Validation
    if (!name || !price || isNaN(price) || parseFloat(price) < 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid spare data' },
        { status: 400 }
      );
    }

    if (stock && (isNaN(stock) || parseInt(stock) < 0)) {
      return NextResponse.json(
        { success: false, message: 'Invalid stock quantity' },
        { status: 400 }
      );
    }

    // Update fields
    spare.name = name.trim();
    spare.price = parseFloat(price);
    if (stock !== null && stock !== undefined) {
      spare.stock = parseInt(stock);
    }

    // Handle image update
    if (image && image.size > 0) {
      // Delete old image from Cloudinary if it exists
      if (spare.image) {
        try {
          const publicId = spare.image.split('/').pop().split('.')[0];
          await cloudinary.uploader.destroy(`spares/${publicId}`);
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

      spare.image = uploadResponse.secure_url;
    }

    await spare.save();
    await spare.populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Spare updated successfully',
      data: spare,
    });

  } catch (error) {
    console.error('PUT /api/spares/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update spare' },
      { status: 500 }
    );
  }
}

// DELETE - Delete spare (soft delete)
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

    const spare = await Spare.findById(params.id);
    if (!spare || !spare.isActive) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }

    // Soft delete - just mark as inactive
    spare.isActive = false;
    await spare.save();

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
