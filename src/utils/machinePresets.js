// Machine presets map containing automatic default specifications for machine models
export const DEFAULT_MACHINE_PRESETS = {
    "CHAMPION MODEL": {
        inputType: "Both",
        cropName: "Wheat / Paddy / Maize",
        outputSize: "Standard",
        driveType: "Tractor",
        powerHP: 35,
        wheelSize: "12mm",
        bladeSize: "High-Carbon Chaff Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "6.00-16",
        conveyorLength: "12 feet",
        boomHeight: "10 feet",
        bucketSize: "Medium",
        customization: "Heavy Duty Body with High Output Capacity",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Blades", quantity: 2 }
        ]
    },
    "CHAMPION MODEL PRO": {
        inputType: "Both",
        cropName: "Multi-Crop",
        outputSize: "Fine",
        driveType: "Tractor",
        powerHP: 45,
        wheelSize: "16mm",
        bladeSize: "High-Carbon Chaff Blade",
        bladeUnits: 6,
        joint: "3 Joints",
        tyre: "7.50-16",
        conveyorLength: "15 feet",
        boomHeight: "12 feet",
        bucketSize: "Large",
        customization: "Pro series with extra safety guards and high capacity blower",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Blades", quantity: 4 },
            { name: "Mouthpiece", quantity: 1 }
        ]
    },
    "SONA MODEL": {
        inputType: "Dry",
        cropName: "Wheat / Straw",
        outputSize: "Medium",
        driveType: "Motor",
        powerHP: 15,
        wheelSize: "10mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "6.00-16",
        conveyorLength: "10 feet",
        boomHeight: "8 feet",
        bucketSize: "Medium",
        customization: "Standard Sona Model for dry crops",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "SONA MODEL (WITH ELEVATOR)": {
        inputType: "Both",
        cropName: "Wheat / Paddy",
        outputSize: "Medium",
        driveType: "Tractor",
        powerHP: 25,
        wheelSize: "12mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "7.50-16",
        conveyorLength: "15 feet",
        boomHeight: "12 feet",
        bucketSize: "Large",
        customization: "Equipped with automatic elevator loading system",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Pipe 8 inch", quantity: 1 }
        ]
    },
    "SONA CUM CHAFF CUTTER MODEL": {
        inputType: "Both",
        cropName: "Fodder / Paddy / Wheat",
        outputSize: "Adjustable",
        driveType: "Tractor",
        powerHP: 20,
        wheelSize: "10mm",
        bladeSize: "Multi-Crop Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "6.00-16",
        conveyorLength: "10 feet",
        boomHeight: "8 feet",
        bucketSize: "Medium",
        customization: "Dual purpose thresher cum chaff cutter",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Blades", quantity: 2 }
        ]
    },
    "MINI SONA CUM CHAFF CUTTER MODEL": {
        inputType: "Dry",
        cropName: "Green / Dry Fodder",
        outputSize: "Fine",
        driveType: "Motor",
        powerHP: 7.5,
        wheelSize: "8mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 2,
        joint: "2 Joints",
        tyre: "6.00-16",
        conveyorLength: "10 feet",
        boomHeight: "8 feet",
        bucketSize: "Small",
        customization: "Compact size ideal for small scale farms",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "LITTLE TIGER MODEL": {
        inputType: "Dry",
        cropName: "Wheat / Fodder",
        outputSize: "Standard",
        driveType: "Motor",
        powerHP: 5,
        wheelSize: "8mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 2,
        joint: "2 Joints",
        bucketSize: "Small",
        customization: "Portable mini model with low energy consumption",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "HYDRAULIC CHAFF CUTTER MODEL": {
        inputType: "Moist",
        cropName: "Green Fodder / Sugarcane tops",
        outputSize: "Fine",
        driveType: "Tractor",
        powerHP: 30,
        wheelSize: "12mm",
        bladeSize: "High-Carbon Chaff Blade",
        bladeUnits: 4,
        joint: "3 Joints",
        tyre: "7.50-16",
        conveyorLength: "12 feet",
        boomHeight: "10 feet",
        bucketSize: "Large",
        customization: "Hydraulic feed system for effortless operation",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Grinding motor", quantity: 1 }
        ]
    },
    "BIG STRAW BLOWER TRACTOR (CATTLE FEEDER)": {
        inputType: "Dry",
        cropName: "Straw / Cattle Feed",
        outputSize: "Coarse",
        driveType: "Tractor",
        powerHP: 50,
        wheelSize: "16mm",
        bladeSize: "High-Carbon Chaff Blade",
        bladeUnits: 6,
        joint: "4 Joints",
        tyre: "9.00-16",
        conveyorLength: "18 feet",
        boomHeight: "14 feet",
        bucketSize: "Large",
        customization: "High power straw blower with extended reach chute",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Pipe 8 inch", quantity: 2 }
        ]
    },
    "MULTI THRESHER CUM": {
        inputType: "Both",
        cropName: "Multi-Crop (Wheat, Gram, Mustard, Soybean)",
        outputSize: "Cleaned Grain",
        driveType: "Tractor",
        powerHP: 35,
        wheelSize: "12mm",
        bladeSize: "Multi-Crop Blade",
        bladeUnits: 4,
        joint: "3 Joints",
        tyre: "7.50-16",
        conveyorLength: "12 feet",
        boomHeight: "10 feet",
        bucketSize: "Medium",
        customization: "Multi-crop threshing with adjustable sieve screen",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Nut Bolt", quantity: 1 }
        ]
    },
    "MULTI THRESHER PADDY CUTTER": {
        inputType: "Both",
        cropName: "Paddy / Rice",
        outputSize: "Clean Paddy",
        driveType: "Tractor",
        powerHP: 40,
        wheelSize: "12mm",
        bladeSize: "Multi-Crop Blade",
        bladeUnits: 4,
        joint: "3 Joints",
        tyre: "7.50-16",
        conveyorLength: "15 feet",
        boomHeight: "10 feet",
        bucketSize: "Medium",
        customization: "Specially designed rotor for efficient paddy threshing",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "SUNFLOWER THRESHER": {
        inputType: "Dry",
        cropName: "Sunflower Seeds",
        outputSize: "Standard",
        driveType: "Tractor",
        powerHP: 30,
        wheelSize: "10mm",
        bladeSize: "Multi-Crop Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "6.00-16",
        conveyorLength: "10 feet",
        boomHeight: "8 feet",
        bucketSize: "Medium",
        customization: "Gentle seed extraction drum mechanism",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "GROUNDNut THRESHER": {
        inputType: "Dry",
        cropName: "Groundnut",
        outputSize: "Clean Pods",
        driveType: "Tractor",
        powerHP: 35,
        wheelSize: "12mm",
        bladeSize: "Multi-Crop Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "7.50-16",
        conveyorLength: "12 feet",
        boomHeight: "10 feet",
        bucketSize: "Medium",
        customization: "High efficiency pod separator",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "MAIZE HULLER": {
        inputType: "Dry",
        cropName: "Maize / Corn",
        outputSize: "Shelled Corn",
        driveType: "Motor",
        powerHP: 10,
        wheelSize: "10mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 2,
        joint: "2 Joints",
        bucketSize: "Small",
        customization: "Automatic cob and seed separator",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "WHEAT DE STONER GRADER VAC - BIG SIZE + MOTOR": {
        inputType: "Dry",
        cropName: "Wheat",
        outputSize: "Graded & Destoned Wheat",
        driveType: "Motor",
        powerHP: 15,
        wheelSize: "12mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        bucketSize: "Large",
        customization: "Heavy duty vacuum suction for stone and dust removal",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Grinding motor", quantity: 1 }
        ]
    },
    "WHEAT DE STONER GRADER VAC - BIG SIZE + TRACTOR": {
        inputType: "Dry",
        cropName: "Wheat",
        outputSize: "Graded & Destoned Wheat",
        driveType: "Tractor",
        powerHP: 35,
        wheelSize: "12mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 4,
        joint: "3 Joints",
        tyre: "7.50-16",
        conveyorLength: "12 feet",
        boomHeight: "10 feet",
        bucketSize: "Large",
        customization: "Tractor PTO driven heavy duty destoner vacuum",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "WHEAT DE STONER GRADER VAC - MEDIUM SIZE + MOTOR": {
        inputType: "Dry",
        cropName: "Wheat",
        outputSize: "Graded Wheat",
        driveType: "Motor",
        powerHP: 10,
        wheelSize: "10mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 2,
        joint: "2 Joints",
        bucketSize: "Medium",
        customization: "Medium capacity double blower destoner",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    },
    "CHAFF CUTTER": {
        inputType: "Both",
        cropName: "Fodder / Straw",
        outputSize: "Cut Chaff",
        driveType: "Motor",
        powerHP: 5,
        wheelSize: "8mm",
        bladeSize: "Standard Chaff Blade",
        bladeUnits: 2,
        joint: "2 Joints",
        bucketSize: "Small",
        customization: "Standard electric chaff cutter",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 }
        ]
    }
};

/**
 * Get pre-filled machine details for a given machine name.
 * Returns null if no preset exists.
 */
export function getMachinePresetDetails(machineName) {
    if (!machineName) return null;

    // Direct match
    let preset = DEFAULT_MACHINE_PRESETS[machineName];

    // Case-insensitive fallback match if direct match is not found
    if (!preset) {
        const normalized = machineName.trim().toUpperCase();
        const foundKey = Object.keys(DEFAULT_MACHINE_PRESETS).find(
            key => key.toUpperCase() === normalized
        );
        if (foundKey) {
            preset = DEFAULT_MACHINE_PRESETS[foundKey];
        }
    }

    if (!preset) return null;

    return {
        inputType: preset.inputType || "",
        cropName: preset.cropName || "",
        outputSize: preset.outputSize || "",
        driveType: preset.driveType || "",
        powerHP: preset.powerHP !== undefined ? String(preset.powerHP) : "",
        wheelSize: preset.wheelSize || "",
        bladeSize: preset.bladeSize || "",
        bladeUnits: preset.bladeUnits !== undefined ? String(preset.bladeUnits) : "",
        joint: preset.joint || "",
        tyre: preset.tyre || "",
        conveyorLength: preset.conveyorLength || "",
        boomHeight: preset.boomHeight || "",
        bucketSize: preset.bucketSize || "",
        customization: preset.customization || "",
        image: preset.image || "",
        accessories: preset.accessories ? preset.accessories.map(acc => ({ name: acc.name, quantity: acc.quantity })) : [],
    };
}
