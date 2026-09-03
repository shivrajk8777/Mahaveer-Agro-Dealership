/**
 * Product-specific field specifications according to product requirements.
 * Common fields for ALL products:
 *   TYPING: Basic Details, Power HP, Customization
 *   DROP DOWN: Drive Type, Quantity, Accessories
 */

export const DEFAULT_CATEGORY_OPTIONS = {
    inputTypes: ["Dry", "Moist", "Both"],
    cuttingWheelThickness: ["8mm", "10mm", "12mm", "16mm", "20mm"],
    blades: ["Standard Chaff Blade", "High-Carbon Chaff Blade", "Multi-Crop Blade", "4 Blade", "6 Blade", "8 Blade"],
    bladeUnits: ["2 Units", "4 Units", "6 Units", "8 Units"],
    joints: ["2 Joints", "3 Joints", "4 Joints"],
    tyres: ["6.00-16", "7.50-16", "9.00-16", "10.00-20"],
    conveyorLengths: ["10 feet", "12 feet", "15 feet", "18 feet", "20 feet"],
    boomHeights: ["8 feet", "10 feet", "12 feet", "14 feet"],
    noOfFans: ["2 Fans", "3 Fans", "4 Fans"],
    drumSizes: ["30 Inch", "36 Inch", "42 Inch", "48 Inch"],
    noOfDiscs: ["2 Discs", "3 Discs", "4 Discs", "12 Discs", "14 Discs", "16 Discs", "18 Discs", "20 Discs"],
    discSizes: ["18 Inch", "20 Inch", "22 Inch", "24 Inch", "26 Inch"],
    discTypes: ["Plain", "Notched", "Curved"],
    colors: ["Red", "Green", "Blue", "Yellow", "Orange", "Black"],
    discThicknesses: ["6mm", "8mm", "10mm", "12mm"],
    pipeLengths: ["50 Meter", "100 Meter", "150 Meter", "200 Meter"],
    tankCapacities: ["300 Litres", "500 Litres", "1000 Litres"],
    noOfGuns: ["1 Gun", "2 Guns", "3 Guns"],
    bitLengths: ["2.5 Feet", "3 Feet", "3.5 Feet", "4 Feet"],
    bitWidths: ["6 Inch", "9 Inch", "12 Inch", "15 Inch", "18 Inch"],
    noOfJacks: ["1 Jack", "2 Jacks", "3 Jacks"],
    jackTypes: ["Single Jack", "Double Jack", "Hydraulic Jack"],
    bucketSizes: ["Small", "Medium", "Large", "0.5 Cu.m", "1 Cu.m"],
    widths: ["4 Feet", "5 Feet", "6 Feet", "7 Feet", "8 Feet", "9 Feet", "10 Feet"],
    noOfBlades: ["30 Blades", "36 Blades", "42 Blades", "48 Blades", "54 Blades"],
    sideDiscs: ["Single", "Double", "Yes", "No"],
    noOfHoles: ["7 Holes", "9 Holes", "11 Holes", "13 Holes", "15 Holes"],
    typeOfHoles: ["Round", "Oval", "Square", "Standard"],
    seedBoxTypes: ["Single Box", "Double Box", "Heavy Duty Box"],
    noOfTynes: ["7 Tynes", "9 Tynes", "11 Tynes", "13 Tynes", "15 Tynes"],
    frameSizes: ["3x3 Inch", "4x4 Inch", "5x5 Inch", "Standard Frame"],
    seedBoxes: ["Single Box", "Double Box", "Standard Seed Box"],
    badMakerTypes: ["Single Bed", "Double Bed", "Ridge Maker", "Standard"],
    mountedTypes: ["Front Mounted", "Rear Mounted", "Tractor Mounted"],
    models: ["Standard Model", "Pro Model", "Heavy Duty Model"],
    craneSystems: ["Hydraulic", "Manual", "Electric"],
    bladeTypes: ["High Carbon Steel", "Tungsten Carbide", "Standard Blade"],
    driveTypes: ["Tractor", "Motor", "Engine"],
    accessories: ["Regular Tool kit", "Blades", "Mouthpiece", "Grinding motor", "Nut Bolt", "Bit", "Pipe 8 inch"],
};

export const PRODUCT_FIELDS_MAP = {
    "CHAFF CUTTER": [
        { key: "cropName", label: "Crop Name", type: "text", placeholder: "Enter crop name" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
        { key: "inputType", label: "Input Type", type: "select", categoryKey: "inputTypes" },
        { key: "wheelSize", label: "Wheel Size", type: "select", categoryKey: "cuttingWheelThickness" },
        { key: "bladeSize", label: "Blade Size", type: "select", categoryKey: "blades" },
        { key: "bladeUnits", label: "Blade Units", type: "select", categoryKey: "bladeUnits" },
        { key: "joint", label: "No. of Joints", type: "select", categoryKey: "joints" },
        { key: "tyre", label: "Tyre", type: "select", categoryKey: "tyres" },
        { key: "conveyorLength", label: "Conveyor Length", type: "select", categoryKey: "conveyorLengths" },
        { key: "boomHeight", label: "Boom Height", type: "select", categoryKey: "boomHeights" },
    ],
    "THRESHER": [
        { key: "netType", label: "Net Type", type: "text", placeholder: "Enter net type" },
        { key: "noOfFans", label: "No. of Fans", type: "select", categoryKey: "noOfFans" },
        { key: "drumSize", label: "Drum Size", type: "select", categoryKey: "drumSizes" },
    ],
    "STRAW BLOWER": [
        { key: "totalPipe", label: "Total Pipe", type: "text", placeholder: "E.g., 2 Pipes, 50 Ft" },
        { key: "tyre", label: "Tyre", type: "select", categoryKey: "tyres" },
    ],
    "DISC HARROW": [
        { key: "noOfDisc", label: "No of Disc", type: "select", categoryKey: "noOfDiscs" },
        { key: "discSize", label: "Disc Size", type: "select", categoryKey: "discSizes" },
        { key: "discType", label: "Disc Type", type: "select", categoryKey: "discTypes" },
        { key: "color", label: "Color", type: "select", categoryKey: "colors" },
    ],
    "PLOUGH": [
        { key: "noOfDisc", label: "No of Disc", type: "select", categoryKey: "noOfDiscs" },
        { key: "discType", label: "Disc Type", type: "select", categoryKey: "discTypes" },
        { key: "discThickness", label: "Disc Thickness", type: "select", categoryKey: "discThicknesses" },
        { key: "color", label: "Color", type: "select", categoryKey: "colors" },
    ],
    "SPRAY PUMP": [
        { key: "pipeLength", label: "Pipe Length", type: "select", categoryKey: "pipeLengths" },
        { key: "tankCapacity", label: "Tank Capacity", type: "select", categoryKey: "tankCapacities" },
        { key: "noOfGun", label: "No of Gun", type: "select", categoryKey: "noOfGuns" },
    ],
    "POST HOLE DIGGER": [
        { key: "bitLength", label: "Bit Length", type: "select", categoryKey: "bitLengths" },
        { key: "bitWidth", label: "Bit Width", type: "select", categoryKey: "bitWidths" },
    ],
    "HYDRAULIC POST HOLE DIGGER": [
        { key: "noOfJack", label: "No of Jack", type: "select", categoryKey: "noOfJacks" },
        { key: "bitLength", label: "Bit Length", type: "select", categoryKey: "bitLengths" },
        { key: "bitWidth", label: "Bit Width", type: "select", categoryKey: "bitWidths" },
    ],
    "BACK LOADER": [
        { key: "jackType", label: "Jack Type", type: "select", categoryKey: "jackTypes" },
        { key: "bucketSize", label: "Bucket Size", type: "select", categoryKey: "bucketSizes" },
    ],
    "ROTAVATOR": [
        { key: "width", label: "Width", type: "select", categoryKey: "widths" },
        { key: "noOfBlades", label: "No of Blades", type: "select", categoryKey: "noOfBlades" },
        { key: "sideDisc", label: "Side Disc", type: "select", categoryKey: "sideDiscs" },
    ],
    "SEED DRILL": [
        { key: "noOfHoles", label: "No of Holes", type: "select", categoryKey: "noOfHoles" },
        { key: "typeOfHoles", label: "Type of Holes", type: "select", categoryKey: "typeOfHoles" },
        { key: "seedBoxType", label: "Seed Box Type", type: "select", categoryKey: "seedBoxTypes" },
    ],
    "CULTIVATOR WITH SEED DRILL": [
        { key: "noOfTynes", label: "No of Tynes", type: "select", categoryKey: "noOfTynes" },
        { key: "frameSize", label: "Frame Size", type: "select", categoryKey: "frameSizes" },
        { key: "totalWidth", label: "Total Width", type: "select", categoryKey: "widths" },
        { key: "seedBoxType", label: "Seed Box Type", type: "select", categoryKey: "seedBoxTypes" },
        { key: "typeOfHoles", label: "Types of Holes", type: "select", categoryKey: "typeOfHoles" },
    ],
    "CULTIVATOR": [
        { key: "noOfTynes", label: "No of Tynes", type: "select", categoryKey: "noOfTynes" },
        { key: "frameSize", label: "Frame Size", type: "select", categoryKey: "frameSizes" },
        { key: "totalWidth", label: "Total Width", type: "select", categoryKey: "widths" },
    ],
    "LAND LEVELER": [
        { key: "width", label: "Width", type: "select", categoryKey: "widths" },
    ],
    "BAD MAKER": [
        { key: "type", label: "Type", type: "select", categoryKey: "badMakerTypes" },
        { key: "seedBox", label: "Seed Box", type: "select", categoryKey: "seedBoxes" },
    ],
    "BED MAKER": [
        { key: "type", label: "Type", type: "select", categoryKey: "badMakerTypes" },
        { key: "seedBox", label: "Seed Box", type: "select", categoryKey: "seedBoxes" },
    ],
    "TRACTOR REAPER": [
        { key: "mountedType", label: "Mounted Type", type: "select", categoryKey: "mountedTypes" },
    ],
    "STONE CRUSHER": [
        { key: "feederSize", label: "Feeder Size", type: "text", placeholder: "Enter feeder size" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
    ],
    "WOOD SPLITTER": [
        { key: "woodSize", label: "Wood Size", type: "text", placeholder: "Enter wood size" },
        { key: "model", label: "Model", type: "select", categoryKey: "models" },
        { key: "craneSystem", label: "Crane System", type: "select", categoryKey: "craneSystems" },
    ],
    "SAW DUST MACHINE": [
        { key: "motorPower", label: "Motor Power", type: "text", placeholder: "E.g., 10 HP, 15 HP" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
        { key: "bladeType", label: "Blade Type", type: "select", categoryKey: "bladeTypes" },
    ],
    "HAMMER MILL": [
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
        { key: "motorPower", label: "Motor Power", type: "text", placeholder: "E.g., 5 HP, 7.5 HP" },
        { key: "model", label: "Model", type: "select", categoryKey: "models" },
    ],
};

// Default fallback options if machine is unlisted or custom
export const FALLBACK_PRODUCT_FIELDS = [
    { key: "inputType", label: "Input Type", type: "select", categoryKey: "inputTypes" },
    { key: "cropName", label: "Crop Name", type: "text", placeholder: "Enter crop name" },
    { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
    { key: "wheelSize", label: "Wheel Size", type: "select", categoryKey: "cuttingWheelThickness" },
    { key: "bladeSize", label: "Blade Size", type: "select", categoryKey: "blades" },
    { key: "bladeUnits", label: "Blade Units", type: "select", categoryKey: "bladeUnits" },
    { key: "joint", label: "No. of Joints", type: "select", categoryKey: "joints" },
    { key: "tyre", label: "Tyre", type: "select", categoryKey: "tyres" },
    { key: "conveyorLength", label: "Conveyor Length", type: "select", categoryKey: "conveyorLengths" },
    { key: "boomHeight", label: "Boom Height", type: "select", categoryKey: "boomHeights" },
    { key: "bucketSize", label: "Bucket Size", type: "select", categoryKey: "bucketSizes" },
];

/**
 * Get product-specific field list based on machine name
 */
export function getProductFieldsConfig(machineName) {
    if (!machineName) return FALLBACK_PRODUCT_FIELDS;

    const normalized = machineName.trim().toUpperCase();

    // Direct match
    if (PRODUCT_FIELDS_MAP[normalized]) {
        return PRODUCT_FIELDS_MAP[normalized];
    }

    // Specific multi-word check ordering to prevent mis-matching "CULTIVATOR WITH SEED DRILL" vs "CULTIVATOR"
    const priorityKeys = [
        "HYDRAULIC POST HOLE DIGGER",
        "CULTIVATOR WITH SEED DRILL",
        "POST HOLE DIGGER",
        "SAW DUST MACHINE",
        "TRACTOR REAPER",
        "STRAW BLOWER",
        "STONE CRUSHER",
        "WOOD SPLITTER",
        "CHAFF CUTTER",
        "DISC HARROW",
        "BACK LOADER",
        "HAMMER MILL",
        "LAND LEVELER",
        "SEED DRILL",
        "BED MAKER",
        "BAD MAKER",
        "CULTIVATOR",
        "ROTAVATOR",
        "THRESHER",
        "PLOUGH",
        "SPRAY PUMP",
    ];

    for (const key of priorityKeys) {
        if (normalized.includes(key)) {
            return PRODUCT_FIELDS_MAP[key];
        }
    }

    return FALLBACK_PRODUCT_FIELDS;
}

export const ALL_PRODUCT_NAMES = [
    "CHAFF CUTTER",
    "THRESHER",
    "STRAW BLOWER",
    "DISC HARROW",
    "PLOUGH",
    "SPRAY PUMP",
    "POST HOLE DIGGER",
    "HYDRAULIC POST HOLE DIGGER",
    "BACK LOADER",
    "ROTAVATOR",
    "SEED DRILL",
    "CULTIVATOR WITH SEED DRILL",
    "CULTIVATOR",
    "LAND LEVELER",
    "BAD MAKER",
    "TRACTOR REAPER",
    "STONE CRUSHER",
    "WOOD SPLITTER",
    "SAW DUST MACHINE",
    "HAMMER MILL",
];

