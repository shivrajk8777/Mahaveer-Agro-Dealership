import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import ProductCategory from '@/models/ProductCategory';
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

    // Fetch all products with proper population using dynamic refs
    const Product = await getProductModel();
    const allProducts = await Product.find({ isActive: { $ne: false } })
      .populate({
        path: 'category',
        select: 'name description'
      })
      .populate({
        path: 'createdBy',
        select: 'name email firstName lastName'
      })
      .populate({
        path: 'updatedBy',
        select: 'name email firstName lastName'
      })
      .sort({ createdAt: -1 })
      .lean();

    // Format employee names (combine firstName + lastName)
    const productsWithUsers = allProducts.map(product => {
      if (product.createdBy && product.createdBy.firstName) {
        product.createdBy.name = `${product.createdBy.firstName} ${product.createdBy.lastName}`;
      }
      if (product.updatedBy && product.updatedBy.firstName) {
        product.updatedBy.name = `${product.updatedBy.firstName} ${product.updatedBy.lastName}`;
      }
      return product;
    });

    return NextResponse.json({
      success: true,
      products: productsWithUsers,
      message: productsWithUsers.length === 0 ? 'No products found' : 'Products fetched successfully'
    });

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

    // Determine if user exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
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
    if (!name || !category || !dealershipPrice || !customerPrice || !hsnCode || !image) {
      return NextResponse.json(
        { success: false, message: 'Please fill all required fields: name, category, prices, HSN code, and image' },
        { status: 400 }
      );
    }

    const dPrice = parseFloat(dealershipPrice);
    if (isNaN(dPrice) || dPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Dealership price must be greater than 0' },
        { status: 400 }
      );
    }

    const cPrice = parseFloat(customerPrice);
    if (isNaN(cPrice) || cPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Customer price must be greater than 0' },
        { status: 400 }
      );
    }

    const dDiscount = parseFloat(dealershipDiscount !== null && dealershipDiscount !== undefined && dealershipDiscount !== '' ? dealershipDiscount : 0);
    if (isNaN(dDiscount) || dDiscount < 0 || dDiscount > 100) {
      return NextResponse.json(
        { success: false, message: 'Dealership discount must be between 0 and 100' },
        { status: 400 }
      );
    }

    const cDiscount = parseFloat(customerDiscount !== null && customerDiscount !== undefined && customerDiscount !== '' ? customerDiscount : 0);
    if (isNaN(cDiscount) || cDiscount < 0 || cDiscount > 100) {
      return NextResponse.json(
        { success: false, message: 'Customer discount must be between 0 and 100' },
        { status: 400 }
      );
    }

    const gstVal = parseFloat(gst !== null && gst !== undefined && gst !== '' ? gst : 0);
    if (isNaN(gstVal) || gstVal < 0 || gstVal > 100) {
      return NextResponse.json(
        { success: false, message: 'GST must be between 0 and 100' },
        { status: 400 }
      );
    }

    const finalDDiscountPrice = dealershipDiscountPrice && !isNaN(parseFloat(dealershipDiscountPrice))
      ? parseFloat(dealershipDiscountPrice)
      : parseFloat((dPrice - (dPrice * dDiscount / 100)).toFixed(2));

    const finalCDiscountPrice = customerDiscountPrice && !isNaN(parseFloat(customerDiscountPrice))
      ? parseFloat(customerDiscountPrice)
      : parseFloat((cPrice - (cPrice * cDiscount / 100)).toFixed(2));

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
      dealershipPrice: dPrice,
      dealershipDiscount: dDiscount,
      dealershipDiscountPrice: finalDDiscountPrice,
      customerPrice: cPrice,
      customerDiscount: cDiscount,
      customerDiscountPrice: finalCDiscountPrice,
      gst: gstVal,
      hsnCode: hsnCode.trim(),
      image: uploadResponse.secure_url,
      createdBy: decoded.id,
      isActive: true,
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
