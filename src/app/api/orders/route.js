import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Order from '@/models/Order';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

// GET /api/orders - Get orders based on user role
export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const statusIn = searchParams.get('statusIn') || '';
    const role = searchParams.get('role') || '';

    const skip = (page - 1) * limit;

    // Build query based on user role
    let query = { isActive: true };

    // If dealer/distributor, only show their orders
    if (role === 'dealer' || role === 'distributor') {
      const dealer = await Dealer.findOne({ userId: payload.id });
      if (dealer) {
        query.dealerId = dealer._id;
      } else {
        return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
      }
    }

    // Add search filter
    if (search) {
      query.$or = [
        { orderId: { $regex: search, $options: 'i' } },
        { dealerName: { $regex: search, $options: 'i' } },
        { dealerLocation: { $regex: search, $options: 'i' } }
      ];
    }

    // Add status filter
    if (status) {
      query.status = status;
    } else if (statusIn) {
      // Support for multiple statuses
      const statuses = statusIn.split(',').map(s => s.trim());
      query.status = { $in: statuses };
    }

    const orders = await Order.find(query)
      .populate('dealerId', 'name company city state')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Order.countDocuments(query);

    return NextResponse.json({
      success: true,
      orders,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        totalRecords: total
      }
    });

  } catch (err) {
    console.error('Fetch orders error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// POST /api/orders - Create new order
export async function POST(request) {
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

    // Check content type to handle both JSON and FormData
    const contentType = request.headers.get('content-type') || '';
    let items, remarks, paymentData = {};

    if (contentType.includes('multipart/form-data')) {
      // Handle FormData (with payment info and file upload)
      const formData = await request.formData();
      
      items = JSON.parse(formData.get('items') || '[]');
      remarks = formData.get('remarks') || '';
      
      // Extract payment data
      paymentData = {
        screenshot: formData.get('paymentScreenshot'),
        transactionId: formData.get('transactionId'),
        paymentMethod: formData.get('paymentMethod'),
        // accountName: formData.get('accountName'),
        // accountNumber: formData.get('accountNumber'),
        // bankName: formData.get('bankName'),
        // ifscCode: formData.get('ifscCode'),
        // upiId: formData.get('upiId'),
        totalAmount: formData.get('totalAmount')
      };
    } else {
      // Handle JSON (backward compatibility)
      const body = await request.json();
      items = body.items;
      remarks = body.remarks;
    }

    // Validate items
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, message: 'At least one item is required' }, { status: 400 });
    }

    // Find dealer
    console.log('Looking for dealer with userId:', payload.id);
    const dealer = await Dealer.findOne({ userId: payload.id });
    console.log('Dealer found:', dealer ? 'Yes' : 'No');
    
    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
    }
    
    console.log('Dealer details:', {
      id: dealer._id,
      name: dealer.name,
      city: dealer.city,
      state: dealer.state
    });

    // Validate and process items
    let totalAmount = 0;
    const processedItems = [];

    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        return NextResponse.json({ success: false, message: 'Invalid item data' }, { status: 400 });
      }

      // Get product details
      console.log('Looking for product with ID:', item.productId);
      const product = await Product.findById(item.productId);
      console.log('Product found:', product ? 'Yes' : 'No');
      
      if (!product) {
        return NextResponse.json({ success: false, message: `Product not found: ${item.productId}` }, { status: 404 });
      }
      
      console.log('Product details:', {
        id: product._id,
        name: product.name,
        basePrice: product.basePrice
      });

      const itemTotal = (product.basePrice || 0) * item.quantity;
      totalAmount += itemTotal;

      processedItems.push({
        productId: product._id,
        productName: product.name || 'Unknown Product',
        quantity: item.quantity,
        unitPrice: product.basePrice || 0,
        totalPrice: itemTotal
      });
    }

    // Handle payment screenshot upload if provided
    let paymentScreenshotUrl = null;
    if (paymentData.screenshot && paymentData.screenshot.size > 0) {
      try {
        const bytes = await paymentData.screenshot.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        const uploadResponse = await new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            {
              resource_type: 'image',
              folder: 'payment-screenshots',
              transformation: [
                { width: 800, height: 600, crop: 'limit' },
                { quality: 'auto' }
              ]
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          ).end(buffer);
        });

        paymentScreenshotUrl = uploadResponse.secure_url;
      } catch (uploadError) {
        console.error('Error uploading payment screenshot:', uploadError);
        return NextResponse.json({ 
          success: false, 
          message: 'Failed to upload payment screenshot' 
        }, { status: 500 });
      }
    }

    // Create order with payment information
    const order = new Order({
      dealerId: dealer._id,
      dealerName: dealer.name || 'Unknown Dealer',
      dealerLocation: `${dealer.city || ''}, ${dealer.state || ''}`.trim() || 'Unknown Location',
      items: processedItems,
      totalAmount,
      remarks: remarks || '',
      paymentInfo: {
        screenshot: paymentScreenshotUrl,
        transactionId: paymentData.transactionId,
        paymentMethod: paymentData.paymentMethod,
        // accountName: paymentData.accountName,
        // accountNumber: paymentData.accountNumber,
        // bankName: paymentData.bankName,
        // ifscCode: paymentData.ifscCode,
        // upiId: paymentData.upiId,
        paidAmount: parseFloat(paymentData.totalAmount) || totalAmount
      }
    });

    console.log('Creating order with data:', {
      dealerId: dealer._id,
      dealerName: dealer.name,
      dealerLocation: `${dealer.city || ''}, ${dealer.state || ''}`.trim(),
      itemsCount: processedItems.length,
      totalAmount
    });

    await order.save();

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      order: {
        id: order._id,
        orderId: order.orderId,
        totalAmount: order.totalAmount,
        status: order.status
      }
    });

  } catch (err) {
    console.error('Create order error:', err);
    console.error('Error details:', {
      message: err.message,
      stack: err.stack,
      name: err.name
    });
    return NextResponse.json({ 
      success: false, 
      message: 'Server error',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    }, { status: 500 });
  }
}
