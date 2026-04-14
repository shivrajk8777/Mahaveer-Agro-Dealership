import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/dealers - Fetch all dealership requests (admin/subadmin/manager/manufacturing_plant/crm/service_engineer only)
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

    // Check if user has permission to view dealership requests
    const requestingUser = await User.findById(payload.id).lean();
    if (!requestingUser || !['admin', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'].includes(requestingUser.role)) {
      return NextResponse.json({ success: false, message: 'Access denied. Only admin, subadmin, manager, manufacturing_plant, crm, and service_engineer can view dealership requests.' }, { status: 403 });
    }

    // Fetch all dealers with user information
    const dealers = await Dealer.find({})
      .populate('userId', 'name email role isActive')
      .sort({ createdAt: -1 })
      .lean();

    // Format the response
    const formattedDealers = dealers.map(dealer => ({
      id: String(dealer._id),
      userId: dealer.userId ? String(dealer.userId._id) : null,
      isActive: dealer.userId ? (dealer.userId.isActive !== false) : true, // Default to true if not specified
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
    }));

    return NextResponse.json({ 
      success: true, 
      dealers: formattedDealers,
      total: formattedDealers.length 
    });

  } catch (err) {
    console.error('Fetch dealers error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
