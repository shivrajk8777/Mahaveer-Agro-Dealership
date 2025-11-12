import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import Employee from '@/models/Employee';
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
    let user = await User.findById(decoded.id).select('role');
    let isEmployee = false;
    let employee = null;
    let hasEnquiryReviewPermission = false;
    
    if (!user) {
      employee = await Employee.findById(decoded.id).populate('role', 'menuPermissions');
      if (!employee) {
        return NextResponse.json(
          { success: false, message: 'User not found' },
          { status: 404 }
        );
      }
      isEmployee = true;
      
      // Check if employee has "enquiry review" menu permission
      if (employee.role && employee.role.menuPermissions) {
        hasEnquiryReviewPermission = employee.role.menuPermissions.includes('EnquiryManagement.EnquiryReview');
      }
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
    } else if (user?.role === 'employee') {
      // User model employees only see enquiries assigned to them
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
      .sort({ createdAt: -1 })
      .lean();

    // Manually populate createdBy, updatedBy, and assignedTo from both User and Employee collections
    for (let enquiry of enquiries) {
      if (enquiry.createdBy) {
        let creator = await User.findById(enquiry.createdBy).select('name email').lean();
        if (!creator) {
          creator = await Employee.findById(enquiry.createdBy).select('firstName lastName email').lean();
          if (creator) {
            creator.name = `${creator.firstName} ${creator.lastName}`;
          }
        }
        enquiry.createdBy = creator;
      }
      if (enquiry.updatedBy) {
        let updater = await User.findById(enquiry.updatedBy).select('name email').lean();
        if (!updater) {
          updater = await Employee.findById(enquiry.updatedBy).select('firstName lastName email').lean();
          if (updater) {
            updater.name = `${updater.firstName} ${updater.lastName}`;
          }
        }
        enquiry.updatedBy = updater;
      }
      if (enquiry.assignedTo) {
        let assignee = await User.findById(enquiry.assignedTo).select('name email').lean();
        if (!assignee) {
          assignee = await Employee.findById(enquiry.assignedTo).select('firstName lastName email').lean();
          if (assignee) {
            assignee.name = `${assignee.firstName} ${assignee.lastName}`;
          }
        }
        enquiry.assignedTo = assignee;
      }
    }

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
