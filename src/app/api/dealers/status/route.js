import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import { verifyJwt } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const dealer = await Dealer.findOne({ userId: payload.id }).lean();
    if (!dealer) {
      return NextResponse.json({ success: true, status: null });
    }

    return NextResponse.json({ success: true, status: dealer.status });
  } catch (err) {
    console.error('Dealer status error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
