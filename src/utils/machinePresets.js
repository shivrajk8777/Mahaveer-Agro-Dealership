// Machine presets map containing automatic default specifications for machine models
export const DEFAULT_MACHINE_PRESETS = {
    "CHAFF CUTTER": {
        inputType: "Both",
        cropName: "Fodder / Straw / Paddy",
        outputSize: "Cut Chaff",
        driveType: "Tractor",
        powerHP: 35,
        wheelSize: "12mm",
        bladeSize: "High-Carbon Chaff Blade",
        bladeUnits: 4,
        joint: "2 Joints",
        tyre: "6.00-16",
        conveyorLength: "12 feet",
        boomHeight: "10 feet",
        customization: "Heavy duty body with high output capacity",
        accessories: [
            { name: "Regular Tool kit", quantity: 1 },
            { name: "Blades", quantity: 2 }
        ]
    },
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
    "THRESHER": {
        noOfFans: "3 Fans",
        drumSize: "36 Inch",
        netType: "Heavy Duty Sieve Net",
        driveType: "Tractor",
        powerHP: 35,
        customization: "Multi-crop threshing drum system",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "STRAW BLOWER": {
        totalPipe: "2 Pipes (50 Ft)",
        tyre: "7.50-16",
        driveType: "Tractor",
        powerHP: 45,
        customization: "High power straw blower with extended chute",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "DISC HARROW": {
        noOfDisc: "16 Discs",
        discSize: "22 Inch",
        discType: "Plain & Notched",
        color: "Mahaveer Red / Green",
        driveType: "Tractor",
        powerHP: 45,
        customization: "Heavy frame mounted disc harrow",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "PLOUGH": {
        noOfDisc: "3 Discs",
        discType: "Curved Hydraulic",
        discThickness: "10mm",
        color: "Mahaveer Blue",
        driveType: "Tractor",
        powerHP: 50,
        customization: "Reversible hydraulic plough mechanism",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "SPRAY PUMP": {
        pipeLength: "100 Meter",
        tankCapacity: "500 Litres",
        noOfGun: "2 Guns",
        driveType: "Tractor PTO / Engine",
        powerHP: 10,
        customization: "Heavy duty brass nozzle spray pump system",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "POST HOLE DIGGER": {
        bitLength: "3 Feet",
        bitWidth: "9 Inch",
        driveType: "Tractor",
        powerHP: 35,
        customization: "High durability auger bit system",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "HYDRAULIC POST HOLE DIGGER": {
        noOfJack: "1 Hydraulic Jack",
        bitLength: "4 Feet",
        bitWidth: "12 Inch",
        driveType: "Tractor",
        powerHP: 45,
        customization: "Hydraulic vertical positioning jack",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "BACK LOADER": {
        jackType: "Double Hydraulic Cylinder",
        bucketSize: "Medium (0.5 Cu.m)",
        driveType: "Tractor",
        powerHP: 50,
        customization: "Rear tractor mounted back loader attachment",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "ROTAVATOR": {
        width: "6 Feet",
        noOfBlades: "42 Blades",
        sideDisc: "Yes (Single Side Disc)",
        driveType: "Tractor",
        powerHP: 40,
        customization: "Multi-speed gearbox rotavator with boron steel blades",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "SEED DRILL": {
        noOfHoles: "11 Holes",
        typeOfHoles: "Adjustable Fluted Roller",
        seedBoxType: "Double Box (Seed + Fertilizer)",
        driveType: "Tractor",
        powerHP: 35,
        customization: "Precision seed cum fertilizer drill",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "CULTIVATOR WITH SEED DRILL": {
        noOfTynes: "9 Tynes",
        frameSize: "75x75mm Box Frame",
        totalWidth: "7 Feet",
        seedBoxType: "Double Box",
        typeOfHoles: "Adjustable Seed Metering",
        driveType: "Tractor",
        powerHP: 45,
        customization: "Heavy spring loaded cultivator with automatic seed drill",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "CULTIVATOR": {
        noOfTynes: "9 Tynes",
        frameSize: "75x75mm Frame",
        totalWidth: "7 Feet",
        driveType: "Tractor",
        powerHP: 35,
        customization: "Rigid / Spring loaded cultivator tynes",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "LAND LEVELER": {
        width: "7 Feet",
        driveType: "Tractor",
        powerHP: 40,
        customization: "Heavy duty leveling blade with high carbon steel cutting edge",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "BAD MAKER": {
        type: "Double Ridge Bed Maker",
        seedBox: "Optional Fertilizer Box",
        driveType: "Tractor",
        powerHP: 35,
        customization: "Adjustable ridge height bed maker",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "BED MAKER": {
        type: "Double Ridge Bed Maker",
        seedBox: "Optional Fertilizer Box",
        driveType: "Tractor",
        powerHP: 35,
        customization: "Adjustable ridge height bed maker",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "TRACTOR REAPER": {
        mountedType: "Front Mounted 1.5 Meter",
        driveType: "Tractor PTO",
        powerHP: 35,
        customization: "Automatic crop harvesting and side conveyor belt",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "STONE CRUSHER": {
        feederSize: "12 x 8 Inch",
        outputSize: "10-20mm Aggregate",
        driveType: "Motor / Tractor",
        powerHP: 25,
        customization: "Manganese steel jaw crusher plates",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "WOOD SPLITTER": {
        model: "Hydraulic 20 Ton",
        woodSize: "24 Inch Length",
        craneSystem: "Hydraulic Lifting Crane",
        driveType: "Tractor PTO / Motor",
        powerHP: 15,
        customization: "Dual action hydraulic cylinder wood log splitter",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "SAW DUST MACHINE": {
        bladeType: "Multi Tooth Carbide Blade",
        motorPower: "15 HP Motor",
        outputSize: "Fine Sawdust Powder",
        driveType: "Motor",
        powerHP: 15,
        customization: "High speed wood chipper & sawdust pulverizer",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    },
    "HAMMER MILL": {
        model: "HM-40 Heavy Duty",
        outputSize: "Fine Feed Powder",
        motorPower: "10 HP Motor",
        driveType: "Motor",
        powerHP: 10,
        customization: "Hardened steel hammers with inter-changeable sieves",
        accessories: [{ name: "Regular Tool kit", quantity: 1 }]
    }
};

/**
 * Get pre-filled machine details for a given machine name.
 * Returns null if no preset exists.
 */
export function getMachinePresetDetails(machineName) {
    if (!machineName) return null;

    const normalized = machineName.trim().toUpperCase();

    // 1. Direct match
    let preset = DEFAULT_MACHINE_PRESETS[normalized];

    // 2. Case-insensitive / partial match if direct match is not found
    if (!preset) {
        const foundKey = Object.keys(DEFAULT_MACHINE_PRESETS).find(
            key => normalized.includes(key.toUpperCase()) || key.toUpperCase().includes(normalized)
        );
        if (foundKey) {
            preset = DEFAULT_MACHINE_PRESETS[foundKey];
        }
    }

    if (!preset) return null;

    return {
        ...preset,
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
