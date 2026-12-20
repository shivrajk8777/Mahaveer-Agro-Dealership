import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import Product from '@/models/Product';
import Spare from '@/models/Spare';
import ProductCategory from '@/models/ProductCategory';
import EmployeeRole from '@/models/EmployeeRole';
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

    const { phone } = await params;

    // Find customer
    let customer = await EnquiryCustomer.findOne({
      phone: phone,
      isActive: true
    }).populate('assignedEmployee', 'firstName lastName email phoneNumber')
      .populate('createdBy', 'name email')
      .lean();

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

    if (!customer) {
      // Fallback: If customer record not found but enquiries exist, create virtual customer from latest enquiry
      if (enquiries.length > 0) {
        const latestEnquiry = enquiries[0];
        customer = {
          _id: 'virtual_' + Date.now(), // Temporary ID
          name: latestEnquiry.name,
          email: latestEnquiry.email,
          phone: latestEnquiry.phone,
          alternativePhone: latestEnquiry.alternativePhone,
          address: latestEnquiry.address,
          city: latestEnquiry.city,
          state: latestEnquiry.state,
          pincode: latestEnquiry.pincode,
          assignedEmployee: latestEnquiry.assignedTo, // Use enquiry assignee as fallback
          isVirtual: true // Flag to indicate this is not a real record
        };
      } else {
        return NextResponse.json(
          { success: false, message: 'Customer not found' },
          { status: 404 }
        );
      }
    }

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

    const { phone } = await params;
    const body = await request.json();
    const { name, email, alternativePhone, address, city, state, pincode } = body;

    // Find customer
    let customer = await EnquiryCustomer.findOne({
      phone: phone,
      isActive: true
    });

    if (!customer) {
      // If customer doesn't exist (virtual customer case), create a new one
      console.log('Creating missing EnquiryCustomer for phone:', phone);
      customer = new EnquiryCustomer({
        phone: phone,
        assignedEmployee: decoded.id, // Assign to current user as default
        createdBy: decoded.id,
        isActive: true
      });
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

    // Sync updated customer details to all active enquiries for this phone
    await Enquiry.updateMany(
      { phone: phone, isActive: true },
      {
        $set: {
          name: customer.name,
          email: customer.email || '',
          alternativePhone: customer.alternativePhone || '',
          address: customer.address || '',
          city: customer.city || '',
          state: customer.state || '',
          pincode: customer.pincode || '',
          updatedBy: decoded.id,
        }
      }
    );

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
