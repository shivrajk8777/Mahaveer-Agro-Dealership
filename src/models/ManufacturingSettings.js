import mongoose from "mongoose";
import { DEFAULT_MACHINE_PRESETS } from "../utils/machinePresets.js";

const ManufacturingSettingsSchema = new mongoose.Schema(
    {
        settingType: {
            type: String,
            required: true,
            enum: [
                "machines",
                "accessories",
                "inputTypes",
                "driveTypes",
                "bucketSizes",
                "cuttingWheelThickness",
                "blades",
                "joints",
                "tyres",
                "conveyorLengths",
                "boomHeights",
                "machinePresets"
            ],
            unique: true,
        },
        options: {
            type: [String],
            default: [],
        },
        machineSpecs: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

// Create default settings on first run
ManufacturingSettingsSchema.statics.initializeDefaults = async function () {
    const defaultSettings = [
        {
            settingType: "machines",
            options: [
                "CHAMPION MODEL",
                "CHAMPION MODEL PRO",
                "SONA MODEL",
                "SONA MODEL (WITH ELEVATOR)",
                "SONA CUM CHAFF CUTTER MODEL",
                "MINI SONA CUM CHAFF CUTTER MODEL",
                "LITTLE TIGER MODEL",
                "HYDRAULIC CHAFF CUTTER MODEL",
                "BIG STRAW BLOWER TRACTOR (CATTLE FEEDER)",
                "MULTI THRESHER CUM",
                "MULTI THRESHER PADDY CUTTER",
                "SUNFLOWER THRESHER",
                "GROUNDNut THRESHER",
                "MAIZE HULLER",
                "WHEAT DE STONER GRADER VAC - BIG SIZE + MOTOR",
                "WHEAT DE STONER GRADER VAC - BIG SIZE + TRACTOR",
                "WHEAT DE STONER GRADER VAC - MEDIUM SIZE + MOTOR",
                "CHAFF CUTTER",
            ],
        },
        {
            settingType: "accessories",
            options: [
                "Regular Tool kit",
                "Blades",
                "Mouthpiece",
                "Grinding motor",
                "Nut Bolt",
                "Bit",
                "Pipe 8 inch",
            ],
        },
        {
            settingType: "inputTypes",
            options: ["Dry", "Moist", "Both"],
        },
        {
            settingType: "driveTypes",
            options: ["Tractor", "Motor", "Engine"],
        },
        {
            settingType: "bucketSizes",
            options: ["Small", "Medium", "Large"],
        },
        {
            settingType: "cuttingWheelThickness",
            options: ["8mm", "10mm", "12mm", "16mm", "20mm"],
        },
        {
            settingType: "blades",
            options: ["Standard Chaff Blade", "High-Carbon Chaff Blade", "Multi-Crop Blade"],
        },
        {
            settingType: "joints",
            options: ["2 Joints", "3 Joints", "4 Joints"],
        },
        {
            settingType: "tyres",
            options: ["6.00-16", "7.50-16", "9.00-16", "10.00-20"],
        },
        {
            settingType: "conveyorLengths",
            options: ["10 feet", "12 feet", "15 feet", "18 feet", "20 feet"],
        },
        {
            settingType: "boomHeights",
            options: ["8 feet", "10 feet", "12 feet", "14 feet"],
        },
        {
            settingType: "machinePresets",
            options: [],
            machineSpecs: DEFAULT_MACHINE_PRESETS || {},
        },
    ];

    for (const setting of defaultSettings) {
        await this.findOneAndUpdate(
            { settingType: setting.settingType },
            { $setOnInsert: setting },
            { upsert: true, new: true }
        );
    }
};

if (mongoose.models.ManufacturingSettings) {
    delete mongoose.models.ManufacturingSettings;
}

export default mongoose.models.ManufacturingSettings ||
    mongoose.model("ManufacturingSettings", ManufacturingSettingsSchema);
