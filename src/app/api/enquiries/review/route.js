import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import User from '@/models/User';
import Product from '@/models/Product';
import Spare from '@/models/Spare';
import ProductCategory from '@/models/ProductCategory';
import EmployeeRole from '@/models/EmployeeRole';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all enquiries under review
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

    // Get user to check role
    const user = await User.findById(decoded.id).select('role');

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
    const dateFilter = searchParams.get('dateFilter');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const search = searchParams.get('search');

    // Build match stage for aggregation
    const matchStage = {
      isActive: true,
      status: 'under-review'
    };

    // Role-based filtering: Admin sees all, Employee sees only their assigned enquiries
    // (Modified to support 'EnquiryManagement.ViewAllEnquiries' permission)
    if (isEmployee) {
      // Need to fetch user with permissions again or use the one we have but it doesn't have permissions yet
      const userWithPerms = await User.findById(decoded.id).populate('employeeRole', 'menuPermissions').select('employeeRole');
      const hasViewAllPermission = userWithPerms?.employeeRole?.menuPermissions?.includes('EnquiryManagement.ViewAllEnquiries');

      if (!hasViewAllPermission) {
        matchStage.assignedTo = new mongoose.Types.ObjectId(decoded.id);
      } else if (employeeFilterId) {
        matchStage.assignedTo = new mongoose.Types.ObjectId(employeeFilterId);
      }
    } else if (isAdmin && employeeFilterId) {
      matchStage.assignedTo = new mongoose.Types.ObjectId(employeeFilterId);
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
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      matchStage.$or = [
        { name: searchRegex },
        { enquiryNumber: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
        { message: searchRegex }
      ];
    }

    // Use aggregation for better performance
    const enquiries = await Enquiry.aggregate([
      // Match stage - filter enquiries
      { $match: matchStage },

      // Lookup products
      {
        $lookup: {
          from: 'products',
          localField: 'products.product',
          foreignField: '_id',
          as: 'productDetails'
        }
      },
      // Lookup spares
      {
        $lookup: {
          from: 'spares',
          localField: 'spares.spare',
          foreignField: '_id',
          as: 'spareDetails'
        }
      },

      // Lookup createdBy user
      {
        $lookup: {
          from: 'users',
          localField: 'createdBy',
          foreignField: '_id',
          as: 'createdByUser'
        }
      },

      // Lookup updatedBy user
      {
        $lookup: {
          from: 'users',
          localField: 'updatedBy',
          foreignField: '_id',
          as: 'updatedByUser'
        }
      },

      // Lookup assignedTo user
      {
        $lookup: {
          from: 'users',
          localField: 'assignedTo',
          foreignField: '_id',
          as: 'assignedToUser'
        }
      },

      // Lookup product categories
      {
        $lookup: {
          from: 'productcategories',
          localField: 'productDetails.category',
          foreignField: '_id',
          as: 'categoryDetails'
        }
      },

      // Add computed fields
      {
        $addFields: {
          // Map products with details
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
                          productDetail: {
                            $arrayElemAt: [
                              {
                                $filter: {
                                  input: '$productDetails',
                                  cond: { $eq: ['$$this._id', '$$prod.product'] }
                                }
                              },
                              0
                            ]
                          }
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
                                cat: {
                                  $arrayElemAt: [
                                    {
                                      $filter: {
                                        input: '$categoryDetails',
                                        cond: { $eq: ['$$this._id', '$$productDetail.category'] }
                                      }
                                    },
                                    0
                                  ]
                                }
                              },
                              in: {
                                _id: '$$cat._id',
                                name: '$$cat.name'
                              }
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
          // Map spares with details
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
                          spareDetail: {
                            $arrayElemAt: [
                              {
                                $filter: {
                                  input: '$spareDetails',
                                  cond: { $eq: ['$$this._id', '$$sp.spare'] }
                                }
                              },
                              0
                            ]
                          }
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
          // Format createdBy
          createdBy: {
            $let: {
              vars: { user: { $arrayElemAt: ['$createdByUser', 0] } },
              in: {
                _id: '$$user._id',
                email: '$$user.email',
                name: {
                  $cond: {
                    if: { $and: ['$$user.firstName', '$$user.lastName'] },
                    then: { $concat: ['$$user.firstName', ' ', '$$user.lastName'] },
                    else: '$$user.name'
                  }
                },
                firstName: '$$user.firstName',
                lastName: '$$user.lastName'
              }
            }
          },
          // Format updatedBy
          updatedBy: {
            $let: {
              vars: { user: { $arrayElemAt: ['$updatedByUser', 0] } },
              in: {
                $cond: {
                  if: '$$user',
                  then: {
                    _id: '$$user._id',
                    email: '$$user.email',
                    name: {
                      $cond: {
                        if: { $and: ['$$user.firstName', '$$user.lastName'] },
                        then: { $concat: ['$$user.firstName', ' ', '$$user.lastName'] },
                        else: '$$user.name'
                      }
                    },
                    firstName: '$$user.firstName',
                    lastName: '$$user.lastName'
                  },
                  else: null
                }
              }
            }
          },
          // Format assignedTo
          assignedTo: {
            $let: {
              vars: { user: { $arrayElemAt: ['$assignedToUser', 0] } },
              in: {
                $cond: {
                  if: '$$user',
                  then: {
                    _id: '$$user._id',
                    email: '$$user.email',
                    name: {
                      $cond: {
                        if: { $and: ['$$user.firstName', '$$user.lastName'] },
                        then: { $concat: ['$$user.firstName', ' ', '$$user.lastName'] },
                        else: '$$user.name'
                      }
                    },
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

      // Remove temporary fields
      {
        $project: {
          productDetails: 0,
          spareDetails: 0,
          categoryDetails: 0,
          createdByUser: 0,
          updatedByUser: 0,
          assignedToUser: 0
        }
      },

      // Sort by creation date (newest first)
      { $sort: { createdAt: -1 } }
    ]);

    return NextResponse.json({
      success: true,
      enquiries: enquiries,
    }, { status: 200 });

  } catch (error) {
    console.error('GET /api/enquiries/review error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch enquiries under review' },
      { status: 500 }
    );
  }
}
