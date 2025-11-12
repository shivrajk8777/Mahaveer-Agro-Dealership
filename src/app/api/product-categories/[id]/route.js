import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import ProductCategory from '@/models/ProductCategory';
import { verifyJwt } from '@/lib/jwt';

// PUT - Update product category
export async function PUT(request, { params }) {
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

    const { id } = params;
    const body = await request.json();
    const { name, description } = body;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Category name is required' },
        { status: 400 }
      );
    }

    // Check if category exists
    const category = await ProductCategory.findById(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    // Check if another category with same name exists
    const existingCategory = await ProductCategory.findOne({ 
      name: { $regex: new RegExp('^' + name.trim() + '$', 'i') },
      _id: { $ne: id }
    });

    if (existingCategory) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    // Update category
    category.name = name.trim();
    category.description = description?.trim() || '';
    category.updatedBy = decoded.id;

    await category.save();
    await category.populate('createdBy', 'name email');
    await category.populate('updatedBy', 'name email');

    return NextResponse.json({
      success: true,
      message: 'Category updated successfully',
      category: category,
    }, { status: 200 });

  } catch (error) {
    console.error('PUT /api/product-categories/[id] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update category' },
      { status: 500 }
    );
  }
}

// DELETE - Delete product category
export async function DELETE(request, { params }) {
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

    const { id } = params;

    // Check if category exists
    const category = await ProductCategory.findById(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    // Soft delete
    category.isActive = false;
    category.updatedBy = decoded.id;
    await category.save();

    return NextResponse.json({
      success: true,
      message: 'Category deleted successfully',
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE /api/product-categories/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete category' },
      { status: 500 }
    );
  }
}
