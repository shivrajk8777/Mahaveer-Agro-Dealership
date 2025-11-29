import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch customer details by phone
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

    const { phone } = params;

    // Find customer
    const customer = await EnquiryCustomer.findOne({
      phone: phone,
      isActive: true
    }).populate('assignedEmployee', 'firstName lastName email phoneNumber')
      .populate('createdBy', 'name email')
      .lean();

    if (!customer) {
      return NextResponse.json(
        { success: false, message: 'Customer not found' },
        { status: 404 }
      );
    }

    // Get all enquiries for this customer
    const enquiries = await Enquiry.find({
      phone: phone,
      isActive: true
    })
      .populate({
        path: 'products.product',
        select: 'name image customerPrice customerDiscount customerDiscountPrice category',
        populate: {
          path: 'category',
          select: 'name'
        }
      })
      .populate('createdBy', 'name email firstName lastName')
      .populate('assignedTo', 'name email firstName lastName')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      customer: customer,
      enquiries: enquiries,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/enquiry-customers/[phone] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch customer details' },
      { status: 500 }
    );
  }
}

// PUT - Update customer details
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

    const { phone } = params;
    const body = await request.json();
    const { name, email, alternativePhone, address, city, state, pincode } = body;

    // Find customer
    const customer = await EnquiryCustomer.findOne({
      phone: phone,
      isActive: true
    });

    if (!customer) {
      return NextResponse.json(
        { success: false, message: 'Customer not found' },
        { status: 404 }
      );
    }

    // Update customer fields
    if (name) customer.name = name.trim();
    if (email !== undefined) customer.email = email.trim().toLowerCase();
    if (alternativePhone !== undefined) customer.alternativePhone = alternativePhone.trim();
    if (address !== undefined) customer.address = address.trim();
    if (city !== undefined) customer.city = city.trim();
    if (state !== undefined) customer.state = state.trim();
    if (pincode !== undefined) customer.pincode = pincode.trim();

    customer.updatedBy = decoded.id;
    customer.updatedAt = new Date();

    await customer.save();

    // Populate the updated customer
    const updatedCustomer = await EnquiryCustomer.findById(customer._id)
      .populate('assignedEmployee', 'firstName lastName email phoneNumber')
      .populate('createdBy', 'name email')
      .lean();

    return NextResponse.json({
      success: true,
      message: 'Customer updated successfully',
      customer: updatedCustomer,
    }, { status: 200 });

  } catch (error) {
    console.error('PUT /api/enquiry-customers/[phone] error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update customer' },
      { status: 500 }
    );
  }
}
