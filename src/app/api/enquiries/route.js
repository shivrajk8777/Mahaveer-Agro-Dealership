import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import Product from '@/models/Product';
import Spare from '@/models/Spare'; // Required so Mongoose registers the schema for populate()
import ProductCategory from '@/models/ProductCategory';
import EmployeeRole from '@/models/EmployeeRole';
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

    // Get user to check role - check User collection
    const user = await User.findById(decoded.id).populate('employeeRole', 'menuPermissions').select('role employeeRole');

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    const isEmployee = user.role === 'employee';
    const isAdmin = user.role === 'admin';

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const employeeFilterId = searchParams.get('employee');
    const statusFilter = searchParams.get('status');
    const dateFilter = searchParams.get('dateFilter');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Pagination params
    const page = parseInt(searchParams.get('page') || '1');
    const limitParams = searchParams.get('limit');
    // If limit is 'all' (legacy) or not provided, defaulting to 10 for safety in new implementation, 
    // but ideally frontend sends specific number. 
    // If frontend sends 'all', we might handle it or just cap it. The plan said cap at 100.
    let limit = 10;
    if (limitParams && limitParams !== 'all') {
      limit = parseInt(limitParams);
    } else if (limitParams === 'all') {
      limit = 100; // Cap 'all' at 100
    }

    const skip = (page - 1) * limit;

    // Build match stage for aggregation
    const matchStage = { isActive: true };

    // Role-based filtering
    if (isEmployee) {
      const hasViewAllPermission = user.employeeRole?.menuPermissions?.includes('EnquiryManagement.ViewAllEnquiries');
      if (!hasViewAllPermission) {
        // Employees without "View All" permission only see their own enquiries
        matchStage.assignedTo = new mongoose.Types.ObjectId(decoded.id);
      } else if (employeeFilterId) {
        // Employees with "View All" permission can use the employee filter
        matchStage.assignedTo = new mongoose.Types.ObjectId(employeeFilterId);
      }
    } else if (isAdmin && employeeFilterId) {
      // Admins can always use the employee filter
      matchStage.assignedTo = new mongoose.Types.ObjectId(employeeFilterId);
    }

    // Status filter
    if (statusFilter) {
      matchStage.status = statusFilter;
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
        matchStage.createdAt = dateQuery;
      }
    }


    // Search filter
    const search = searchParams.get('search');
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      matchStage.$or = [
        { name: searchRegex },
        { enquiryNumber: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
        { remarks: searchRegex },
        { 'products.productName': searchRegex }
      ];
    }

    // Use aggregation for better performance
    const result = await Enquiry.aggregate([
      // Match stage
      { $match: matchStage },
      // Sort
      { $sort: { createdAt: -1 } },
      // Facet for pagination
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [
            { $skip: skip },
            { $limit: limit },
            // Lookups
            {
              $lookup: {
                from: 'products',
                localField: 'products.product',
                foreignField: '_id',
                as: 'productDetails'
              }
            },
            {
              $lookup: {
                from: 'spares',
                localField: 'spares.spare',
                foreignField: '_id',
                as: 'spareDetails'
              }
            },
            {
              $lookup: {
                from: 'users',
                localField: 'createdBy',
                foreignField: '_id',
                as: 'createdByUser'
              }
            },
            {
              $lookup: {
                from: 'users',
                localField: 'updatedBy',
                foreignField: '_id',
                as: 'updatedByUser'
              }
            },
            {
              $lookup: {
                from: 'users',
                localField: 'assignedTo',
                foreignField: '_id',
                as: 'assignedToUser'
              }
            },
            // Lookups for nested
            {
              $lookup: {
                from: 'productcategories',
                localField: 'productDetails.category',
                foreignField: '_id',
                as: 'categoryDetails'
              }
            },
            // Add Fields (Mapping)
            {
              $addFields: {
                products: {
                  $map: {
                    input: '$products',
                    as: 'prod',
                    in: {
                      $mergeObjects: [
                        '$$prod',
                        {
                          product: {
                            $let: {
                              vars: {
                                productDetail: { $arrayElemAt: [{ $filter: { input: '$productDetails', cond: { $eq: ['$$this._id', '$$prod.product'] } } }, 0] }
                              },
                              in: {
                                _id: '$$productDetail._id',
                                name: '$$productDetail.name',
                                image: '$$productDetail.image',
                                customerPrice: '$$productDetail.customerPrice',
                                customerDiscount: '$$productDetail.customerDiscount',
                                customerDiscountPrice: '$$productDetail.customerDiscountPrice',
                                category: {
                                  $let: {
                                    vars: {
                                      cat: { $arrayElemAt: [{ $filter: { input: '$categoryDetails', cond: { $eq: ['$$this._id', '$$productDetail.category'] } } }, 0] }
                                    },
                                    in: { _id: '$$cat._id', name: '$$cat.name' }
                                  }
                                }
                              }
                            }
                          }
                        }
                      ]
                    }
                  }
                },
                spares: {
                  $map: {
                    input: '$spares',
                    as: 'sp',
                    in: {
                      $mergeObjects: [
                        '$$sp',
                        {
                          spare: {
                            $let: {
                              vars: {
                                spareDetail: { $arrayElemAt: [{ $filter: { input: '$spareDetails', cond: { $eq: ['$$this._id', '$$sp.spare'] } } }, 0] }
                              },
                              in: {
                                _id: '$$spareDetail._id',
                                name: '$$spareDetail.name',
                                spareCode: '$$spareDetail.spareCode',
                                customerPrice: '$$spareDetail.customerPrice',
                                dealerPrice: '$$spareDetail.dealerPrice',
                                gst: '$$spareDetail.gst',
                                product: '$$spareDetail.product'
                              }
                            }
                          }
                        }
                      ]
                    }
                  }
                },
                createdBy: {
                  $let: {
                    vars: { user: { $arrayElemAt: ['$createdByUser', 0] } },
                    in: {
                      _id: '$$user._id',
                      email: '$$user.email',
                      name: { $cond: { if: { $and: ['$$user.firstName', '$$user.lastName'] }, then: { $concat: ['$$user.firstName', ' ', '$$user.lastName'] }, else: '$$user.name' } },
                      firstName: '$$user.firstName',
                      lastName: '$$user.lastName'
                    }
                  }
                },
                updatedBy: {
                  $let: {
                    vars: { user: { $arrayElemAt: ['$updatedByUser', 0] } },
                    in: {
                      $cond: {
                        if: '$$user',
                        then: {
                          _id: '$$user._id',
                          email: '$$user.email',
                          name: { $cond: { if: { $and: ['$$user.firstName', '$$user.lastName'] }, then: { $concat: ['$$user.firstName', ' ', '$$user.lastName'] }, else: '$$user.name' } },
                          firstName: '$$user.firstName',
                          lastName: '$$user.lastName'
                        },
                        else: null
                      }
                    }
                  }
                },
                assignedTo: {
                  $let: {
                    vars: { user: { $arrayElemAt: ['$assignedToUser', 0] } },
                    in: {
                      $cond: {
                        if: '$$user',
                        then: {
                          _id: '$$user._id',
                          email: '$$user.email',
                          name: { $cond: { if: { $and: ['$$user.firstName', '$$user.lastName'] }, then: { $concat: ['$$user.firstName', ' ', '$$user.lastName'] }, else: '$$user.name' } },
                          firstName: '$$user.firstName',
                          lastName: '$$user.lastName'
                        },
                        else: null
                      }
                    }
                  }
                }
              }
            },
            // Project remove
            {
              $project: {
                productDetails: 0,
                spareDetails: 0,
                categoryDetails: 0,
                createdByUser: 0,
                updatedByUser: 0,
                assignedToUser: 0
              }
            }
          ]
        }
      }
    ]);

    const enquiries = result[0].data;
    const total = result[0].metadata[0] ? result[0].metadata[0].total : 0;

    return NextResponse.json({
      success: true,
      enquiries: enquiries,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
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
    const { name, email, phone, alternativePhone, address, city, state, pincode, status, message, notes, products, spares, advancePayment } = body;

    console.log("alternative phone", alternativePhone);

    // Validation
    if (!name || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name and phone are required' },
        { status: 400 }
      );
    }

    // Check if user is employee or admin
    const user = await User.findById(decoded.id).select('role');
    const isEmployee = user && user.role === 'employee';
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

    // 1. Mandatory Product Validation
    if (!products || !Array.isArray(products) || products.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Please add at least one product to the enquiry' },
        { status: 400 }
      );
    }

    // 2. Duplicate Open Enquiry Check
    // Get product IDs being added
    const productIdsToEnquire = products.map(p => p.product);

    // Find any existing active enquiry for this customer that is NOT closed and contains any of these products
    const existingOpenEnquiry = await Enquiry.findOne({
      phone: phone.trim(),
      status: { $ne: 'closed' },
      'products.product': { $in: productIdsToEnquire },
      isActive: true
    }).select('enquiryNumber products');

    if (existingOpenEnquiry) {
      return NextResponse.json(
        {
          success: false,
          message: `Enquiry No ${existingOpenEnquiry.enquiryNumber} for this product is not closed yet`
        },
        { status: 400 }
      );
    }

    // Determine who should be assigned to this enquiry
    let assignToId = null;

    if (existingCustomer) {
      // If customer exists, assign to the employee who already has this customer
      assignToId = existingCustomer.assignedEmployee._id;
    } else {
      // If new customer, create EnquiryCustomer entry
      // For employees, assign to themselves; for admin, assign to admin
      assignToId = decoded.id;

      const newCustomer = new EnquiryCustomer({
        name: name.trim(),
        email: email?.trim().toLowerCase() || '',
        phone: phone.trim(),
        address: address?.trim() || '',
        city: city?.trim() || '',
        state: state?.trim() || '',
        pincode: pincode?.trim() || '',
        assignedEmployee: decoded.id,
        createdBy: decoded.id,
        alternativePhone: alternativePhone?.trim() || '',
      });

      try {
        await newCustomer.save();
        console.log('EnquiryCustomer created:', newCustomer._id);
      } catch (saveError) {
        console.error('Error saving EnquiryCustomer:', saveError);
        // If it's a duplicate key error (phone already exists), try to find existing
        if (saveError.code === 11000) {
          const existingByPhone = await EnquiryCustomer.findOne({ phone: phone.trim() });
          if (existingByPhone) {
            assignToId = existingByPhone.assignedEmployee;
          }
        } else {
          throw saveError; // Re-throw if it's not a duplicate key error
        }
      }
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
      alternativePhone: alternativePhone?.trim() || '',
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

    if (assignToId) {
      try {
        const Notification = (await import('@/models/Notification')).default;
        await Notification.create({
          recipient: assignToId,
          type: 'enquiry_assigned',
          title: 'New Enquiry Assigned',
          message: `Enquiry #${enquiry.enquiryNumber} from ${enquiry.name} has been assigned to you.`,
          enquiry: enquiry._id,
          assignedBy: decoded.id,
          isScheduled: false
        });
      } catch (notifErr) {
        console.error('Error creating notification on enquiry create:', notifErr);
      }
    }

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
