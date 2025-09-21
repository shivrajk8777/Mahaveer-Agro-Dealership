import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import ProductApplication from '@/models/ProductApplication';
import Dealer from '@/models/Dealer';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// PATCH /api/product-applications/[id] - Approve/Reject product application
export async function PATCH(request, { params }) {
  try {
    await connectToDatabase();

    const { id } = params;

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

    // Check if user is admin
    const { default: User } = await import('@/models/User');
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || requestingUser.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Access denied. Only admins can review applications.' }, { status: 403 });
    }

    const { action, reviewNotes, pricing } = await request.json();

    if (!action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ success: false, message: 'Invalid action. Must be "approve" or "reject"' }, { status: 400 });
    }

    // Find the application
    const application = await ProductApplication.findById(id)
      .populate('dealerId')
      .populate('productId')
      .lean();

    if (!application) {
      return NextResponse.json({ success: false, message: 'Application not found' }, { status: 404 });
    }

    if (application.status !== 'pending') {
      return NextResponse.json({ success: false, message: 'Application has already been reviewed' }, { status: 400 });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    // Update the application
    const updateData = {
      status: newStatus,
      reviewedAt: new Date(),
      reviewedBy: payload.id,
      reviewNotes
    };

    // If approving, add pricing information
    if (action === 'approve' && pricing) {
      updateData.approvedPricing = pricing;
    }

    const updatedApplication = await ProductApplication.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).populate('dealerId', 'name email company roleApplied')
     .populate('productId', 'name image basePrice baseDiscount')
     .populate('reviewedBy', 'name email')
     .lean();

    // If approved, add product to dealer's approved products and create pricing entry
    if (action === 'approve') {
      await Dealer.findByIdAndUpdate(
        application.dealerId._id,
        { 
          $addToSet: { approvedProducts: application.productId._id }
        }
      );

      // Create pricing entry in the dealer pricing system
      if (pricing) {
        try {
          const { default: DealerPricing } = await import('@/models/DealerPricing');
          
          // Check if pricing already exists
          const existingPricing = await DealerPricing.findOne({
            dealerId: application.dealerId._id,
            productId: application.productId._id
          });

          if (existingPricing) {
            // Update existing pricing
            await DealerPricing.findByIdAndUpdate(existingPricing._id, {
              dealerPrice: pricing.dealerPrice,
              distributorPrice: pricing.distributorPrice,
              dealerDiscountedPrice: pricing.dealerDiscountedPrice,
              distributorDiscountedPrice: pricing.distributorDiscountedPrice,
              dealerDiscountPercentage: pricing.dealerDiscountPercentage,
              distributorDiscountPercentage: pricing.distributorDiscountPercentage
            });
          } else {
            // Create new pricing entry
            await DealerPricing.create({
              dealerId: application.dealerId._id,
              productId: application.productId._id,
              dealerPrice: pricing.dealerPrice,
              distributorPrice: pricing.distributorPrice,
              dealerDiscountedPrice: pricing.dealerDiscountedPrice,
              distributorDiscountedPrice: pricing.distributorDiscountedPrice,
              dealerDiscountPercentage: pricing.dealerDiscountPercentage,
              distributorDiscountPercentage: pricing.distributorDiscountPercentage
            });
          }
        } catch (pricingError) {
          console.error('Error creating pricing entry:', pricingError);
          // Don't fail the approval if pricing creation fails
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Application ${action}d successfully`,
      application: updatedApplication
    });

  } catch (err) {
    console.error('Review product application error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// GET /api/product-applications/[id] - Get specific application details
export async function GET(request, { params }) {
  try {
    await connectToDatabase();

    const { id } = params;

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

    // Find the application
    const application = await ProductApplication.findById(id)
      .populate('dealerId', 'name email company roleApplied status')
      .populate('productId', 'name image basePrice baseDiscount')
      .populate('reviewedBy', 'name email')
      .lean();

    if (!application) {
      return NextResponse.json({ success: false, message: 'Application not found' }, { status: 404 });
    }

    // Check if user has permission to view this application
    const { default: User } = await import('@/models/User');
    const requestingUser = await User.findById(payload.id).lean();
    
    if (requestingUser.role === 'admin') {
      // Admin can view any application
      return NextResponse.json({ success: true, application });
    } else if (['dealer', 'distributor'].includes(requestingUser.role)) {
      // Dealer/distributor can only view their own applications
      const dealer = await Dealer.findOne({ userId: payload.id }).lean();
      if (dealer && String(dealer._id) === String(application.dealerId._id)) {
        return NextResponse.json({ success: true, application });
      }
    }

    return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });

  } catch (err) {
    console.error('Get product application error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
