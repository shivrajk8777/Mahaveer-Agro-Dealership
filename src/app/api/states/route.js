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

const fs = require('fs');
const path = require('path');

// POST - Create new state or Bulk Import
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

        // CHECK FOR BULK IMPORT ACTION
        if (body.action === 'import_json') {
            try {
                const filePath = path.join(process.cwd(), 'public', 'allcities.json');
                const fileData = fs.readFileSync(filePath, 'utf8');
                const jsonData = JSON.parse(fileData);

                const stats = {
                    statesAdded: 0,
                    statesUpdated: 0,
                    citiesAdded: 0
                };

                const processState = async (stateName, citiesList) => {
                    let state = await State.findOne({
                        name: { $regex: new RegExp('^' + stateName.trim() + '$', 'i') }
                    });

                    let isNew = false;
                    if (!state) {
                        state = new State({
                            name: stateName.trim(),
                            cities: [],
                            createdBy: decoded.id,
                            isActive: true
                        });
                        isNew = true;
                        stats.statesAdded++;
                    } else {
                        stats.statesUpdated++;
                    }

                    const existingCityNames = new Set(state.cities.map(c => c.name.toLowerCase()));

                    let newCitiesCount = 0;
                    if (Array.isArray(citiesList)) {
                        citiesList.forEach(cityStr => {
                            if (!existingCityNames.has(cityStr.trim().toLowerCase())) {
                                state.cities.push({
                                    name: cityStr.trim(),
                                    isActive: true
                                });
                                existingCityNames.add(cityStr.trim().toLowerCase());
                                newCitiesCount++;
                            }
                        });
                    }
                    stats.citiesAdded += newCitiesCount;

                    await state.save();
                };

                // 1. Process top-level States
                for (const [key, value] of Object.entries(jsonData)) {
                    if (key === "Union Territories") {
                        // Process UTs
                        for (const [utName, utCities] of Object.entries(value)) {
                            await processState(utName, utCities);
                        }
                    } else {
                        await processState(key, value);
                    }
                }

                return NextResponse.json({
                    success: true,
                    message: 'Bulk import completed',
                    stats
                });

            } catch (err) {
                console.error("Import error:", err);
                return NextResponse.json(
                    { success: false, message: 'Import failed: ' + err.message },
                    { status: 500 }
                );
            }
        }

        // --- ORIGINAL SINGLE CREATION LOGIC BELOW ---
        const { name, cities } = body;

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
