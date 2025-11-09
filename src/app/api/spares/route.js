import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Spare from '@/models/Spare';
import User from '@/models/User';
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

    // Fetch spares with proper population
    const allSpares = await Spare.find({})
      .populate({
        path: 'createdBy',
        select: 'name email'
      })
      .populate({
        path: 'updatedBy',
        select: 'name email'
      })
      .populate({
        path: 'product',
        select: 'name'
      })
      .sort({ createdAt: -1 });
        
    // Convert to plain objects and ensure population worked
    const sparesWithUsers = await Promise.all(
      allSpares.map(async (spare) => {
        const spareObj = spare.toObject();
        
        // If population didn't work, manually fetch user data
        if (spareObj.createdBy && typeof spareObj.createdBy === 'string') {
          try {
            const creator = await User.findById(spareObj.createdBy).select('name email').lean();
            spareObj.createdBy = creator;
          } catch (error) {
            console.log('Error fetching creator:', error);
            spareObj.createdBy = null;
          }
        }
        
        if (spareObj.updatedBy && typeof spareObj.updatedBy === 'string') {
          try {
            const updater = await User.findById(spareObj.updatedBy).select('name email').lean();
            spareObj.updatedBy = updater;
          } catch (error) {
            console.log('Error fetching updater:', error);
            spareObj.updatedBy = null;
          }
        }
        
        return spareObj;
      })
    );

    console.log('Fetched spares with creator/updater info:', sparesWithUsers.map(s => ({
      name: s.name,
      createdBy: s.createdBy,
      updatedBy: s.updatedBy,
      createdByType: typeof s.createdBy,
      updatedByType: typeof s.updatedBy
    })));

    return NextResponse.json({
      success: true,
      spares: sparesWithUsers,
      message: sparesWithUsers.length === 0 ? 'No spares found' : 'Spares fetched successfully'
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
    
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded || !decoded.id) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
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
    if (!product || !spareCode || !name || !dealerPrice || !customerPrice || !gst) {
      return NextResponse.json(
        { success: false, message: 'All required fields must be filled' },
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

    if (isNaN(gst) || parseFloat(gst) < 0 || parseFloat(gst) > 100) {
      return NextResponse.json(
        { success: false, message: 'GST must be between 0 and 100%' },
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
      product: product,
      spareCode: spareCode.trim(),
      name: name.trim(),
      image: imageUrl || undefined,
      dealerPrice: parseFloat(dealerPrice),
      dealerDiscount: parseFloat(dealerDiscount) || 0,
      dealerDiscountPrice: parseFloat(dealerDiscountPrice),
      customerPrice: parseFloat(customerPrice),
      customerDiscount: parseFloat(customerDiscount) || 0,
      customerDiscountPrice: parseFloat(customerDiscountPrice),
      gst: parseFloat(gst),
      createdBy: decoded.id,
    });

    await spare.save();
    
    await spare.populate('createdBy', 'name email');
    await spare.populate('product', 'name');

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
