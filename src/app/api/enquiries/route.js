import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import Employee from '@/models/Employee';
import EnquiryCustomer from '@/models/EnquiryCustomer';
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
    let employee = null;
    let hasEnquiryReviewPermission = false;
    
    if (!user) {
      // Check if it's an employee
      employee = await Employee.findById(decoded.id).populate('role', 'menuPermissions');
      if (!employee) {
        return NextResponse.json(
          { success: false, message: 'User not found' },
          { status: 404 }
        );
      }
      isEmployee = true;
      
      // Check if employee has "enquiry review" menu permission
      if (employee.role && employee.role.menuPermissions) {
        hasEnquiryReviewPermission = employee.role.menuPermissions.includes('EnquiryManagement.EnquiryReview');
      }
    }

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const employeeFilterId = searchParams.get('employee');
    const dateFilter = searchParams.get('dateFilter');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Role-based filtering
    const query = { isActive: true };
    
    // If admin, see all enquiries (no filter)
    // If employee with enquiry-review permission, see all enquiries
    // Otherwise, employees only see enquiries assigned to them
    if (isEmployee && !hasEnquiryReviewPermission) {
      // Regular employees only see enquiries assigned to them
      query.assignedTo = decoded.id;
    } else if (user?.role === 'employee') {
      // User model employees only see enquiries assigned to them
      query.assignedTo = decoded.id;
    }
    // Admin and employees with enquiry-review permission see all (no assignedTo filter)

    // Employee filter (admin and employees with enquiry-review permission)
    if (employeeFilterId && (user?.role === 'admin' || hasEnquiryReviewPermission)) {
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
      .populate({
        path: 'spares.spare',
        select: 'name spareCode customerPrice dealerPrice gst product',
        populate: {
          path: 'product',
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
    const { name, email, phone, address, city, state, pincode, status, message, notes, products, spares, advancePayment } = body;

    // Validation
    if (!name || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name and phone are required' },
        { status: 400 }
      );
    }

    // Check if user is employee or admin
    const employee = await Employee.findById(decoded.id);
    const isEmployee = !!employee;
    
    const user = await User.findById(decoded.id).select('role');
    const isAdmin = user && user.role === 'admin';

    // Check if customer already exists (by phone number)
    const existingCustomer = await EnquiryCustomer.findOne({ 
      phone: phone.trim(),
      isActive: true 
    }).populate('assignedEmployee', 'firstName lastName');

    // If customer exists and is assigned to a different employee, prevent creation (only for employees, not admin)
    if (existingCustomer && isEmployee && !isAdmin) {
      if (existingCustomer.assignedEmployee._id.toString() !== decoded.id) {
        const assignedEmployeeName = `${existingCustomer.assignedEmployee.firstName} ${existingCustomer.assignedEmployee.lastName}`;
        return NextResponse.json(
          { 
            success: false, 
            message: `यह customer पहले से ${assignedEmployeeName} को assigned है। केवल वही इस customer के लिए enquiry create कर सकते हैं।` 
          },
          { status: 403 }
        );
      }
    }

    // Determine who should be assigned to this enquiry
    let assignToId = null;
    
    if (existingCustomer) {
      // If customer exists, assign to the employee who already has this customer
      assignToId = existingCustomer.assignedEmployee._id;
    } else if (isEmployee) {
      // If new customer and employee is creating, assign to employee and register customer
      assignToId = decoded.id;
      const newCustomer = new EnquiryCustomer({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        address: address?.trim() || '',
        city: city?.trim() || '',
        state: state?.trim() || '',
        pincode: pincode?.trim() || '',
        assignedEmployee: decoded.id,
        createdBy: decoded.id,
      });
      await newCustomer.save();
    } else if (isAdmin) {
      // If new customer and admin is creating, assign to admin
      assignToId = decoded.id;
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
          discountAmount: parseFloat(prod.discountAmount) || 0,
          finalPrice: parseFloat(prod.finalPrice),
        });
      }
    }

    // Validate spares if provided
    const enquirySpares = [];
    if (spares && Array.isArray(spares) && spares.length > 0) {
      for (const spr of spares) {
        if (!spr.spare || !spr.basePrice || spr.finalPrice === undefined) {
          return NextResponse.json(
            { success: false, message: 'Invalid spare data' },
            { status: 400 }
          );
        }
        const quantity = parseInt(spr.quantity) || 1;
        if (quantity < 1) {
          return NextResponse.json(
            { success: false, message: 'Spare quantity must be at least 1' },
            { status: 400 }
          );
        }
        enquirySpares.push({
          spare: spr.spare,
          quantity: quantity,
          basePrice: parseFloat(spr.basePrice),
          discountPercent: parseFloat(spr.discountPercent) || 0,
          discountAmount: parseFloat(spr.discountAmount) || 0,
          finalPrice: parseFloat(spr.finalPrice),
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
      spares: enquirySpares,
      advancePayment: parseFloat(advancePayment) || 0,
      createdBy: decoded.id,
      assignedTo: assignToId,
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
      {
        path: 'spares.spare',
        select: 'name spareCode customerPrice dealerPrice gst product',
        populate: {
          path: 'product',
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
