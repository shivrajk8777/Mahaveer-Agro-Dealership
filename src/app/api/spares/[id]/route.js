import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Spare from '@/models/Spare';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

// GET - Fetch single spare
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    // Await params in Next.js 15
    const { id } = await params;
    
    const spare = await Spare.findById(id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!spare) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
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
    
    // Determine if user is admin or employee
    let userModel = 'User';
    const user = await User.findById(decoded.id);
    if (!user) {
      const employee = await Employee.findById(decoded.id);
      if (employee) {
        userModel = 'Employee';
      }
    }

    const spare = await Spare.findById(id);
    if (!spare) {
      return NextResponse.json(
        { success: false, message: 'Spare not found' },
        { status: 404 }
      );
    }
    
    // For backward compatibility: if old spare doesn't have createdByModel, set it
    if (!spare.createdByModel && spare.createdBy) {
      const creator = await User.findById(spare.createdBy);
      if (creator) {
        spare.createdByModel = 'User';
      } else {
        const employeeCreator = await Employee.findById(spare.createdBy);
        if (employeeCreator) {
          spare.createdByModel = 'Employee';
        } else {
          spare.createdByModel = 'User'; // Default fallback
        }
      }
    }

    const formData = await request.formData();
    const name = formData.get('name');
    const basePrice = formData.get('basePrice');
    const baseDiscount = formData.get('baseDiscount');
    const discountedPrice = formData.get('discountedPrice');
    const price = formData.get('price'); // Keep for backward compatibility
    const image = formData.get('image');

    // Validation
    if (!name || (!basePrice && !price)) {
      return NextResponse.json(
        { success: false, message: 'All fields are required' },
        { status: 400 }
      );
    }

    const finalBasePrice = basePrice || price;
    const finalBaseDiscount = baseDiscount || 0;
    const finalDiscountedPrice = discountedPrice || (finalBasePrice * (1 - finalBaseDiscount / 100));

    if (isNaN(finalBasePrice) || parseFloat(finalBasePrice) < 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid base price' },
        { status: 400 }
      );
    }

    if (isNaN(finalBaseDiscount) || parseFloat(finalBaseDiscount) < 0 || parseFloat(finalBaseDiscount) > 100) {
      return NextResponse.json(
        { success: false, message: 'Base discount must be between 0 and 100%' },
        { status: 400 }
      );
    }

    if (isNaN(finalDiscountedPrice) || parseFloat(finalDiscountedPrice) < 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid discounted price' },
        { status: 400 }
      );
    }

    if (parseFloat(finalDiscountedPrice) > parseFloat(finalBasePrice)) {
      return NextResponse.json(
        { success: false, message: 'Discounted price cannot be greater than base price' },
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
    spare.name = name.trim();
    spare.image = imageUrl;
    spare.basePrice = parseFloat(finalBasePrice);
    spare.baseDiscount = parseFloat(finalBaseDiscount);
    spare.discountedPrice = parseFloat(finalDiscountedPrice);
    spare.price = parseFloat(finalBasePrice); // Keep for backward compatibility
    spare.updatedBy = decoded.id; // Set the user who is updating
    spare.updatedByModel = userModel; // Set the model type
    spare.updatedAt = new Date(); // Ensure updatedAt is set

    console.log('Updating spare with updatedBy:', decoded.id);

    await spare.save();
    await spare.populate('createdBy', 'name email');
    await spare.populate('updatedBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Spare updated successfully',
      spare,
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