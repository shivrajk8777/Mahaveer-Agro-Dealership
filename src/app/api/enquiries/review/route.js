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

    // Fetch only enquiries with status 'under-review'
    let enquiries = await Enquiry.find({ 
      isActive: true,
      status: 'under-review'
    })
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

    // Manually populate createdBy and updatedBy from both User and Employee collections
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
