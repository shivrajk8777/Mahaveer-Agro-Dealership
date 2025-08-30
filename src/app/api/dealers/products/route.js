import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';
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
    const dealer = await Dealer.findOne({ userId: payload.id }).populate('productRange');
    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
    }

    // Get products based on dealer's product range
    let products;
    if (dealer.productRange && dealer.productRange.length > 0) {
      // If dealer has specific product range, get those products
      const productIds = dealer.productRange.map(p => p._id);
      products = await Product.find({ 
        _id: { $in: productIds },
        isActive: true 
      }).lean();
    } else {
      // If no specific range, get all active products
      products = await Product.find({ isActive: true }).lean();
    }

    return NextResponse.json({
      success: true,
      products: products.map(product => ({
        id: product._id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        image: product.image,
        category: product.category
      }))
    });

  } catch (err) {
    console.error('Fetch dealer products error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
