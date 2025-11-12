import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import ProductApplication from '@/models/ProductApplication';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/product-applications - Get product applications
export async function GET(request) {
  try {
    await connectToDatabase();

    // Verify authorization
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const dealerId = searchParams.get('dealerId');

    // Check if user is admin
    const { default: User } = await import('@/models/User');
    const requestingUser = await User.findById(payload.id).lean();
    
    let query = {};
    
    if (requestingUser.role === 'admin') {
      // Admin can see all applications
      if (status) query.status = status;
      if (dealerId) query.dealerId = dealerId;
    } else if (['dealer', 'distributor'].includes(requestingUser.role)) {
      // Dealers can only see their own applications
      const dealer = await Dealer.findOne({ userId: payload.id }).lean();
      if (!dealer) {
        return NextResponse.json({ success: false, message: 'Dealer record not found' }, { status: 404 });
      }
      query.dealerId = dealer._id;
      if (status) query.status = status;
    } else {
      return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
    }

    // Fetch applications with populated data
    const applications = await ProductApplication.find(query)
      .populate('dealerId', 'name email company roleApplied status')
      .populate('productId', 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice')
      .populate('reviewedBy', 'name email')
      .sort({ appliedAt: -1 })
      .lean();

    return NextResponse.json({ 
      success: true, 
      applications,
      total: applications.length 
    });

  } catch (err) {
    console.error('Fetch product applications error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// POST /api/product-applications - Create new product application
export async function POST(request) {
  try {
    await connectToDatabase();

    // Verify authorization
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Check if user is dealer or distributor
    const { default: User } = await import('@/models/User');
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || !['dealer', 'distributor'].includes(requestingUser.role)) {
      return NextResponse.json({ success: false, message: 'Access denied. Only dealers and distributors can apply for products.' }, { status: 403 });
    }

    const { productId } = await request.json();

    if (!productId) {
      return NextResponse.json({ success: false, message: 'Product ID is required' }, { status: 400 });
    }

    // Find the dealer record
    const dealer = await Dealer.findOne({ userId: payload.id }).lean();
    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer record not found' }, { status: 404 });
    }

    // Check if dealer is approved
    if (dealer.status !== 'approved') {
      return NextResponse.json({ success: false, message: 'Only approved dealers can apply for additional products' }, { status: 403 });
    }

    // Check if product exists
    const product = await Product.findById(productId).lean();
    if (!product) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    // Check if application already exists
    const existingApplication = await ProductApplication.findOne({ 
      dealerId: dealer._id, 
      productId 
    }).lean();

    if (existingApplication) {
      if (existingApplication.status === 'rejected') {
        // Allow reapplication for rejected products
        await ProductApplication.findByIdAndUpdate(existingApplication._id, {
          status: 'pending',
          appliedAt: new Date(),
          reviewedAt: null,
          reviewedBy: null,
          reviewNotes: null,
          isAdditionalApplication: true
        });
        
        const updatedApplication = await ProductApplication.findById(existingApplication._id)
          .populate('dealerId', 'name email company roleApplied')
          .populate('productId', 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice')
          .lean();

        return NextResponse.json({ 
          success: true, 
          message: 'Product reapplication submitted successfully',
          application: updatedApplication
        });
      } else {
        return NextResponse.json({ success: false, message: 'Application for this product already exists' }, { status: 409 });
      }
    }

    // Create new application
    const application = await ProductApplication.create({
      dealerId: dealer._id,
      productId,
      status: 'pending',
      isAdditionalApplication: true
    });

    // Populate the response
    const populatedApplication = await ProductApplication.findById(application._id)
      .populate('dealerId', 'name email company roleApplied')
      .populate('productId', 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice')
      .lean();

    return NextResponse.json({ 
      success: true, 
      message: 'Product application submitted successfully',
      application: populatedApplication
    }, { status: 201 });

  } catch (err) {
    console.error('Create product application error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
