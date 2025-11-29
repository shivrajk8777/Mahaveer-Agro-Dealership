import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import State from '@/models/State';
import { verifyJwt } from '@/lib/jwt';

// GET - Fetch single state
export async function GET(request, { params }) {
    try {
        await connectToDatabase();

        const { id } = await params;

        const state = await State.findById(id).lean();

        if (!state) {
            return NextResponse.json(
                { success: false, message: 'State not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            state,
        });

    } catch (error) {
        console.error('GET /api/states/[id] error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to fetch state' },
            { status: 500 }
        );
    }
}

// PUT - Update state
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

        const { name } = await request.json();

        if (!name || !name.trim()) {
            return NextResponse.json(
                { success: false, message: 'State name is required' },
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

        // Check if another state with same name exists
        const existingState = await State.findOne({
            name: { $regex: new RegExp('^' + name.trim() + '$', 'i') },
            _id: { $ne: id }
        });

        if (existingState) {
            return NextResponse.json(
                { success: false, message: 'State with this name already exists' },
                { status: 400 }
            );
        }

        state.name = name.trim();
        state.updatedBy = decoded.id;

        await state.save();

        return NextResponse.json({
            success: true,
            message: 'State updated successfully',
            state,
        });

    } catch (error) {
        console.error('PUT /api/states/[id] error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to update state' },
            { status: 500 }
        );
    }
}

// DELETE - Soft delete state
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

        const state = await State.findById(id);

        if (!state) {
            return NextResponse.json(
                { success: false, message: 'State not found' },
                { status: 404 }
            );
        }

        // Soft delete
        state.isActive = false;
        state.updatedBy = decoded.id;

        await state.save();

        return NextResponse.json({
            success: true,
            message: 'State deleted successfully',
        });

    } catch (error) {
        console.error('DELETE /api/states/[id] error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to delete state' },
            { status: 500 }
        );
    }
}
