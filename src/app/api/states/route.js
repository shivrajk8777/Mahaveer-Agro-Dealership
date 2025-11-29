import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import State from '@/models/State';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch all states with cities
export async function GET(request) {
    try {
        await connectToDatabase();

        const { searchParams } = new URL(request.url);
        const includeInactive = searchParams.get('includeInactive') === 'true';

        const query = includeInactive ? {} : { isActive: true };

        const states = await State.find(query)
            .select('name cities isActive createdAt updatedAt')
            .sort({ name: 1 })
            .lean();

        // Filter active cities only unless includeInactive is true
        const statesWithFilteredCities = states.map(state => ({
            ...state,
            cities: includeInactive
                ? state.cities
                : state.cities.filter(city => city.isActive)
        }));

        return NextResponse.json({
            success: true,
            states: statesWithFilteredCities,
            total: statesWithFilteredCities.length
        });

    } catch (error) {
        console.error('GET /api/states error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to fetch states' },
            { status: 500 }
        );
    }
}

// POST - Create new state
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

        const { name, cities } = await request.json();

        // Validation
        if (!name || !name.trim()) {
            return NextResponse.json(
                { success: false, message: 'State name is required' },
                { status: 400 }
            );
        }

        // Check if state already exists
        const existingState = await State.findOne({
            name: { $regex: new RegExp('^' + name.trim() + '$', 'i') }
        });

        if (existingState) {
            return NextResponse.json(
                { success: false, message: 'State with this name already exists' },
                { status: 400 }
            );
        }

        // Create state
        const state = new State({
            name: name.trim(),
            cities: cities || [],
            createdBy: decoded.id,
        });

        await state.save();

        return NextResponse.json({
            success: true,
            message: 'State created successfully',
            state: state,
        }, { status: 201 });

    } catch (error) {
        console.error('POST /api/states error:', error);
        return NextResponse.json(
            { success: false, message: error.message || 'Failed to create state' },
            { status: 500 }
        );
    }
}
