import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

// GET /api/dealers/me - Get current dealer's information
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

    const dealer = await Dealer.findOne({ userId: payload.id }).lean();
    if (!dealer) {
      return NextResponse.json({ success: false, message: 'Dealer not found' }, { status: 404 });
    }

    const formattedDealer = {
      id: String(dealer._id),
      name: dealer.name,
      company: dealer.company,
      city: dealer.city,
      state: dealer.state,
      country: dealer.country,
      phone: dealer.phone,
      email: dealer.email,
      status: dealer.status
    };

    return NextResponse.json({ success: true, dealer: formattedDealer });

  } catch (err) {
    console.error('Fetch dealer info error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
