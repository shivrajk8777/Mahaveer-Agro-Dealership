import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { verifyJwt } from '@/lib/jwt';
import ProductCategory from '@/models/ProductCategory';

// Dynamic import to ensure we get the latest Product model
const getProductModel = async () => {
  const { default: Product } = await import('@/models/Product');
  return Product;
};

export const dynamic = 'force-dynamic';

// GET /api/products/for-enquiry - Get products for enquiry form (minimal data)
export async function GET(request) {
  try {
    await connectToDatabase();

    // Verify JWT token
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    const Product = await getProductModel();
    
    // Fetch only active products with minimal required fields
    const products = await Product.find({ isActive: true })
      .select('name customerPrice customerDiscount customerDiscountPrice category')
      .populate('category', 'name')
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      products: products,
      message: products.length === 0 ? 'No products found' : 'Products fetched successfully'
    });

  } catch (err) {
    console.error('Fetch products for enquiry error:', err);
    return NextResponse.json({ 
      success: false, 
      message: 'Server error' 
    }, { status: 500 });
  }
}
