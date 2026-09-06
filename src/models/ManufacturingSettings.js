import mongoose from "mongoose";
import { DEFAULT_MACHINE_PRESETS } from "../utils/machinePresets.js";

const ManufacturingSettingsSchema = new mongoose.Schema(
    {
        settingType: {
            type: String,
            required: true,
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

import { DEFAULT_CATEGORY_OPTIONS } from "../utils/productOptionsMapping.js";

// Create default settings on first run
ManufacturingSettingsSchema.statics.initializeDefaults = async function () {
    const defaultMachines = [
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
    ];

    const defaultSettings = [
        {
            settingType: "machines",
            options: defaultMachines,
        },
        ...Object.entries(DEFAULT_CATEGORY_OPTIONS).map(([key, opts]) => ({
            settingType: key,
            options: opts,
        })),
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
