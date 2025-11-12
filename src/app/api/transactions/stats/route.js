import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Transaction from '@/models/Transaction';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/transactions/stats - Get transaction statistics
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
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Build query
    let query = { isActive: true };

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

    // Overall statistics
    const overallStats = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Category-wise breakdown
    const categoryStats = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: { type: '$type', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    // Payment method breakdown
    const paymentMethodStats = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$paymentMethod',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    // Monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const monthlyTrend = await Transaction.aggregate([
      { 
        $match: { 
          isActive: true, 
          transactionDate: { $gte: sixMonthsAgo } 
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$transactionDate' },
            month: { $month: '$transactionDate' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Process overall stats
    const summary = {
      totalIncome: 0,
      totalExpense: 0,
      balance: 0,
      incomeCount: 0,
      expenseCount: 0
    };

    overallStats.forEach(stat => {
      if (stat._id === 'income') {
        summary.totalIncome = stat.total;
        summary.incomeCount = stat.count;
      } else if (stat._id === 'expense') {
        summary.totalExpense = stat.total;
        summary.expenseCount = stat.count;
      }
    });

    summary.balance = summary.totalIncome - summary.totalExpense;

    // Process category stats
    const categoryBreakdown = {
      income: [],
      expense: []
    };

    categoryStats.forEach(stat => {
      const item = {
        category: stat._id.category,
        total: stat.total,
        count: stat.count
      };
      if (stat._id.type === 'income') {
        categoryBreakdown.income.push(item);
      } else {
        categoryBreakdown.expense.push(item);
      }
    });

    // Process payment method stats
    const paymentMethodBreakdown = paymentMethodStats.map(stat => ({
      method: stat._id,
      total: stat.total,
      count: stat.count
    }));

    // Process monthly trend
    const monthlyData = {};
    monthlyTrend.forEach(item => {
      const key = `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`;
      if (!monthlyData[key]) {
        monthlyData[key] = { income: 0, expense: 0 };
      }
      if (item._id.type === 'income') {
        monthlyData[key].income = item.total;
      } else {
        monthlyData[key].expense = item.total;
      }
    });

    const monthlyTrendFormatted = Object.keys(monthlyData)
      .sort()
      .map(key => ({
        month: key,
        income: monthlyData[key].income,
        expense: monthlyData[key].expense,
        net: monthlyData[key].income - monthlyData[key].expense
      }));

    return NextResponse.json({
      success: true,
      stats: {
        summary,
        categoryBreakdown,
        paymentMethodBreakdown,
        monthlyTrend: monthlyTrendFormatted
      }
    });

  } catch (err) {
    console.error('Fetch transaction stats error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}


