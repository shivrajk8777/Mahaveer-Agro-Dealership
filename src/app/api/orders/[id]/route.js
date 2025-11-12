import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Order from '@/models/Order';
import Dealer from '@/models/Dealer';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/orders/[id] - Get specific order details
export async function GET(request, { params }) {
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

    const { id } = await params;
    const order = await Order.findById(id)
      .populate('dealerId', 'name company city state phone email')
      .populate('approvedBy', 'name')
      .lean();

    if (!order || !order.isActive) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    // Check if user has access to this order
    const user = await User.findById(payload.id).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // If dealer/distributor, ensure they can only see their own orders
    if (user.role === 'dealer' || user.role === 'distributor') {
      const dealer = await Dealer.findOne({ userId: payload.id });
      if (!dealer || order.dealerId._id.toString() !== dealer._id.toString()) {
        return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
      }
    }

    return NextResponse.json({ success: true, order });

  } catch (err) {
    console.error('Fetch order error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// PATCH /api/orders/[id] - Update order status
export async function PATCH(request, { params }) {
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

    const { id } = await params;
    const { action, remarks, dispatchDetails } = await request.json();

    // Validate action
    const validActions = ['approve', 'reject', 'start_production', 'complete_manufacturing', 'dispatch', 'deliver', 'reject_delivery'];
    if (!validActions.includes(action)) {
      return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });
    }

    const order = await Order.findById(id);
    if (!order || !order.isActive) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    // Check user permissions
    const user = await User.findById(payload.id).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }

    // Check permissions based on action
    if (action === 'deliver') {
      // For delivery acceptance, allow dealers to accept delivery of their own orders
      if (user.role === 'dealer' || user.role === 'distributor') {
        const dealer = await Dealer.findOne({ userId: payload.id });
        if (!dealer || order.dealerId.toString() !== dealer._id.toString()) {
          return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
        }
      } else if (!['admin', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'].includes(user.role)) {
        return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
      }
    } else {
      // For all other actions, only admin roles can update order status
      if (!['admin', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'].includes(user.role)) {
        return NextResponse.json({ success: false, message: 'Access denied' }, { status: 403 });
      }
    }

    // Update order based on action
    switch (action) {
      case 'approve':
        if (order.status !== 'pending') {
          return NextResponse.json({ success: false, message: 'Order can only be approved when pending' }, { status: 400 });
        }
        order.status = 'approved';
        order.approvedBy = payload.id;
        order.approvedAt = new Date();
        order.adminRemarks = remarks || '';
        break;

      case 'reject':
        if (order.status !== 'pending') {
          return NextResponse.json({ success: false, message: 'Order can only be rejected when pending' }, { status: 400 });
        }
        order.status = 'rejected';
        order.adminRemarks = remarks || '';
        break;

      case 'start_production':
        if (order.status !== 'approved') {
          return NextResponse.json({ success: false, message: 'Order can only start production when approved' }, { status: 400 });
        }
        order.status = 'in_production';
        order.productionStartDate = new Date();
        order.adminRemarks = remarks || order.adminRemarks;
        break;

      case 'complete_manufacturing':
        if (order.status !== 'in_production') {
          return NextResponse.json({ success: false, message: 'Order can only be completed when in production' }, { status: 400 });
        }
        order.status = 'manufacturing_completed';
        order.manufacturingCompletedDate = new Date();
        order.adminRemarks = remarks || order.adminRemarks;
        break;

      case 'dispatch':
        if (order.status !== 'manufacturing_completed' && order.status !== 'approved') {
          return NextResponse.json({ success: false, message: 'Order can only be dispatched when manufacturing is completed or approved' }, { status: 400 });
        }
        
        // Validate serial numbers if dispatchDetails are provided
        if (dispatchDetails && dispatchDetails.productSerials) {
          const CreatedProduct = (await import('@/models/CreatedProduct')).default;
          
          for (const serialData of dispatchDetails.productSerials) {
            // Check if serial exists in created products for this product
            const createdProduct = await CreatedProduct.findOne({
              productSerial: serialData.serial,
              product: serialData.productId,
              isActive: true
            });

            if (!createdProduct) {
              return NextResponse.json({ 
                success: false, 
                message: `Serial number "${serialData.serial}" does not exist in created products for product "${serialData.productName}"` 
              }, { status: 400 });
            }

            // Check if serial has already been dispatched in other orders
            const existingDispatch = await Order.findOne({
              _id: { $ne: id }, // Exclude current order
              'dispatchDetails.productSerials.serial': serialData.serial,
              isActive: true
            });

            if (existingDispatch) {
              return NextResponse.json({ 
                success: false, 
                message: `Serial number "${serialData.serial}" has already been dispatched in order "${existingDispatch.orderId}"` 
              }, { status: 400 });
            }
          }
        }

        order.status = 'dispatched';
        order.dispatchedDate = new Date();
        order.adminRemarks = remarks || order.adminRemarks;
        
        // Store dispatch details if provided
        if (dispatchDetails) {
          order.dispatchDetails = dispatchDetails;
        }
        break;

      case 'deliver':
        if (order.status !== 'dispatched') {
          return NextResponse.json({ success: false, message: 'Order can only be delivered when dispatched' }, { status: 400 });
        }
        order.status = 'delivered';
        order.deliveryDate = new Date();
        order.adminRemarks = remarks || order.adminRemarks;
        break;

      case 'reject_delivery':
        if (order.status !== 'dispatched') {
          return NextResponse.json({ success: false, message: 'Order can only be rejected when dispatched' }, { status: 400 });
        }
        order.status = 'delivery_rejected';
        order.deliveryRejectionDate = new Date();
        order.adminRemarks = remarks || order.adminRemarks;
        break;

      default:
        return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });
    }

    await order.save();

    return NextResponse.json({
      success: true,
      message: `Order ${action.replace('_', ' ')} successfully`,
      order: {
        id: order._id,
        orderId: order.orderId,
        status: order.status,
        updatedAt: order.updatedAt
      }
    });

  } catch (err) {
    console.error('Update order error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
