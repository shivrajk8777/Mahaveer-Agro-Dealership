import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import ProductCategory from '@/models/ProductCategory';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all product categories
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded || !decoded.id) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const categories = await ProductCategory.find({ isActive: true })
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      categories: categories,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/product-categories error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST - Create new product category
export async function POST(request) {
  try {
    await connectToDatabase();
    
    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded || !decoded.id) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, description } = body;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Category name is required' },
        { status: 400 }
      );
    }

    // Check if category already exists
    const existingCategory = await ProductCategory.findOne({ 
      name: { $regex: new RegExp('^' + name.trim() + '$', 'i') }
    });

    if (existingCategory) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    const category = new ProductCategory({
      name: name.trim(),
      description: description?.trim() || '',
      createdBy: decoded.id,
    });

    await category.save();
    
    await category.populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Category created successfully',
      category: category,
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/product-categories error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create category' },
      { status: 500 }
    );
  }
}
