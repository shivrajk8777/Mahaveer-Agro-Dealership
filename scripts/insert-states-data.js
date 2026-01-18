// Utility script to insert Indian states and cities data
// Run this script with: node scripts/insert-states-data.js

const fs = require('fs');
const path = require('path');

// Read the exported states data
const statesDataPath = path.join(__dirname, '../c:/Users/chura/OneDrive/डेस्कटॉप/exported data/mahaveeragro-live.states.json');

async function insertStatesData() {
    try {
        // Read the JSON file
        const rawData = fs.readFileSync(statesDataPath, 'utf8');
        const statesData = JSON.parse(rawData);

        // Clean the data for insertion
        const cleanedStates = statesData.map(state => ({
            name: state.name,
            cities: state.cities.map(city => ({
                name: city.name,
                isActive: city.isActive
            })),
            isActive: state.isActive
        }));

        console.log(`Preparing to insert ${cleanedStates.length} states...`);

        // Make the API call
        const response = await fetch('http://localhost:3000/api/states/bulk', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer YOUR_AUTH_TOKEN_HERE' // Replace with actual token
            },
            body: JSON.stringify({
                states: cleanedStates
            })
        });

        const result = await response.json();
        
        if (response.ok) {
            console.log('✅ Success! States inserted successfully.');
            console.log('Results:', JSON.stringify(result, null, 2));
        } else {
            console.error('❌ Failed to insert states:', result);
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// Alternative: Direct data for manual API call
const getStatesDataForAPI = () => {
    const rawData = fs.readFileSync(statesDataPath, 'utf8');
    const statesData = JSON.parse(rawData);
    
    return statesData.map(state => ({
        name: state.name,
        cities: state.cities.map(city => ({
            name: city.name,
            isActive: city.isActive
        })),
        isActive: state.isActive
    }));
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { insertStatesData, getStatesDataForAPI };
}

// Instructions
console.log(`
📋 Instructions to insert Indian states data:

1. Start your development server: npm run dev
2. Get your auth token from your application
3. Update the YOUR_AUTH_TOKEN_HERE in this script
4. Run: node scripts/insert-states-data.js

OR use the data directly with curl:

curl -X POST http://localhost:3000/api/states/bulk \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_AUTH_TOKEN_HERE" \\
  -d '${JSON.stringify(getStatesDataForAPI(), null, 2)}'
`);
