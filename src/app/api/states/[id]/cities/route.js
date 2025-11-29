import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import State from '@/models/State';
import { verifyJwt } from '@/lib/jwt';

// POST - Add city to state
export async function POST(request, { params }) {
    try {
        await connectToDatabase();

        const { id } = await params;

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

        const { name } = await request.json();

        if (!name || !name.trim()) {
            return NextResponse.json(
                { success: false, message: 'City name is required' },
                { status: 400 }
            );
        }

        const state = await State.findById(id);

        if (!state) {
            return NextResponse.json(
                { success: false, message: 'State not found' },
                { status: 404 }
            );
        }

        // Check if city already exists in this state
        const cityExists = state.cities.some(
            city => city.name.toLowerCase() === name.trim().toLowerCase()
        );

        if (cityExists) {
            return NextResponse.json(
                { success: false, message: 'City already exists in this state' },
                { status: 400 }
            );
        }

        // Add city
        state.cities.push({ name: name.trim() });
        state.updatedBy = decoded.id;

        await state.save();

        return NextResponse.json({
            success: true,
            message: 'City added successfully',
            state,
        }, { status: 201 });

    } catch (error) {
        console.error('POST /api/states/[id]/cities error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to add city' },
            { status: 500 }
        );
    }
}

// PUT - Update city name
export async function PUT(request, { params }) {
    try {
        await connectToDatabase();

        const { id } = await params;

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

        const { cityId, name } = await request.json();

        if (!cityId || !name || !name.trim()) {
            return NextResponse.json(
                { success: false, message: 'City ID and name are required' },
                { status: 400 }
            );
        }

        const state = await State.findById(id);

        if (!state) {
            return NextResponse.json(
                { success: false, message: 'State not found' },
                { status: 404 }
            );
        }

        const city = state.cities.id(cityId);

        if (!city) {
            return NextResponse.json(
                { success: false, message: 'City not found' },
                { status: 404 }
            );
        }

        // Check if another city with same name exists
        const duplicateCity = state.cities.some(
            c => c._id.toString() !== cityId &&
                c.name.toLowerCase() === name.trim().toLowerCase()
        );

        if (duplicateCity) {
            return NextResponse.json(
                { success: false, message: 'City with this name already exists in this state' },
                { status: 400 }
            );
        }

        city.name = name.trim();
        state.updatedBy = decoded.id;

        await state.save();

        return NextResponse.json({
            success: true,
            message: 'City updated successfully',
            state,
        });

    } catch (error) {
        console.error('PUT /api/states/[id]/cities error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to update city' },
            { status: 500 }
        );
    }
}

// DELETE - Remove city from state
export async function DELETE(request, { params }) {
    try {
        await connectToDatabase();

        const { id } = await params;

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

        const { searchParams } = new URL(request.url);
        const cityId = searchParams.get('cityId');

        if (!cityId) {
            return NextResponse.json(
                { success: false, message: 'City ID is required' },
                { status: 400 }
            );
        }

        const state = await State.findById(id);

        if (!state) {
            return NextResponse.json(
                { success: false, message: 'State not found' },
                { status: 404 }
            );
        }

        const city = state.cities.id(cityId);

        if (!city) {
            return NextResponse.json(
                { success: false, message: 'City not found' },
                { status: 404 }
            );
        }

        // Soft delete
        city.isActive = false;
        state.updatedBy = decoded.id;

        await state.save();

        return NextResponse.json({
            success: true,
            message: 'City deleted successfully',
        });

    } catch (error) {
        console.error('DELETE /api/states/[id]/cities error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to delete city' },
            { status: 500 }
        );
    }
}
