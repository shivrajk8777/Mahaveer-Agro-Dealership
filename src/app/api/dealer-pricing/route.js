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
      query.dealerId = dealerId;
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
      query.productId = productId;
    } else if (productId) {
      // Invalid product ID provided, return empty result
      return NextResponse.json({
        success: true,
        data: [],
        message: 'Invalid product ID provided'
      });
    }
    
    const pricing = await DealerPricing.find(query)
      .populate('dealerId', 'name email company roleApplied')
      .populate('productId', 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice')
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
      dealerDiscountedPrice,
      dealerDiscountPercentage
    } = body;
    
    // Validate required fields
    if (!dealerId || !productId || dealerPrice === undefined || dealerDiscountedPrice === undefined) {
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
    if (dealerPrice < 0 || dealerDiscountedPrice < 0) {
      return NextResponse.json(
        { success: false, message: 'Prices cannot be negative' },
        { status: 400 }
      );
    }
    
    if (dealerPrice > product.dealershipPrice) {
      return NextResponse.json(
        { success: false, message: 'Dealer price cannot exceed dealership price' },
        { status: 400 }
      );
    }
    
    if (dealerDiscountedPrice > dealerPrice) {
      return NextResponse.json(
        { success: false, message: 'Discounted price cannot exceed dealer price' },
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
    
    // Check if pricing already exists for this dealer-product combination
    let existingPricing = await DealerPricing.findOne({
      dealerId: dealerId,
      productId: productId,
      isActive: true
    });
    
         if (existingPricing) {
       // Update existing pricing
       existingPricing.dealershipPrice = product.dealershipPrice;
       existingPricing.customerPrice = product.customerPrice;
       existingPricing.dealerPrice = dealerPrice;
       existingPricing.dealerDiscountedPrice = dealerDiscountedPrice;
       
       // Calculate discount percentages if not provided
       existingPricing.dealerDiscountPercentage = dealerDiscountPercentage !== undefined 
         ? dealerDiscountPercentage 
         : ((dealerPrice - dealerDiscountedPrice) / dealerPrice * 100);
       
      await existingPricing.save();
      
      await existingPricing.populate([
        { path: 'dealerId', select: 'name email company roleApplied' },
        { path: 'productId', select: 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice' },
        { path: 'createdBy', select: 'name email' }
      ]);
      
      return NextResponse.json({
        success: true,
        message: 'Dealer pricing updated successfully',
        data: existingPricing
      });
         } else {
       // Create new pricing
       const newPricing = new DealerPricing({
         dealerId: dealerId,
         productId: productId,
         dealershipPrice: product.dealershipPrice,
         customerPrice: product.customerPrice,
         dealerPrice: dealerPrice,
         dealerDiscountedPrice: dealerDiscountedPrice,
         dealerDiscountPercentage: dealerDiscountPercentage !== undefined 
           ? dealerDiscountPercentage 
           : ((dealerPrice - dealerDiscountedPrice) / dealerPrice * 100),
         createdBy: decoded.id
       });
      
      await newPricing.save();
      
      await newPricing.populate([
        { path: 'dealerId', select: 'name email company roleApplied' },
        { path: 'productId', select: 'name image dealershipPrice dealershipDiscount dealershipDiscountPrice customerPrice customerDiscount customerDiscountPrice' },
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
