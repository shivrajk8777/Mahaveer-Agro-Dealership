import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all enquiries under review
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

    // Get user to check role
    const user = await User.findById(decoded.id).populate('employeeRole', 'menuPermissions').select('role employeeRole');

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    const isEmployee = user.role === 'employee';
    let hasEnquiryReviewPermission = false;

    // Check if employee has "enquiry review" menu permission
    if (isEmployee && user.employeeRole && user.employeeRole.menuPermissions) {
      hasEnquiryReviewPermission = user.employeeRole.menuPermissions.includes('EnquiryManagement.EnquiryReview');
    }

    // Build query - admin and employees with permission see all under-review, others see only assigned
    const query = {
      isActive: true,
      status: 'under-review'
    };

    // If admin or employee with enquiry-review permission, see all enquiries
    // Otherwise, employees only see enquiries assigned to them
    if (isEmployee && !hasEnquiryReviewPermission) {
      // Regular employees only see enquiries assigned to them
      query.assignedTo = decoded.id;
    }
    // Admin and employees with enquiry-review permission see all (no assignedTo filter)

    // Fetch enquiries with role-based filtering
    let enquiries = await Enquiry.find(query)
      .populate({
        path: 'products.product',
        select: 'name image customerPrice customerDiscount customerDiscountPrice category',
        populate: {
          path: 'category',
          select: 'name'
        }
      })
      .populate({
        path: 'createdBy',
        select: 'name email firstName lastName'
      })
      .populate({
        path: 'updatedBy',
        select: 'name email firstName lastName'
      })
      .populate({
        path: 'assignedTo',
        select: 'name email firstName lastName'
      })
      .sort({ createdAt: -1 })
      .lean();

    // Transform user references to include full name for employees
    enquiries = enquiries.map(enquiry => {
      if (enquiry.createdBy && enquiry.createdBy.firstName) {
        enquiry.createdBy.name = `${enquiry.createdBy.firstName} ${enquiry.createdBy.lastName}`;
      }
      if (enquiry.updatedBy && enquiry.updatedBy.firstName) {
        enquiry.updatedBy.name = `${enquiry.updatedBy.firstName} ${enquiry.updatedBy.lastName}`;
      }
      if (enquiry.assignedTo && enquiry.assignedTo.firstName) {
        enquiry.assignedTo.name = `${enquiry.assignedTo.firstName} ${enquiry.assignedTo.lastName}`;
      }
      return enquiry;
    });

    return NextResponse.json({
      success: true,
      enquiries: enquiries,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/enquiries/review error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch enquiries under review' },
      { status: 500 }
    );
  }
}
