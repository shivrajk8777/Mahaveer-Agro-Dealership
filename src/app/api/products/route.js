import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

// Dynamic import to ensure we get the latest Product model
const getProductModel = async () => {
  const { default: Product } = await import('@/models/Product');
  return Product;
};

export const dynamic = 'force-dynamic';

// GET /api/products - Get all products
export async function GET(request) {
  try {
    await connectToDatabase();

    // const products = await Product.find({ isActive: true }).lean();

    // // If no products exist, create some sample products
    // if (products.length === 0) {
      // console.log('No products found, creating sample products...');
      
      // // Find an admin user to assign as creator
      // const adminUser = await User.findOne({ role: 'admin' });
      // if (!adminUser) {
      //   return NextResponse.json({ 
      //     success: false, 
      //     message: 'No admin user found to create products' 
      //   }, { status: 500 });
      // }

      // const sampleProducts = [
      //   {
      //     name: 'Tractor Seed Drill',
      //     image: '/images/seed-drill.jpg',
      //     price: 25000,
      //     stock: 50,
      //     createdBy: adminUser._id,
      //     isActive: true
      //   },
      //   {
      //     name: 'Rotavator',
      //     image: '/images/rotavator.jpg',
      //     price: 35000,
      //     stock: 30,
      //     createdBy: adminUser._id,
      //     isActive: true
      //   },
      //   {
      //     name: 'Cultivator',
      //     image: '/images/cultivator.jpg',
      //     price: 18000,
      //     stock: 40,
      //     createdBy: adminUser._id,
      //     isActive: true
      //   },
      //   {
      //     name: 'Harvester',
      //     image: '/images/harvester.jpg',
      //     price: 120000,
      //     stock: 10,
      //     createdBy: adminUser._id,
      //     isActive: true
      //   },
      //   {
      //     name: 'Power Harrow',
      //     image: '/images/power-harrow.jpg',
      //     price: 28000,
      //     stock: 25,
      //     createdBy: adminUser._id,
      //     isActive: true
      //   }
      // ];

      // await Product.insertMany(sampleProducts);
      // console.log('Sample products created successfully');

      // Fetch all products with proper population
      const Product = await getProductModel();
      const allProducts = await Product.find({})
        .populate({
          path: 'category',
          select: 'name description'
        })
        .populate({
          path: 'createdBy',
          select: 'name email'
        })
        .populate({
          path: 'updatedBy',
          select: 'name email'
        })
        .sort({ createdAt: -1 });
        
      // Convert to plain objects and ensure population worked
      const productsWithUsers = await Promise.all(
        allProducts.map(async (product) => {
          const productObj = product.toObject();
          
          // If population didn't work, manually fetch user data
          if (productObj.createdBy && typeof productObj.createdBy === 'string') {
            try {
              const creator = await User.findById(productObj.createdBy).select('name email').lean();
              productObj.createdBy = creator;
            } catch (error) {
              console.log('Error fetching creator:', error);
              productObj.createdBy = null;
            }
          }
          
          if (productObj.updatedBy && typeof productObj.updatedBy === 'string') {
            try {
              const updater = await User.findById(productObj.updatedBy).select('name email').lean();
              productObj.updatedBy = updater;
            } catch (error) {
              console.log('Error fetching updater:', error);
              productObj.updatedBy = null;
            }
          }
          
          return productObj;
        })
      );
      
      console.log('Fetched products with creator/updater info:', productsWithUsers.map(p => ({
        name: p.name,
        createdBy: p.createdBy,
        updatedBy: p.updatedBy,
        createdByType: typeof p.createdBy,
        updatedByType: typeof p.updatedBy
      })));
      
      return NextResponse.json({
        success: true,
        products: productsWithUsers,
        message: productsWithUsers.length === 0 ? 'No products found' : 'Products fetched successfully'
      });
    // }

    // return NextResponse.json({
    //   success: true,
    //   products: products
    // });

  } catch (err) {
    console.error('Fetch products error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// POST /api/products - Create new product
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
    
    const formData = await request.formData();
    const name = formData.get('name');
    const category = formData.get('category');
    const dealershipPrice = formData.get('dealershipPrice');
    const dealershipDiscount = formData.get('dealershipDiscount');
    const dealershipDiscountPrice = formData.get('dealershipDiscountPrice');
    const customerPrice = formData.get('customerPrice');
    const customerDiscount = formData.get('customerDiscount');
    const customerDiscountPrice = formData.get('customerDiscountPrice');
    const gst = formData.get('gst');
    const hsnCode = formData.get('hsnCode');
    const image = formData.get('image');
    const description = formData.get('description');
    
    // Validation
    if (!name || !category || !dealershipPrice || !dealershipDiscount || !dealershipDiscountPrice || 
        !customerPrice || !customerDiscount || !customerDiscountPrice || 
        !gst || !hsnCode || !image) {
      return NextResponse.json(
        { success: false, message: 'All fields are required' },
        { status: 400 }
      );
    }
    
    if (isNaN(dealershipPrice) || parseFloat(dealershipPrice) <= 0) {
      return NextResponse.json(
        { success: false, message: 'Dealership price must be greater than 0' },
        { status: 400 }
      );
    }
    
    if (isNaN(customerPrice) || parseFloat(customerPrice) <= 0) {
      return NextResponse.json(
        { success: false, message: 'Customer price must be greater than 0' },
        { status: 400 }
      );
    }
    
    if (isNaN(dealershipDiscount) || parseFloat(dealershipDiscount) < 0 || parseFloat(dealershipDiscount) > 100) {
      return NextResponse.json(
        { success: false, message: 'Dealership discount must be between 0 and 100' },
        { status: 400 }
      );
    }
    
    if (isNaN(customerDiscount) || parseFloat(customerDiscount) < 0 || parseFloat(customerDiscount) > 100) {
      return NextResponse.json(
        { success: false, message: 'Customer discount must be between 0 and 100' },
        { status: 400 }
      );
    }
    
    if (isNaN(gst) || parseFloat(gst) < 0 || parseFloat(gst) > 100) {
      return NextResponse.json(
        { success: false, message: 'GST must be between 0 and 100' },
        { status: 400 }
      );
    }
    
    // Upload image to Cloudinary
    const bytes = await image.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    const uploadResponse = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          folder: 'products',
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
    
    // Create product
    const productData = {
      name: name.trim(),
      category: category,
      dealershipPrice: parseFloat(dealershipPrice),
      dealershipDiscount: parseFloat(dealershipDiscount),
      dealershipDiscountPrice: parseFloat(dealershipDiscountPrice),
      customerPrice: parseFloat(customerPrice),
      customerDiscount: parseFloat(customerDiscount),
      customerDiscountPrice: parseFloat(customerDiscountPrice),
      gst: parseFloat(gst),
      hsnCode: hsnCode.trim(),
      image: uploadResponse.secure_url,
      createdBy: decoded.id,
      description: typeof description === 'string' ? description.trim() : ''
    };
    
    console.log('Creating product with data:', productData);
    
    const Product = await getProductModel();
    const product = new Product(productData);
    
    console.log('Product instance created, attempting to save...');
    await product.save();
    console.log('Product saved successfully');
    await product.populate('createdBy', 'name email');
    
    return NextResponse.json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
    
  } catch (error) {
    console.error('POST /api/products error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create product' },
      { status: 500 }
    );
  }
}
