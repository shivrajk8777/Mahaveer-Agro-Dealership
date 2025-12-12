import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { connectToDatabase } from '@/lib/mongoose';
import Order from '@/models/Order';
import { authenticateEwayBill, cancelEwayBill } from '@/lib/ewaybill';

export async function POST(request) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyJwt(token);

    if (!payload) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    // Only admin can cancel E-way bills
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const body = await request.json();
    const { orderId, ewbNo, cancelReason, cancelRemarks } = body;

    if (!ewbNo) {
      return NextResponse.json(
        { success: false, message: 'E-way bill number is required' },
        { status: 400 }
      );
    }

    // Validate cancel reason code
    const validReasons = [1, 2, 3, 4]; // 1-Duplicate, 2-Order Cancelled, 3-Data Entry Mistake, 4-Others
    if (!validReasons.includes(cancelReason)) {
      return NextResponse.json(
        { success: false, message: 'Invalid cancel reason code' },
        { status: 400 }
      );
    }

    // Authenticate with E-way bill API
    const authResult = await authenticateEwayBill();

    if (!authResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'E-way bill authentication failed',
          error: authResult.error
        },
        { status: 500 }
      );
    }

    // Cancel E-way bill
    const cancelResult = await cancelEwayBill(
      authResult.authToken,
      ewbNo,
      cancelReason,
      cancelRemarks || 'Cancelled by admin'
    );

    if (!cancelResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'E-way bill cancellation failed',
          error: cancelResult.error
        },
        { status: 500 }
      );
    }

    // Update order if orderId is provided
    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        ewayBillCancelled: true,
        ewayBillCancelDate: cancelResult.cancelDate,
        ewayBillCancelReason: cancelRemarks
      });
    }

    return NextResponse.json({
      success: true,
      message: 'E-way bill cancelled successfully',
      cancelDate: cancelResult.cancelDate
    });

  } catch (error) {
    console.error('E-way bill cancellation error:', error);
    return NextResponse.json(
      { success: false, message: 'Server error', error: error.message },
      { status: 500 }
    );
  }
}

