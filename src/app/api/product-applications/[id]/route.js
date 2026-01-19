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

    const { id } = await params;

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

    const { action, reviewNotes, pricing, updatePricing } = await request.json();

    // Find the application
    const application = await ProductApplication.findById(id)
      .populate('dealerId')
      .populate('productId')
      .lean();

    if (!application) {
      return NextResponse.json({ success: false, message: 'Application not found' }, { status: 404 });
    }

    // If updatePricing flag is set, allow updating pricing on approved applications
    if (updatePricing === true) {
      if (application.status !== 'approved') {
        return NextResponse.json({ success: false, message: 'Can only update pricing for approved applications' }, { status: 400 });
      }

      if (!pricing) {
        return NextResponse.json({ success: false, message: 'Pricing data is required' }, { status: 400 });
      }

      // Update only the pricing
      const updatedApplication = await ProductApplication.findByIdAndUpdate(
        id,
        { approvedPricing: pricing },
        { new: true }
      ).populate('dealerId', 'name email company roleApplied')
        .populate('productId', 'name image dealershipPrice dealershipDiscount customerPrice customerDiscount')
        .populate('reviewedBy', 'name email')
        .lean();

      return NextResponse.json({
        success: true,
        message: 'Pricing updated successfully',
        application: updatedApplication
      });
    }

    // Regular approval/rejection flow
    if (!action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ success: false, message: 'Invalid action. Must be "approve" or "reject"' }, { status: 400 });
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
      .populate('productId', 'name image dealershipPrice dealershipDiscount customerPrice customerDiscount')
      .populate('reviewedBy', 'name email')
      .lean();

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

    const { id } = await params;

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
      .populate('productId', 'name image dealershipPrice dealershipDiscount customerPrice customerDiscount')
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
