import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Product from '@/models/Product';
import User from '@/models/User';

export const dynamic = 'force-dynamic';

// GET /api/products - Get all products
export async function GET(request) {
  try {
    await connectToDatabase();

    const products = await Product.find({ isActive: true }).lean();

    // If no products exist, create some sample products
    if (products.length === 0) {
      console.log('No products found, creating sample products...');
      
      // Find an admin user to assign as creator
      const adminUser = await User.findOne({ role: 'admin' });
      if (!adminUser) {
        return NextResponse.json({ 
          success: false, 
          message: 'No admin user found to create products' 
        }, { status: 500 });
      }

      const sampleProducts = [
        {
          name: 'Tractor Seed Drill',
          image: '/images/seed-drill.jpg',
          price: 25000,
          stock: 50,
          createdBy: adminUser._id,
          isActive: true
        },
        {
          name: 'Rotavator',
          image: '/images/rotavator.jpg',
          price: 35000,
          stock: 30,
          createdBy: adminUser._id,
          isActive: true
        },
        {
          name: 'Cultivator',
          image: '/images/cultivator.jpg',
          price: 18000,
          stock: 40,
          createdBy: adminUser._id,
          isActive: true
        },
        {
          name: 'Harvester',
          image: '/images/harvester.jpg',
          price: 120000,
          stock: 10,
          createdBy: adminUser._id,
          isActive: true
        },
        {
          name: 'Power Harrow',
          image: '/images/power-harrow.jpg',
          price: 28000,
          stock: 25,
          createdBy: adminUser._id,
          isActive: true
        }
      ];

      await Product.insertMany(sampleProducts);
      console.log('Sample products created successfully');

      // Fetch the newly created products
      const newProducts = await Product.find({ isActive: true }).lean();
      return NextResponse.json({
        success: true,
        products: newProducts,
        message: 'Sample products created'
      });
    }

    return NextResponse.json({
      success: true,
      products: products
    });

  } catch (err) {
    console.error('Fetch products error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
