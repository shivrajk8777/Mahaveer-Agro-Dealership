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

    // Build match stage for aggregation
    const matchStage = {
      isActive: true,
      status: 'under-review'
    };

    // Role-based filtering: Admin sees all, Employee sees only their assigned enquiries
    if (isEmployee) {
      // Employees only see enquiries assigned to them
      matchStage.assignedTo = new mongoose.Types.ObjectId(decoded.id);
    }
    // If admin, see all under-review enquiries (no assignedTo filter)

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
