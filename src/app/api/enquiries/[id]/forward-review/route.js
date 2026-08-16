import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import { verifyJwt } from '@/lib/jwt';

// POST - Forward enquiry to review
export async function POST(request, { params }) {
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

    const { id } = await params;

    // Check if enquiry exists
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return NextResponse.json(
        { success: false, message: 'Enquiry not found' },
        { status: 404 }
      );
    }

    // Check if already under review
    if (enquiry.status === 'under-review') {
      return NextResponse.json(
        { success: false, message: 'Enquiry is already under review' },
        { status: 400 }
      );
    }

    // Update status to under-review
    enquiry.status = 'under-review';
    enquiry.updatedBy = decoded.id;
    await enquiry.save();

    // Create notifications for admin users
    try {
      const User = (await import('@/models/User')).default;
      const Notification = (await import('@/models/Notification')).default;
      const adminUsers = await User.find({ role: 'admin' }).select('_id');
      for (const admin of adminUsers) {
        await Notification.create({
          recipient: admin._id,
          type: 'enquiry_updated',
          title: 'Enquiry Under Review',
          message: `Enquiry #${enquiry.enquiryNumber} from ${enquiry.name} has been forwarded for review.`,
          enquiry: enquiry._id,
          assignedBy: decoded.id,
          isScheduled: false
        });
      }
    } catch (notifErr) {
      console.error('Notification error on forward review:', notifErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Enquiry forwarded to review successfully',
      enquiry: enquiry,
    }, { status: 200 });

  } catch (error) {
    console.error('POST /api/enquiries/[id]/forward-review error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to forward enquiry to review' },
      { status: 500 }
    );
  }
}
