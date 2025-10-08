import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/dealers/[id] - Get specific dealer details
export async function GET(request, { params }) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || !['admin', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'].includes(requestingUser.role)) {
      return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
    }

    // Await params before using its properties
    const { id } = await params;
    const dealer = await Dealer.findById(id)
      .populate('userId', 'name email role')
      .populate('productRange', 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice gst hsnCode')
      .lean();

    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
    }

    const formattedDealer = {
      id: String(dealer._id),
      userId: String(dealer.userId._id),
      regNo: `CERT-${String(dealer._id).slice(-4).toUpperCase()}`,
      fullName: dealer.name,
      email: dealer.email,
      mobile: dealer.phone,
      company: dealer.company,
      city: dealer.city || 'N/A',
      state: dealer.state,
      country: dealer.country,
      pincode: dealer.pincode,
      address: dealer.address,
      roleApplied: dealer.roleApplied,
      gstNumber: dealer.gst,
      panNumber: dealer.pan,
      aadharNumber: dealer.aadhar,
      productRange: dealer.productRange,
      documents: dealer.documents,
      status: dealer.status,
      createdAt: dealer.createdAt,
      updatedAt: dealer.updatedAt
    };

    return NextResponse.json({ success: true, dealer: formattedDealer });

  } catch (err) {
    console.error('Fetch dealer error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// PATCH /api/dealers/[id] - Update dealer status (approve/suspend/reject)
export async function PATCH(request, { params }) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Check if user has permission to update dealer status
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || !['admin', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'].includes(requestingUser.role)) {
      return NextResponse.json({ success: false, message: 'Access denied. Only admin, subadmin, manager, manufacturing_plant, crm, and service_engineer can update dealer status.' }, { status: 403 });
    }

    const { action } = await request.json();

    if (!['approve', 'reject', 'suspend'].includes(action)) {
      return NextResponse.json({ success: false, message: 'Invalid action. Must be approve, reject, or suspend.' }, { status: 400 });
    }

    // Await params before using its properties
    const { id } = await params;
    const dealer = await Dealer.findById(id);
    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
    }

    // Map actions to status
    let newStatus;
    switch (action) {
      case 'approve':
        newStatus = 'approved';
        break;
      case 'reject':
        newStatus = 'rejected';
        break;
      case 'suspend':
        newStatus = 'suspended';
        break;
      default:
        return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });
    }

    // Update dealer status
    dealer.status = newStatus;
    await dealer.save();

    // Update user permissions based on action
    const user = await User.findById(dealer.userId);
    if (user) {
      if (action === 'approve') {
        // Grant customer and specific order permissions when approving
        user.permissions = {
          ...user.permissions,
          customer: true,
          customerRegistration: true,
          allCustomer: true,
          dealershipOrderRequest: true,
          viewOrderRequests: true
        };
      } else if (action === 'reject' || action === 'suspend') {
        // Revoke customer and specific order permissions when rejecting or suspending
        user.permissions = {
          ...user.permissions,
          customer: false,
          customerRegistration: false,
          allCustomer: false,
          dealershipOrderRequest: false,
          viewOrderRequests: false
        };
      }
      await user.save();
    }

    return NextResponse.json({ 
      success: true, 
      message: `Dealer ${action}ed successfully`,
      dealer: {
        id: String(dealer._id),
        status: dealer.status,
        updatedAt: dealer.updatedAt
      }
    });

  } catch (err) {
    console.error('Update dealer status error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
