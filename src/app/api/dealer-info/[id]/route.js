import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import DealerInfo from '@/models/DealerInfo';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch single dealer information
export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    
    // Await params in Next.js 15
    const { id } = await params;
    
    const dealerInfo = await DealerInfo.findById(id)
      .populate('collectedBy', 'name email firstName lastName')
      .populate('updatedBy', 'name email firstName lastName')
      .lean();

    if (!dealerInfo) {
      return NextResponse.json(
        { success: false, message: 'Dealer information not found' },
        { status: 404 }
      );
    }

    // Format employee names
    if (dealerInfo.collectedBy && dealerInfo.collectedBy.firstName) {
      dealerInfo.collectedBy.name = `${dealerInfo.collectedBy.firstName} ${dealerInfo.collectedBy.lastName}`;
    }
    if (dealerInfo.updatedBy && dealerInfo.updatedBy.firstName) {
      dealerInfo.updatedBy.name = `${dealerInfo.updatedBy.firstName} ${dealerInfo.updatedBy.lastName}`;
    }

    return NextResponse.json({
      success: true,
      data: dealerInfo,
    });
  } catch (error) {
    console.error('GET /api/dealer-info/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch dealer information' },
      { status: 500 }
    );
  }
}

// PUT - Update dealer information
export async function PUT(request, { params }) {
  try {
    await connectToDatabase();
    
    // Await params in Next.js 15
    const { id } = await params;
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }
    
    // Determine if user is admin or employee
    let userModel = 'User';
    const user = await User.findById(decoded.id);
    if (!user) {
      const employee = await Employee.findById(decoded.id);
      if (employee) {
        userModel = 'Employee';
      }
    }

    const dealerInfo = await DealerInfo.findById(id);
    if (!dealerInfo || !dealerInfo.isActive) {
      return NextResponse.json(
        { success: false, message: 'Dealer information not found' },
        { status: 404 }
      );
    }
    
    // For backward compatibility: if old dealer info doesn't have collectedByModel, set it
    if (!dealerInfo.collectedByModel && dealerInfo.collectedBy) {
      const creator = await User.findById(dealerInfo.collectedBy);
      if (creator) {
        dealerInfo.collectedByModel = 'User';
      } else {
        const employeeCreator = await Employee.findById(dealerInfo.collectedBy);
        if (employeeCreator) {
          dealerInfo.collectedByModel = 'Employee';
        } else {
          dealerInfo.collectedByModel = 'User'; // Default fallback
        }
      }
    }

    const data = await request.json();

    // Update fields
    Object.keys(data).forEach(key => {
      if (key !== '_id' && key !== 'collectedBy' && key !== 'collectedByModel' && key !== 'createdAt') {
        dealerInfo[key] = data[key];
      }
    });

    dealerInfo.updatedBy = decoded.id;
    dealerInfo.updatedByModel = userModel;

    await dealerInfo.save();
    
    await dealerInfo.populate('collectedBy', 'name email firstName lastName');
    await dealerInfo.populate('updatedBy', 'name email firstName lastName');

    // Format employee names
    const dealerInfoObj = dealerInfo.toObject();
    if (dealerInfoObj.collectedBy && dealerInfoObj.collectedBy.firstName) {
      dealerInfoObj.collectedBy.name = `${dealerInfoObj.collectedBy.firstName} ${dealerInfoObj.collectedBy.lastName}`;
    }
    if (dealerInfoObj.updatedBy && dealerInfoObj.updatedBy.firstName) {
      dealerInfoObj.updatedBy.name = `${dealerInfoObj.updatedBy.firstName} ${dealerInfoObj.updatedBy.lastName}`;
    }

    return NextResponse.json({
      success: true,
      message: 'Dealer information updated successfully',
      data: dealerInfoObj,
    });

  } catch (error) {
    console.error('PUT /api/dealer-info/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update dealer information' },
      { status: 500 }
    );
  }
}

// DELETE - Delete dealer information (soft delete)
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    
    // Await params in Next.js 15
    const { id } = await params;
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Access token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const dealerInfo = await DealerInfo.findById(id);
    if (!dealerInfo) {
      return NextResponse.json(
        { success: false, message: 'Dealer information not found' },
        { status: 404 }
      );
    }

    // Soft delete
    dealerInfo.isActive = false;
    await dealerInfo.save();

    return NextResponse.json({
      success: true,
      message: 'Dealer information deleted successfully',
    });

  } catch (error) {
    console.error('DELETE /api/dealer-info/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete dealer information' },
      { status: 500 }
    );
  }
}
