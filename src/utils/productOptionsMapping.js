/**
 * Product-specific field specifications according to product requirements.
 * Common fields for ALL products: Basic Details, Drive Type, Power HP, Quantity, Customization, Accessories.
 */

export const PRODUCT_FIELDS_MAP = {
    "CHAFF CUTTER": [
        { key: "inputType", label: "Input Type", type: "select", categoryKey: "inputTypes" },
        { key: "cropName", label: "Crop Name", type: "text", placeholder: "Enter crop name" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
        { key: "wheelSize", label: "Wheel Size", type: "select", categoryKey: "cuttingWheelThickness" },
        { key: "bladeSize", label: "Blade Size", type: "select", categoryKey: "blades" },
        { key: "bladeUnits", label: "Blade Units", type: "number", placeholder: "Units" },
        { key: "joint", label: "No. of Joints", type: "select", categoryKey: "joints" },
        { key: "tyre", label: "Tyre", type: "select", categoryKey: "tyres" },
        { key: "conveyorLength", label: "Conveyor Length", type: "select", categoryKey: "conveyorLengths" },
        { key: "boomHeight", label: "Boom Height", type: "select", categoryKey: "boomHeights" },
    ],
    "THRESHER": [
        { key: "noOfFans", label: "No. of Fans", type: "text", placeholder: "E.g., 2 Fans, 3 Fans" },
        { key: "drumSize", label: "Drum Size", type: "text", placeholder: "E.g., 36 inch, 42 inch" },
        { key: "netType", label: "Net Type", type: "text", placeholder: "Enter net type" },
    ],
    "STRAW BLOWER": [
        { key: "totalPipe", label: "Total Pipe", type: "text", placeholder: "E.g., 2 Pipes, 50 Ft" },
        { key: "tyre", label: "Tyre", type: "select", categoryKey: "tyres" },
    ],
    "DISC HARROW": [
        { key: "noOfDisc", label: "No. of Disc", type: "text", placeholder: "E.g., 12, 14, 16" },
        { key: "discSize", label: "Disc Size", type: "text", placeholder: "E.g., 20 inch, 22 inch" },
        { key: "discType", label: "Disc Type", type: "text", placeholder: "E.g., Plain, Notched" },
        { key: "color", label: "Color", type: "text", placeholder: "Enter color" },
    ],
    "PLOUGH": [
        { key: "noOfDisc", label: "No. of Disc", type: "text", placeholder: "E.g., 2, 3, 4" },
        { key: "discType", label: "Disc Type", type: "text", placeholder: "E.g., Plain, Curved" },
        { key: "discThickness", label: "Disc Thickness", type: "text", placeholder: "E.g., 8mm, 10mm" },
        { key: "color", label: "Color", type: "text", placeholder: "Enter color" },
    ],
    "SPRAY PUMP": [
        { key: "pipeLength", label: "Pipe Length", type: "text", placeholder: "E.g., 100 Meter" },
        { key: "tankCapacity", label: "Tank Capacity", type: "text", placeholder: "E.g., 500 Litres" },
        { key: "noOfGun", label: "No. of Gun", type: "text", placeholder: "E.g., 1 Gun, 2 Guns" },
    ],
    "POST HOLE DIGGER": [
        { key: "bitLength", label: "Bit Length", type: "text", placeholder: "E.g., 3 Feet, 4 Feet" },
        { key: "bitWidth", label: "Bit Width", type: "text", placeholder: "E.g., 9 Inch, 12 Inch" },
    ],
    "HYDRAULIC POST HOLE DIGGER": [
        { key: "noOfJack", label: "No. of Jack", type: "text", placeholder: "E.g., 1 Jack, 2 Jacks" },
        { key: "bitLength", label: "Bit Length", type: "text", placeholder: "E.g., 3 Feet, 4 Feet" },
        { key: "bitWidth", label: "Bit Width", type: "text", placeholder: "E.g., 9 Inch, 12 Inch" },
    ],
    "BACK LOADER": [
        { key: "jackType", label: "Jack Type", type: "text", placeholder: "Enter jack type" },
        { key: "bucketSize", label: "Bucket Size", type: "select", categoryKey: "bucketSizes" },
    ],
    "ROTAVATOR": [
        { key: "width", label: "Width", type: "text", placeholder: "E.g., 5 Feet, 6 Feet, 7 Feet" },
        { key: "noOfBlades", label: "No. of Blades", type: "text", placeholder: "E.g., 36 Blades, 42 Blades" },
        { key: "sideDisc", label: "Side Disc", type: "text", placeholder: "E.g., Single, Double, Yes/No" },
    ],
    "SEED DRILL": [
        { key: "noOfHoles", label: "No. of Holes", type: "text", placeholder: "E.g., 9, 11, 13 Holes" },
        { key: "typeOfHoles", label: "Type of Holes", type: "text", placeholder: "Enter type of holes" },
        { key: "seedBoxType", label: "Seed Box Type", type: "text", placeholder: "E.g., Single, Double Box" },
    ],
    "CULTIVATOR WITH SEED DRILL": [
        { key: "noOfTynes", label: "No. of Tynes", type: "text", placeholder: "E.g., 9 Tynes, 11 Tynes" },
        { key: "frameSize", label: "Frame Size", type: "text", placeholder: "Enter frame size" },
        { key: "totalWidth", label: "Total Width", type: "text", placeholder: "Enter total width" },
        { key: "seedBoxType", label: "Seed Box Type", type: "text", placeholder: "E.g., Single, Double Box" },
        { key: "typeOfHoles", label: "Types of Holes", type: "text", placeholder: "Enter type of holes" },
    ],
    "CULTIVATOR": [
        { key: "noOfTynes", label: "No. of Tynes", type: "text", placeholder: "E.g., 7 Tynes, 9 Tynes, 11 Tynes" },
        { key: "frameSize", label: "Frame Size", type: "text", placeholder: "Enter frame size" },
        { key: "totalWidth", label: "Total Width", type: "text", placeholder: "Enter total width" },
    ],
    "LAND LEVELER": [
        { key: "width", label: "Width", type: "text", placeholder: "E.g., 6 Feet, 7 Feet, 8 Feet" },
    ],
    "BAD MAKER": [
        { key: "type", label: "Type", type: "text", placeholder: "Enter type" },
        { key: "seedBox", label: "Seed Box", type: "text", placeholder: "Enter seed box details" },
    ],
    "BED MAKER": [
        { key: "type", label: "Type", type: "text", placeholder: "Enter type" },
        { key: "seedBox", label: "Seed Box", type: "text", placeholder: "Enter seed box details" },
    ],
    "TRACTOR REAPER": [
        { key: "mountedType", label: "Mounted Type", type: "text", placeholder: "E.g., Front Mounted, Rear Mounted" },
    ],
    "STONE CRUSHER": [
        { key: "feederSize", label: "Feeder Size", type: "text", placeholder: "Enter feeder size" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
    ],
    "WOOD SPLITTER": [
        { key: "model", label: "Model", type: "text", placeholder: "Enter model" },
        { key: "woodSize", label: "Wood Size", type: "text", placeholder: "Enter wood size" },
        { key: "craneSystem", label: "Crane System", type: "text", placeholder: "E.g., Hydraulic, Manual" },
    ],
    "SAW DUST MACHINE": [
        { key: "bladeType", label: "Blade Type", type: "text", placeholder: "Enter blade type" },
        { key: "motorPower", label: "Motor Power", type: "text", placeholder: "E.g., 10 HP, 15 HP" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
    ],
    "HAMMER MILL": [
        { key: "model", label: "Model", type: "text", placeholder: "Enter model" },
        { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
        { key: "motorPower", label: "Motor Power", type: "text", placeholder: "E.g., 5 HP, 7.5 HP" },
    ],
};

// Default fallback options if machine is unlisted or custom
export const FALLBACK_PRODUCT_FIELDS = [
    { key: "inputType", label: "Input Type", type: "select", categoryKey: "inputTypes" },
    { key: "cropName", label: "Crop Name", type: "text", placeholder: "Enter crop name" },
    { key: "outputSize", label: "Output Size", type: "text", placeholder: "Enter output size" },
    { key: "wheelSize", label: "Wheel Size", type: "select", categoryKey: "cuttingWheelThickness" },
    { key: "bladeSize", label: "Blade Size", type: "select", categoryKey: "blades" },
    { key: "bladeUnits", label: "Blade Units", type: "number", placeholder: "Units" },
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
