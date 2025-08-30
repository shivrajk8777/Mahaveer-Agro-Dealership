import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import DealerPricing from '@/models/DealerPricing';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';

// GET - Fetch specific dealer-product pricing
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    const { dealerId, productId } = params;
    
    // Check if dealer exists and is approved
    const dealer = await Dealer.findById(dealerId);
    if (!dealer || dealer.status !== 'approved') {
      return NextResponse.json(
        { success: false, message: 'Dealer not found or not approved' },
        { status: 404 }
      );
    }
    
    // Check if product exists
    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return NextResponse.json(
        { success: false, message: 'Product not found' },
        { status: 404 }
      );
    }
    
    // Get pricing for this dealer-product combination
    const pricing = await DealerPricing.findOne({
      dealer: dealerId,
      product: productId,
      isActive: true
    }).populate('dealer', 'name email company roleApplied')
      .populate('product', 'name image price');
    
    if (!pricing) {
      // Return default pricing based on product base price
      return NextResponse.json({
        success: true,
        data: {
          dealer: dealer,
          product: product,
          basePrice: product.basePrice,
          dealerPrice: product.basePrice * 0.9, // 10% discount for dealers
          distributorPrice: product.basePrice * 0.85, // 15% discount for distributors
          isDefault: true
        }
      });
    }
    
    return NextResponse.json({
      success: true,
      data: pricing
    });
    
  } catch (error) {
    console.error('GET /api/dealer-pricing/[dealerId]/[productId] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch pricing' },
      { status: 500 }
    );
  }
}
