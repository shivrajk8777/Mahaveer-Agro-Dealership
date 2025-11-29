import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import { verifyJwt } from '@/lib/jwt';
import User from '@/models/User';
import Dealer from '@/models/Dealer';

export async function GET(request) {
  try {
    await connectToDatabase();

    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const decoded = await verifyJwt(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // If user is a dealer or distributor, get dealer information
    let dealerInfo = null;
    if (['dealer', 'distributor'].includes(user.role)) {
      dealerInfo = await Dealer.findOne({ userId: user._id }).select('_id status roleApplied');
    }

    const displayName = user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : (user.name || '');

    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        name: displayName,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        dealerId: dealerInfo?._id || null,
        dealerStatus: dealerInfo?.status || null,
        roleApplied: dealerInfo?.roleApplied || null
      }
    });

  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch user information' },
      { status: 500 }
    );
  }
}
