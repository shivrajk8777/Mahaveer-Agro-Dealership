import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import DealerInfo from '@/models/DealerInfo';
import User from '@/models/User';
import EmployeeRole from '@/models/EmployeeRole';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all dealer information
export async function GET(request) {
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

    // Get user to check role and permissions
    const requestingUser = await User.findById(decoded.id)
      .populate('employeeRole', 'menuPermissions')
      .select('role employeeRole');
    if (!requestingUser) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 401 }
      );
    }

    const isAdmin = requestingUser.role === 'admin';
    const hasShowAllPermission = requestingUser.employeeRole?.menuPermissions?.includes('DealerManagement.ShowAllDealers');

    // Get query parameters for filtering and pagination
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const state = searchParams.get('state') || '';
    const city = searchParams.get('city') || '';
    const statusFilter = searchParams.get('status') || '';
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { isActive: true };
    if (!isAdmin && !hasShowAllPermission) {
      query.collectedBy = decoded.id;
    }

    if (statusFilter && statusFilter !== 'All') {
      query.status = statusFilter;
    }

    if (search) {
      query.$or = [
        { dealerShopName: { $regex: search, $options: 'i' } },
        { ownerManagerName: { $regex: search, $options: 'i' } },
        { mobileNo: { $regex: search, $options: 'i' } },
      ];
    }

    if (state) {
      query.state = state;
    }

    if (city) {
      query.city = city;
    }

    // Fetch dealer information with population & pagination
    // Sort Active dealers first ('Active' < 'Inactive' in ascending sort), then newest first
    const dealerInfos = await DealerInfo.find(query)
      .populate({
        path: 'collectedBy',
        select: 'name email firstName lastName'
      })
      .populate({
        path: 'updatedBy',
        select: 'name email firstName lastName'
      })
      .sort({ status: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const total = await DealerInfo.countDocuments(query);

    // Format employee names (combine firstName + lastName)
    const formattedDealerInfos = dealerInfos.map(info => {
      if (info.collectedBy && info.collectedBy.firstName) {
        info.collectedBy.name = `${info.collectedBy.firstName} ${info.collectedBy.lastName}`;
      }
      if (info.updatedBy && info.updatedBy.firstName) {
        info.updatedBy.name = `${info.updatedBy.firstName} ${info.updatedBy.lastName}`;
      }
      return info;
    });

    return NextResponse.json({
      success: true,
      data: formattedDealerInfos,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      message: formattedDealerInfos.length === 0 ? 'No dealer information found' : 'Dealer information fetched successfully'
    });
  } catch (error) {
    console.error('GET /api/dealer-info error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch dealer information' },
      { status: 500 }
    );
  }
}

// POST - Create new dealer information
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

    // Check if user exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 401 }
      );
    }

    const data = await request.json();

    // Validation
    if (!data.dealerShopName || !data.ownerManagerName || !data.mobileNo || !data.address || !data.state || !data.city || !data.pinCode) {
      return NextResponse.json(
        { success: false, message: 'Required fields are missing' },
        { status: 400 }
      );
    }

    // Sanitize data - convert empty strings to undefined for optional enum fields
    const sanitizedData = {
      ...data,
      franchiseType: data.franchiseType || undefined,
      showroom: data.showroom || undefined,
      workshopServiceFacility: data.workshopServiceFacility || undefined,
      sparePartsAvailability: data.sparePartsAvailability || undefined,
      noOfEmployees: data.noOfEmployees ? Number(data.noOfEmployees) : undefined,
      workingWithCompanyYears: data.workingWithCompanyYears ? Number(data.workingWithCompanyYears) : undefined,
      customerBaseApprox: data.customerBaseApprox ? Number(data.customerBaseApprox) : undefined,
    };

    // Create dealer information
    const dealerInfo = new DealerInfo({
      ...sanitizedData,
      collectedBy: decoded.id,
    });

    await dealerInfo.save();

    await dealerInfo.populate('collectedBy', 'name email firstName lastName');

    // Format employee name if applicable
    if (dealerInfo.collectedBy && dealerInfo.collectedBy.firstName) {
      dealerInfo.collectedBy.name = `${dealerInfo.collectedBy.firstName} ${dealerInfo.collectedBy.lastName}`;
    }

    return NextResponse.json({
      success: true,
      message: 'Dealer information created successfully',
      data: dealerInfo,
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/dealer-info error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create dealer information' },
      { status: 500 }
    );
  }
}
