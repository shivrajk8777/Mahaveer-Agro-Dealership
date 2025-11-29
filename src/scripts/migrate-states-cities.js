// Migration script to populate states and cities from static file to database
// Run this once: node src/scripts/migrate-states-cities.js

import mongoose from 'mongoose';
import { statesAndCities } from '../data/indiaStatesCities.js';

const MONGODB_URI = "";

const StateSchema = new mongoose.Schema({
    name: String,
    cities: [{
        name: String,
        isActive: { type: Boolean, default: true }
    }],
    isActive: { type: Boolean, default: true },
    createdBy: mongoose.Schema.Types.ObjectId,
    updatedBy: mongoose.Schema.Types.ObjectId,
}, { timestamps: true });

const State = mongoose.models.State || mongoose.model('State', StateSchema);

async function migrateStates() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('Connected successfully!');

        console.log('Starting migration...');

        let created = 0;
        let skipped = 0;

        for (const [stateName, cities] of Object.entries(statesAndCities)) {
            // Check if state already exists
            const existingState = await State.findOne({ name: stateName });

            if (existingState) {
                console.log(`Skipping ${stateName} - already exists`);
                skipped++;
                continue;
            }

            // Create state with cities
            const cityDocuments = cities.map(cityName => ({
                name: cityName,
                isActive: true
            }));

            await State.create({
                name: stateName,
                cities: cityDocuments,
                isActive: true
            });

            console.log(`Created ${stateName} with ${cities.length} cities`);
            created++;
        }

        console.log('\n=== Migration Complete ===');
        console.log(`Created: ${created} states`);
        console.log(`Skipped: ${skipped} states (already exist)`);
        console.log(`Total: ${created + skipped} states`);

    } catch (error) {
        console.error('Migration error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    }
}

migrateStates();
