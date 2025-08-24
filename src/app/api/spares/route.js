import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Spare from '@/models/Spare';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

// GET - Fetch all spares
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { isActive: true };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
      ];
    }

    // Fetch spares with pagination
    const spares = await Spare.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Spare.countDocuments(query);

    return NextResponse.json({
      success: true,
      data: spares,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalSpares: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('GET /api/spares error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch spares' },
      { status: 500 }
    );
  }
}

// POST - Create new spare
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

    const formData = await request.formData();
    const name = formData.get('name');
    const price = formData.get('price');
    const stock = formData.get('stock');
    const image = formData.get('image');

    // Validation
    if (!name || !price || !stock || !image) {
      return NextResponse.json(
        { success: false, message: 'All fields are required' },
        { status: 400 }
      );
    }

    if (isNaN(price) || parseFloat(price) < 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid price' },
        { status: 400 }
      );
    }

    if (isNaN(stock) || parseInt(stock) < 0) {
      return NextResponse.json(
        { success: false, message: 'Invalid stock quantity' },
        { status: 400 }
      );
    }

    // Upload image to Cloudinary
    let imageUrl = '';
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

    // Create spare
    const spare = new Spare({
      name: name.trim(),
      image: imageUrl,
      price: parseFloat(price),
      stock: parseInt(stock),
      createdBy: decoded.id,
    });

    await spare.save();
    await spare.populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Spare created successfully',
      data: spare,
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/spares error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create spare' },
      { status: 500 }
    );
  }
}
