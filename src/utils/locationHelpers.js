// Helper functions to fetch states and cities from API
// Use these instead of the static indiaStatesCities.js file

export async function fetchStates() {
    try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

        const response = await fetch('/api/states', {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });

        const data = await response.json();

        if (data.success) {
            return data.states.map(state => state.name).sort();
        }

        return [];
    } catch (error) {
        console.error('Error fetching states:', error);
        return [];
    }
}

export async function fetchCitiesByState(stateName) {
    try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

        const response = await fetch('/api/states', {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });

        const data = await response.json();

        if (data.success) {
            const state = data.states.find(s => s.name === stateName);
            return state ? state.cities.map(city => city.name).sort() : [];
        }

        return [];
    } catch (error) {
        console.error('Error fetching cities:', error);
        return [];
    }
}

export async function fetchStatesAndCities() {
    try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

        const response = await fetch('/api/states', {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });

        const data = await response.json();

        if (data.success) {
            const statesAndCities = {};
            data.states.forEach(state => {
                statesAndCities[state.name] = state.cities.map(city => city.name).sort();
            });
            return statesAndCities;
        }

        return {};
    } catch (error) {
        console.error('Error fetching states and cities:', error);
        return {};
    }
}
