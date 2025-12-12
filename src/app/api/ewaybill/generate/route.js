import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { connectToDatabase } from '@/lib/mongoose';
import Order from '@/models/Order';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';
import { authenticateEwayBill, generateEwayBill, formatOrderForEwayBill } from '@/lib/ewaybill';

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

    // Only admin can generate E-way bills
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const body = await request.json();
    const { orderId, dispatchDetails } = body;

    if (!orderId || !dispatchDetails) {
      return NextResponse.json(
        { success: false, message: 'Order ID and dispatch details are required' },
        { status: 400 }
      );
    }

    // Fetch order with populated data
    const order = await Order.findById(orderId).lean();
    if (!order) {
      return NextResponse.json(
        { success: false, message: 'Order not found' },
        { status: 404 }
      );
    }

    // Fetch dealer details
    const dealer = await Dealer.findById(order.dealerId).lean();
    if (!dealer) {
      return NextResponse.json(
        { success: false, message: 'Dealer not found' },
        { status: 404 }
      );
    }

    // Fetch product details for HSN codes and GST rates
    const productIds = order.items.map(item => item.productId);
    const products = await Product.find({ _id: { $in: productIds } }).lean();
    const productMap = {};
    products.forEach(p => {
      productMap[p._id.toString()] = p;
    });

    // Enrich order items with product details
    const enrichedItems = order.items.map(item => {
      const product = productMap[item.productId.toString()];
      return {
        ...item,
        hsnCode: product?.hsnCode || '84369900',
        gstRate: product?.gst || 18
      };
    });

    const enrichedOrder = {
      ...order,
      items: enrichedItems
    };

    // Company details (should be stored in database or env)
    const companyDetails = {
      gstin: process.env.COMPANY_GSTIN || '29AABCT1332L000',
      name: process.env.COMPANY_NAME || 'Mahaveer Agro Dealership',
      address1: process.env.COMPANY_ADDRESS1 || 'Industrial Area',
      address2: process.env.COMPANY_ADDRESS2 || '',
      city: process.env.COMPANY_CITY || 'Bangalore',
      pincode: process.env.COMPANY_PINCODE || '560001',
      stateCode: process.env.COMPANY_STATE_CODE || '29',
      state: process.env.COMPANY_STATE || 'Karnataka',
      transporterId: process.env.COMPANY_TRANSPORTER_ID || ''
    };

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

    // Format order data for E-way bill
    const ewayBillData = formatOrderForEwayBill(
      enrichedOrder,
      dealer,
      dispatchDetails,
      companyDetails
    );

    // Generate E-way bill
    const ewayBillResult = await generateEwayBill(authResult.authToken, ewayBillData);

    if (!ewayBillResult.success) {
      return NextResponse.json(
        {
          success: false,
          message: 'E-way bill generation failed',
          error: ewayBillResult.error
        },
        { status: 500 }
      );
    }

    // Update order with E-way bill details
    await Order.findByIdAndUpdate(orderId, {
      ewayBillNo: ewayBillResult.ewbNo,
      ewayBillDate: ewayBillResult.ewbDate,
      ewayBillValidUpto: ewayBillResult.validUpto
    });

    return NextResponse.json({
      success: true,
      message: 'E-way bill generated successfully',
      ewayBill: {
        ewbNo: ewayBillResult.ewbNo,
        ewbDate: ewayBillResult.ewbDate,
        validUpto: ewayBillResult.validUpto
      }
    });

  } catch (error) {
    console.error('E-way bill generation error:', error);
    return NextResponse.json(
      { success: false, message: 'Server error', error: error.message },
      { status: 500 }
    );
  }
}

