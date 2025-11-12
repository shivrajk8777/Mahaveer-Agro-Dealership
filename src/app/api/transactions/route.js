import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Transaction from '@/models/Transaction';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

// GET /api/transactions - Get all transactions with filters
export async function GET(request) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || '';
    const category = searchParams.get('category') || '';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const paymentMethod = searchParams.get('paymentMethod') || '';

    const skip = (page - 1) * limit;

    // Build query
    let query = { isActive: true };

    // Add search filter
    if (search) {
      query.$or = [
        { transactionId: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { referenceNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Add type filter
    if (type) {
      query.type = type;
    }

    // Add category filter
    if (category) {
      query.category = category;
    }

    // Add payment method filter
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }

    // Add date range filter
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) {
        query.transactionDate.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.transactionDate.$lte = end;
      }
    }

    const transactions = await Transaction.find(query)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ transactionDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Transaction.countDocuments(query);

    // Calculate summary statistics
    const stats = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' }
        }
      }
    ]);

    const summary = {
      totalIncome: 0,
      totalExpense: 0,
      balance: 0
    };

    stats.forEach(stat => {
      if (stat._id === 'income') {
        summary.totalIncome = stat.total;
      } else if (stat._id === 'expense') {
        summary.totalExpense = stat.total;
      }
    });

    summary.balance = summary.totalIncome - summary.totalExpense;

    return NextResponse.json({
      success: true,
      transactions,
      summary,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        totalRecords: total
      }
    });

  } catch (err) {
    console.error('Fetch transactions error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// POST /api/transactions - Create new transaction
export async function POST(request) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    // Handle both FormData and JSON
    const contentType = request.headers.get('content-type') || '';
    let transactionData;
    let attachmentFiles = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      
      transactionData = {
        type: formData.get('type'),
        category: formData.get('category'),
        amount: parseFloat(formData.get('amount')),
        description: formData.get('description'),
        paymentMethod: formData.get('paymentMethod'),
        referenceNumber: formData.get('referenceNumber'),
        relatedTo: formData.get('relatedTo'),
        relatedId: formData.get('relatedId'),
        relatedName: formData.get('relatedName'),
        transactionDate: formData.get('transactionDate') || new Date(),
        notes: formData.get('notes')
      };

      // Handle multiple attachments
      const files = formData.getAll('attachments');
      attachmentFiles = files.filter(file => file && file.size > 0);
    } else {
      transactionData = await request.json();
    }

    // Validate required fields
    if (!transactionData.type || !transactionData.category || !transactionData.amount || !transactionData.description) {
      return NextResponse.json({ 
        success: false, 
        message: 'Type, category, amount, and description are required' 
      }, { status: 400 });
    }

    // Upload attachments if provided
    const attachments = [];
    if (attachmentFiles.length > 0) {
      for (const file of attachmentFiles) {
        try {
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          
          const uploadResponse = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
              {
                resource_type: 'auto',
                folder: 'transaction-attachments',
                transformation: [
                  { quality: 'auto' }
                ]
              },
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            ).end(buffer);
          });

          attachments.push({
            url: uploadResponse.secure_url,
            fileName: file.name
          });
        } catch (uploadError) {
          console.error('Error uploading attachment:', uploadError);
        }
      }
    }

    // Create transaction
    const transaction = new Transaction({
      ...transactionData,
      attachments,
      createdBy: payload.id
    });

    await transaction.save();

    const populatedTransaction = await Transaction.findById(transaction._id)
      .populate('createdBy', 'name email')
      .lean();

    return NextResponse.json({
      success: true,
      message: 'Transaction created successfully',
      transaction: populatedTransaction
    });

  } catch (err) {
    console.error('Create transaction error:', err);
    return NextResponse.json({ 
      success: false, 
      message: 'Server error',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    }, { status: 500 });
  }
}


