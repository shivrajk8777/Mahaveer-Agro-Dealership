import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { verifyJwt } from '@/lib/jwt';
import DealerPricing from '@/models/DealerPricing';
import Dealer from '@/models/Dealer';
import Product from '@/models/Product';

// GET - Fetch dealer pricing
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const { searchParams } = new URL(request.url);
    const dealerId = searchParams.get('dealerId');
    const productId = searchParams.get('productId');
    
    let query = { isActive: true };
    
    // Validate and add dealerId to query
    if (dealerId && dealerId !== 'null' && dealerId !== '[object Object]' && dealerId.length === 24) {
      query.dealer = dealerId;
    } else if (dealerId) {
      // Invalid dealer ID provided, return empty result
      return NextResponse.json({
        success: true,
        data: [],
        message: 'Invalid dealer ID provided'
      });
    }
    
    // Validate and add productId to query
    if (productId && productId !== 'null' && productId !== '[object Object]' && productId.length === 24) {
      query.product = productId;
    } else if (productId) {
      // Invalid product ID provided, return empty result
      return NextResponse.json({
        success: true,
        data: [],
        message: 'Invalid product ID provided'
      });
    }
    
    const pricing = await DealerPricing.find(query)
      .populate('dealer', 'name email company roleApplied')
      .populate('product', 'name image basePrice baseDiscount discountedPrice')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    
    return NextResponse.json({
      success: true,
      data: pricing
    });
    
  } catch (error) {
    console.error('GET /api/dealer-pricing error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch dealer pricing' },
      { status: 500 }
    );
  }
}

// POST - Create or update dealer pricing
export async function POST(request) {
  try {
    await connectToDatabase();
    
    // Verify JWT token
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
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
    
    const body = await request.json();
    const { 
      dealerId, 
      productId, 
      dealerPrice, 
      distributorPrice,
      dealerDiscountedPrice,
      distributorDiscountedPrice,
      dealerDiscountPercentage,
      distributorDiscountPercentage
    } = body;
    
    // Validate required fields
    if (!dealerId || !productId || dealerPrice === undefined || distributorPrice === undefined || 
        dealerDiscountedPrice === undefined || distributorDiscountedPrice === undefined) {
      return NextResponse.json(
        { success: false, message: 'All pricing fields are required' },
        { status: 400 }
      );
    }
    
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
    
    // Validate prices
    if (dealerPrice < 0 || distributorPrice < 0 || dealerDiscountedPrice < 0 || distributorDiscountedPrice < 0) {
      return NextResponse.json(
        { success: false, message: 'Prices cannot be negative' },
        { status: 400 }
      );
    }
    
    if (dealerPrice > product.basePrice || distributorPrice > product.basePrice) {
      return NextResponse.json(
        { success: false, message: 'Dealer and distributor prices cannot exceed base product price' },
        { status: 400 }
      );
    }
    
    if (dealerDiscountedPrice > dealerPrice || distributorDiscountedPrice > distributorPrice) {
      return NextResponse.json(
        { success: false, message: 'Discounted prices cannot exceed their respective base prices' },
        { status: 400 }
      );
    }
    
    // Validate discount percentages if provided
    if (dealerDiscountPercentage !== undefined && (dealerDiscountPercentage < 0 || dealerDiscountPercentage > 100)) {
      return NextResponse.json(
        { success: false, message: 'Discount percentages must be between 0 and 100' },
        { status: 400 }
      );
    }
    
    if (distributorDiscountPercentage !== undefined && (distributorDiscountPercentage < 0 || distributorDiscountPercentage > 100)) {
      return NextResponse.json(
        { success: false, message: 'Discount percentages must be between 0 and 100' },
        { status: 400 }
      );
    }
    
    // Check if pricing already exists for this dealer-product combination
    let existingPricing = await DealerPricing.findOne({
      dealer: dealerId,
      product: productId,
      isActive: true
    });
    
         if (existingPricing) {
       // Update existing pricing
       // Base price is automatically updated from the product's current price
       existingPricing.basePrice = product.basePrice;
       existingPricing.dealerPrice = dealerPrice;
       existingPricing.distributorPrice = distributorPrice;
       existingPricing.dealerDiscountedPrice = dealerDiscountedPrice;
       existingPricing.distributorDiscountedPrice = distributorDiscountedPrice;
       
       // Calculate discount percentages if not provided
       existingPricing.dealerDiscountPercentage = dealerDiscountPercentage !== undefined 
         ? dealerDiscountPercentage 
         : ((dealerPrice - dealerDiscountedPrice) / dealerPrice * 100);
       existingPricing.distributorDiscountPercentage = distributorDiscountPercentage !== undefined 
         ? distributorDiscountPercentage 
         : ((distributorPrice - distributorDiscountedPrice) / distributorPrice * 100);
       
      await existingPricing.save();
      
      await existingPricing.populate([
        { path: 'dealer', select: 'name email company roleApplied' },
        { path: 'product', select: 'name image basePrice baseDiscount discountedPrice' },
        { path: 'createdBy', select: 'name email' }
      ]);
      
      return NextResponse.json({
        success: true,
        message: 'Dealer pricing updated successfully',
        data: existingPricing
      });
         } else {
       // Create new pricing
       // Base price is automatically set from the product's price
       const newPricing = new DealerPricing({
         dealer: dealerId,
         product: productId,
         basePrice: product.basePrice,
         dealerPrice: dealerPrice,
         distributorPrice: distributorPrice,
         dealerDiscountedPrice: dealerDiscountedPrice,
         distributorDiscountedPrice: distributorDiscountedPrice,
         dealerDiscountPercentage: dealerDiscountPercentage !== undefined 
           ? dealerDiscountPercentage 
           : ((dealerPrice - dealerDiscountedPrice) / dealerPrice * 100),
         distributorDiscountPercentage: distributorDiscountPercentage !== undefined 
           ? distributorDiscountPercentage 
           : ((distributorPrice - distributorDiscountedPrice) / distributorPrice * 100),
         createdBy: decoded.id
       });
      
      await newPricing.save();
      
      await newPricing.populate([
        { path: 'dealer', select: 'name email company roleApplied' },
        { path: 'product', select: 'name image basePrice baseDiscount discountedPrice' },
        { path: 'createdBy', select: 'name email' }
      ]);
      
      return NextResponse.json({
        success: true,
        message: 'Dealer pricing created successfully',
        data: newPricing
      });
    }
    
  } catch (error) {
    console.error('POST /api/dealer-pricing error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Pricing already exists for this dealer-product combination' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create/update dealer pricing' },
      { status: 500 }
    );
  }
}
