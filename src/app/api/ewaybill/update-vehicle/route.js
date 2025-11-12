import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { connectDB } from '@/lib/mongoose';
import Order from '@/models/Order';
import { authenticateEwayBill, updateVehicleNumber } from '@/lib/ewaybill';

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

    // Only admin can update vehicle details
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    await connectDB();

    const body = await request.json();
    const { 
      orderId,
      ewbNo, 
      vehicleNo, 
      fromPlace, 
      fromState, 
      reasonCode, 
      reasonRem,
      transDocNo,
      transDocDate,
      transMode 
    } = body;

    if (!ewbNo || !vehicleNo) {
      return NextResponse.json(
        { success: false, message: 'E-way bill number and vehicle number are required' },
        { status: 400 }
      );
    }

    // Validate reason code
    const validReasons = [1, 2, 3, 4]; // 1-Breakdown, 2-Transhipment, 3-Others, 4-First Time
    if (!validReasons.includes(reasonCode)) {
      return NextResponse.json(
        { success: false, message: 'Invalid reason code' },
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

    // Update vehicle number
    const updateResult = await updateVehicleNumber(
      authResult.authToken,
      ewbNo,
      vehicleNo.replace(/[^A-Z0-9]/g, ''),
      fromPlace,
      fromState,
      reasonCode,
      reasonRem || 'Vehicle updated',
      transDocNo || '',
      transDocDate || new Date().toISOString().split('T')[0].split('-').reverse().join('/'),
      transMode || '1' // Default to Road
    );

    if (!updateResult.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Vehicle update failed', 
          error: updateResult.error 
        },
        { status: 500 }
      );
    }

    // Update order if orderId is provided
    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        'dispatchDetails.vehicleNumber': vehicleNo,
        ewayBillValidUpto: updateResult.validUpto
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Vehicle updated successfully',
      validUpto: updateResult.validUpto
    });

  } catch (error) {
    console.error('Vehicle update error:', error);
    return NextResponse.json(
      { success: false, message: 'Server error', error: error.message },
      { status: 500 }
    );
  }
}

