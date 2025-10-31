import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import Employee from '@/models/Employee';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all enquiries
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

    // Get user to check role - check both User and Employee collections
    let user = await User.findById(decoded.id).select('role');
    let isEmployee = false;
    
    if (!user) {
      // Check if it's an employee
      const employee = await Employee.findById(decoded.id).select('_id');
      if (!employee) {
        return NextResponse.json(
          { success: false, message: 'User not found' },
          { status: 404 }
        );
      }
      isEmployee = true;
    }

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const employeeFilterId = searchParams.get('employee');
    const dateFilter = searchParams.get('dateFilter');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Role-based filtering: admin sees all, employee sees only assigned enquiries
    const query = { isActive: true };
    if (isEmployee || user?.role === 'employee') {
      // Employees only see enquiries assigned to them
      query.assignedTo = decoded.id;
    }

    // Employee filter (admin only)
    if (employeeFilterId && !isEmployee && user?.role !== 'employee') {
      query.assignedTo = employeeFilterId;
    }

    // Date filter
    if (dateFilter) {
      const now = new Date();
      let dateQuery = {};

      switch (dateFilter) {
        case 'today':
          const startOfDay = new Date(now.setHours(0, 0, 0, 0));
          const endOfDay = new Date(now.setHours(23, 59, 59, 999));
          dateQuery = { $gte: startOfDay, $lte: endOfDay };
          break;

        case 'week':
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay());
          startOfWeek.setHours(0, 0, 0, 0);
          dateQuery = { $gte: startOfWeek };
          break;

        case 'year':
          const startOfYear = new Date(now.getFullYear(), 0, 1);
          dateQuery = { $gte: startOfYear };
          break;

        case 'custom':
          if (startDate && endDate) {
            dateQuery = {
              $gte: new Date(startDate),
              $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999))
            };
          }
          break;
      }

      if (Object.keys(dateQuery).length > 0) {
        query.createdAt = dateQuery;
      }
    }

    let enquiries = await Enquiry.find(query)
      .populate({
        path: 'products.product',
        select: 'name image customerPrice customerDiscount customerDiscountPrice category',
        populate: {
          path: 'category',
          select: 'name'
        }
      })
      .sort({ createdAt: -1 })
      .lean();

    // Manually populate createdBy, updatedBy, and assignedTo from both User and Employee collections
    for (let enquiry of enquiries) {
      if (enquiry.createdBy) {
        let creator = await User.findById(enquiry.createdBy).select('name email').lean();
        if (!creator) {
          creator = await Employee.findById(enquiry.createdBy).select('firstName lastName email').lean();
          if (creator) {
            creator.name = `${creator.firstName} ${creator.lastName}`;
          }
        }
        enquiry.createdBy = creator;
      }
      if (enquiry.updatedBy) {
        let updater = await User.findById(enquiry.updatedBy).select('name email').lean();
        if (!updater) {
          updater = await Employee.findById(enquiry.updatedBy).select('firstName lastName email').lean();
          if (updater) {
            updater.name = `${updater.firstName} ${updater.lastName}`;
          }
        }
        enquiry.updatedBy = updater;
      }
      if (enquiry.assignedTo) {
        let assignee = await User.findById(enquiry.assignedTo).select('name email').lean();
        if (!assignee) {
          assignee = await Employee.findById(enquiry.assignedTo).select('firstName lastName email').lean();
          if (assignee) {
            assignee.name = `${assignee.firstName} ${assignee.lastName}`;
          }
        }
        enquiry.assignedTo = assignee;
      }
    }

    return NextResponse.json({
      success: true,
      enquiries: enquiries,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/enquiries error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch enquiries' },
      { status: 500 }
    );
  }
}

// POST - Create new enquiry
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
    const { name, email, phone, address, city, state, pincode, status, message, notes, products, advancePayment } = body;

    // Validation
    if (!name || !email || !phone || !message) {
      return NextResponse.json(
        { success: false, message: 'Name, email, phone, and message are required' },
        { status: 400 }
      );
    }

    // Validate products if provided
    const enquiryProducts = [];
    if (products && Array.isArray(products) && products.length > 0) {
      for (const prod of products) {
        if (!prod.product || !prod.basePrice || prod.finalPrice === undefined) {
          return NextResponse.json(
            { success: false, message: 'Invalid product data' },
            { status: 400 }
          );
        }
        const quantity = parseInt(prod.quantity) || 1;
        if (quantity < 1) {
          return NextResponse.json(
            { success: false, message: 'Product quantity must be at least 1' },
            { status: 400 }
          );
        }
        enquiryProducts.push({
          product: prod.product,
          quantity: quantity,
          basePrice: parseFloat(prod.basePrice),
          discountPercent: parseFloat(prod.discountPercent) || 0,
          finalPrice: parseFloat(prod.finalPrice),
        });
      }
    }

    // Generate unique enquiry number
    const generateEnquiryNumber = async () => {
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      
      // Find the last enquiry number for this month
      const lastEnquiry = await Enquiry.findOne({
        enquiryNumber: new RegExp(`^ENQ${year}${month}`)
      }).sort({ enquiryNumber: -1 });

      let sequence = 1;
      if (lastEnquiry && lastEnquiry.enquiryNumber) {
        const lastSequence = parseInt(lastEnquiry.enquiryNumber.slice(-4));
        sequence = lastSequence + 1;
      }

      return `ENQ${year}${month}${String(sequence).padStart(4, '0')}`;
    };

    const enquiryNumber = await generateEnquiryNumber();

    const enquiry = new Enquiry({
      enquiryNumber: enquiryNumber,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      address: address?.trim() || '',
      city: city?.trim() || '',
      state: state?.trim() || '',
      pincode: pincode?.trim() || '',
      status: status || 'assigned',
      message: message.trim(),
      notes: notes?.trim() || '',
      products: enquiryProducts,
      advancePayment: parseFloat(advancePayment) || 0,
      createdBy: decoded.id,
    });

    await enquiry.save();
    
    await enquiry.populate([
      {
        path: 'products.product',
        select: 'name image customerPrice customerDiscount customerDiscountPrice category',
        populate: {
          path: 'category',
          select: 'name'
        }
      },
      { path: 'createdBy', select: 'name email' }
    ]);

    return NextResponse.json({
      success: true,
      message: 'Enquiry created successfully',
      enquiry: enquiry,
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/enquiries error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create enquiry' },
      { status: 500 }
    );
  }
}
