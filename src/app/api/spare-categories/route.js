import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import SpareCategory from '@/models/SpareCategory';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET - Fetch all spare categories
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const categories = await SpareCategory.find({ isActive: true })
      .populate({
        path: 'createdBy',
        select: 'name email'
      })
      .populate({
        path: 'updatedBy',
        select: 'name email'
      })
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      categories: categories,
      message: categories.length === 0 ? 'No categories found' : 'Categories fetched successfully'
    });
  } catch (error) {
    console.error('GET /api/spare-categories error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST - Create new spare category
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

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Category name is required' },
        { status: 400 }
      );
    }

    // Check if category with same name already exists
    const existingCategory = await SpareCategory.findOne({ 
      name: name.trim(),
      isActive: true 
    });

    if (existingCategory) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    const newCategory = await SpareCategory.create({
      name: name.trim(),
      description: description?.trim() || '',
      createdBy: decoded.id,
    });

    const populatedCategory = await SpareCategory.findById(newCategory._id)
      .populate('createdBy', 'name email');

    return NextResponse.json({
      success: true,
      category: populatedCategory,
      message: 'Category created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/spare-categories error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Failed to create category' },
      { status: 500 }
    );
  }
}
