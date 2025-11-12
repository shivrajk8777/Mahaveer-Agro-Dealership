import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import SpareStock from '@/models/SpareStock';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all spare stocks
export async function GET(request) {
  try {
    await connectToDatabase();
    
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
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

    // Fetch all stocks with population
    const stocks = await SpareStock.find({ isActive: true })
      .populate({
        path: 'spare',
        select: 'name category image'
      })
      .populate({
        path: 'createdBy',
        select: 'name email'
      })
      .populate({
        path: 'updatedBy',
        select: 'name email'
      })
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      stocks: stocks,
    });

  } catch (error) {
    console.error('GET /api/spare-stocks error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch stocks' },
      { status: 500 }
    );
  }
}

// POST - Create new spare stock (creates individual entries)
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
    const { spare, hasSerialNumber, quantity, serialNumbers, origin, date } = body;

    // Validation
    if (!spare || !origin || !date) {
      return NextResponse.json(
        { success: false, message: 'Spare, origin, and date are required' },
        { status: 400 }
      );
    }

    if (!hasSerialNumber && (!quantity || quantity <= 0)) {
      return NextResponse.json(
        { success: false, message: 'Valid quantity is required for items without serial numbers' },
        { status: 400 }
      );
    }

    if (hasSerialNumber && (!serialNumbers || serialNumbers.length === 0)) {
      return NextResponse.json(
        { success: false, message: 'At least one serial number is required for items with serial numbers' },
        { status: 400 }
      );
    }

    const createdStocks = [];

    // Create individual entries
    if (hasSerialNumber) {
      // One entry per serial number
      for (const serialNumber of serialNumbers) {
        const stockData = {
          spare,
          serialNumber: serialNumber.trim().toUpperCase(),
          quantity: 1,
          origin,
          date,
          createdBy: decoded.id,
        };

        const stock = new SpareStock(stockData);
        await stock.save();
        createdStocks.push(stock);
      }
    } else {
      // One entry per unit (quantity times)
      for (let i = 0; i < quantity; i++) {
        const stockData = {
          spare,
          quantity: 1,
          origin,
          date,
          createdBy: decoded.id,
        };

        const stock = new SpareStock(stockData);
        await stock.save();
        createdStocks.push(stock);
      }
    }

    // Populate the first stock for response
    if (createdStocks.length > 0) {
      await createdStocks[0].populate('spare', 'name category image');
      await createdStocks[0].populate('createdBy', 'name email');
    }

    return NextResponse.json({
      success: true,
      message: createdStocks.length + ' stock entries added successfully',
      totalEntries: createdStocks.length,
      stock: createdStocks[0],
    }, { status: 201 });

  } catch (error) {
    console.error('POST /api/spare-stocks error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to add stock' },
      { status: 500 }
    );
  }
}
