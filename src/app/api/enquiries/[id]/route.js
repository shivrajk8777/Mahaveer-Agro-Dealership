import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import User from '@/models/User';
import Product from '@/models/Product';
import Spare from '@/models/Spare';
import ProductCategory from '@/models/ProductCategory';
import EmployeeRole from '@/models/EmployeeRole';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch single enquiry by ID
export async function GET(request, { params }) {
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

    const { id } = await params;

    let enquiry = await Enquiry.findById(id)
      .populate({
        path: 'products.product',
        select: 'name image description customerPrice customerDiscount customerDiscountPrice category gst hsnCode hsn',
        populate: {
          path: 'category',
          select: 'name'
        }
      })
      .populate({
        path: 'spares.spare',
        select: 'name image description spareCode customerPrice customerDiscount customerDiscountPrice product gst hsn',
        populate: {
          path: 'product',
          select: 'name'
        }
      })
      .populate({
        path: 'createdBy',
        select: 'name email firstName lastName phoneNumber phone mobile'
      })
      .populate({
        path: 'assignedTo',
        select: 'name email firstName lastName phoneNumber phone mobile'
      })
      .lean();

    if (!enquiry) {
      return NextResponse.json(
        { success: false, message: 'Enquiry not found' },
        { status: 404 }
      );
    }

    // Ensure latest customer details from EnquiryCustomer are reflected
    if (enquiry.phone) {
      const customer = await EnquiryCustomer.findOne({
        phone: enquiry.phone,
        isActive: true
      }).lean();

      if (customer) {
        if (customer.name) enquiry.name = customer.name;
        if (customer.email !== undefined) enquiry.email = customer.email;
        if (customer.alternativePhone !== undefined) enquiry.alternativePhone = customer.alternativePhone;
        if (customer.address !== undefined) enquiry.address = customer.address;
        if (customer.city !== undefined) enquiry.city = customer.city;
        if (customer.state !== undefined) enquiry.state = customer.state;
        if (customer.pincode !== undefined) enquiry.pincode = customer.pincode;
      }
    }

    // Transform creator and assigned user names for employees
    if (enquiry.createdBy) {
      if (enquiry.createdBy.firstName) {
        enquiry.createdBy.name = `${enquiry.createdBy.firstName} ${enquiry.createdBy.lastName || ''}`.trim();
      } else if (!enquiry.createdBy.name) {
        enquiry.createdBy.name = enquiry.createdBy.email || 'Mahaveer Agro Executive';
      }
    }

    if (enquiry.assignedTo) {
      if (enquiry.assignedTo.firstName) {
        enquiry.assignedTo.name = `${enquiry.assignedTo.firstName} ${enquiry.assignedTo.lastName || ''}`.trim();
      } else if (!enquiry.assignedTo.name) {
        enquiry.assignedTo.name = enquiry.assignedTo.email || 'Mahaveer Agro Executive';
      }
    }

    return NextResponse.json({
      success: true,
      enquiry: enquiry,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/enquiries/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch enquiry' },
      { status: 500 }
    );
  }
}

// PUT - Update enquiry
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

    const { id } = await params;
    const body = await request.json();
    const { name, email, phone, alternativePhone, address, city, state, pincode, status, message, notes, products, spares, advancePayment } = body;

    // Validation
    if (!name || !email || !phone || !message) {
      return NextResponse.json(
        { success: false, message: 'Name, email, phone, and message are required' },
        { status: 400 }
      );
    }

    // Check if enquiry exists
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return NextResponse.json(
        { success: false, message: 'Enquiry not found' },
        { status: 404 }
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

        // Fetch product name
        const productDetails = await Product.findById(prod.product).select('name');

        enquiryProducts.push({
          product: prod.product,
          productName: productDetails ? productDetails.name : '',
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

    // Update enquiry
    enquiry.name = name.trim();
    enquiry.email = email.trim().toLowerCase();
    enquiry.phone = phone.trim();
    enquiry.alternativePhone = alternativePhone?.trim() || '';
    enquiry.address = address?.trim() || '';
    enquiry.city = city?.trim() || '';
    enquiry.state = state?.trim() || '';
    enquiry.pincode = pincode?.trim() || '';
    enquiry.status = status || enquiry.status;
    enquiry.message = message.trim();
    enquiry.notes = notes?.trim() || '';
    enquiry.products = enquiryProducts;
    enquiry.spares = enquirySpares;
    enquiry.advancePayment = parseFloat(advancePayment) || 0;
    enquiry.updatedBy = decoded.id;

    await enquiry.save();
    await enquiry.populate([
      {
        path: 'products.product',
        select: 'name image customerPrice customerDiscount customerDiscountPrice category gst hsn',
        populate: {
          path: 'category',
          select: 'name'
        }
      },
      { path: 'createdBy', select: 'name email firstName lastName phoneNumber phone mobile' },
      { path: 'updatedBy', select: 'name email firstName lastName phoneNumber phone mobile' }
    ]);

    return NextResponse.json({
      success: true,
      message: 'Enquiry updated successfully',
      enquiry: enquiry,
    }, { status: 200 });

  } catch (error) {
    console.error('PUT /api/enquiries/[id] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update enquiry' },
      { status: 500 }
    );
  }
}

// DELETE - Delete enquiry (soft delete)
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

    const { id } = await params;

    // Check if enquiry exists
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return NextResponse.json(
        { success: false, message: 'Enquiry not found' },
        { status: 404 }
      );
    }

    // Soft delete
    enquiry.isActive = false;
    enquiry.updatedBy = decoded.id;
    await enquiry.save();

    return NextResponse.json({
      success: true,
      message: 'Enquiry deleted successfully',
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE /api/enquiries/[id] error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete enquiry' },
      { status: 500 }
    );
  }
}
