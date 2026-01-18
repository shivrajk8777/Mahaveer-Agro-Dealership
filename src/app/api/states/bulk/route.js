import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import State from '@/models/State';
import { verifyJwt } from '@/lib/jwt';

// POST - Bulk insert states with cities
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

        const { states } = await request.json();

        // Validation
        if (!states || !Array.isArray(states)) {
            return NextResponse.json(
                { success: false, message: 'States array is required' },
                { status: 400 }
            );
        }

        if (states.length === 0) {
            return NextResponse.json(
                { success: false, message: 'States array cannot be empty' },
                { status: 400 }
            );
        }

        const results = {
            success: [],
            failed: [],
            duplicates: []
        };

        // Process each state
        for (const stateData of states) {
            try {
                const { name, cities } = stateData;

                // Validate state name
                if (!name || !name.trim()) {
                    results.failed.push({
                        state: name || 'Unknown',
                        reason: 'State name is required'
                    });
                    continue;
                }

                // Check if state already exists
                const existingState = await State.findOne({
                    name: { $regex: new RegExp('^' + name.trim() + '$', 'i') }
                });

                if (existingState) {
                    results.duplicates.push({
                        state: name.trim(),
                        reason: 'State already exists'
                    });
                    continue;
                }

                // Process cities array
                const processedCities = [];
                if (cities && Array.isArray(cities)) {
                    for (const city of cities) {
                        if (city && city.name && city.name.trim()) {
                            processedCities.push({
                                name: city.name.trim(),
                                isActive: city.isActive !== undefined ? city.isActive : true
                            });
                        }
                    }
                }

                // Create state
                const state = new State({
                    name: name.trim(),
                    cities: processedCities,
                    isActive: stateData.isActive !== undefined ? stateData.isActive : true,
                    createdBy: decoded.id,
                });

                await state.save();
                results.success.push({
                    state: name.trim(),
                    citiesCount: processedCities.length
                });

            } catch (error) {
                results.failed.push({
                    state: stateData.name || 'Unknown',
                    reason: error.message
                });
            }
        }

        return NextResponse.json({
            success: true,
            message: `Bulk insert completed. Success: ${results.success.length}, Failed: ${results.failed.length}, Duplicates: ${results.duplicates.length}`,
            results
        });

    } catch (error) {
        console.error('POST /api/states/bulk error:', error);
        return NextResponse.json(
            { success: false, message: error.message || 'Failed to bulk insert states' },
            { status: 500 }
        );
    }
}
