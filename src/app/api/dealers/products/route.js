import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';
import ProductApplication from '@/models/ProductApplication';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/dealers/products - Get products available to the authenticated dealer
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

    // Find dealer
    const dealer = await Dealer.findOne({ userId: payload.id });
    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
    }

    // Get approved products from ProductApplication
    const approvedApplications = await ProductApplication.find({
      dealerId: dealer._id,
      status: 'approved'
    }).populate('productId').lean();

    // Extract products from approved applications
    const products = approvedApplications
      .map(app => app.productId)
      .filter(product => product && product.isActive !== false);

    return NextResponse.json({
      success: true,
      products: products.map(product => ({
        id: product._id,
        name: product.name,
        description: product.description,
        // Use new pricing fields
        dealershipPrice: product.dealershipPrice,
        dealershipDiscount: product.dealershipDiscount,
        dealershipDiscountPrice: product.dealershipDiscountPrice,
        customerPrice: product.customerPrice,
        customerDiscount: product.customerDiscount,
        customerDiscountPrice: product.customerDiscountPrice,
        gst: product.gst,
        hsnCode: product.hsnCode,
        image: product.image,
        category: product.category,
        // Keep basePrice for backward compatibility
        basePrice: product.dealershipPrice || product.customerPrice
      }))
    });

  } catch (err) {
    console.error('Fetch dealer products error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
