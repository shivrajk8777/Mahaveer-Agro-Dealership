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
      dealerId: dealerId,
      productId: productId,
      isActive: true
    }).populate('dealerId', 'name email company roleApplied')
      .populate('productId', 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice');
    
    if (!pricing) {
      // Return default pricing based on product dealership price
      return NextResponse.json({
        success: true,
        data: {
          dealerId: dealer,
          productId: product,
          dealershipPrice: product.dealershipPrice,
          customerPrice: product.customerPrice,
          dealerPrice: product.dealershipPrice * 0.9, // 10% discount for dealers
          dealerDiscountedPrice: product.dealershipPrice * 0.1, // 10% discount amount
          dealerDiscountPercentage: 10,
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
