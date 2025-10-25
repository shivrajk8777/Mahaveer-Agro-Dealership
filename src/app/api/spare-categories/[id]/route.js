import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import SpareCategory from '@/models/SpareCategory';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// PUT - Update spare category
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

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Category name is required' },
        { status: 400 }
      );
    }

    // Check if category exists
    const category = await SpareCategory.findById(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    // Check if another category with same name exists
    const existingCategory = await SpareCategory.findOne({ 
      name: name.trim(),
      _id: { $ne: id },
      isActive: true 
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

    const updatedCategory = await SpareCategory.findById(id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    return NextResponse.json({
      success: true,
      category: updatedCategory,
      message: 'Category updated successfully'
    });

  } catch (error) {
    console.error('PUT /api/spare-categories/[id] error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Failed to update category' },
      { status: 500 }
    );
  }
}

// DELETE - Delete spare category (soft delete)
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
    const category = await SpareCategory.findById(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    // Soft delete - set isActive to false
    category.isActive = false;
    category.updatedBy = decoded.id;
    await category.save();

    return NextResponse.json({
      success: true,
      message: 'Category deleted successfully'
    });

  } catch (error) {
    console.error('DELETE /api/spare-categories/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete category' },
      { status: 500 }
    );
  }
}
