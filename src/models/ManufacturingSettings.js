import mongoose from "mongoose";

const ManufacturingSettingsSchema = new mongoose.Schema(
    {
        settingType: {
            type: String,
            required: true,
            enum: ["machines", "accessories", "inputTypes", "driveTypes", "bucketSizes"],
            unique: true,
        },
        options: {
            type: [String],
            default: [],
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
                "GROUNDNUT THRESHER",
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
    ];

    for (const setting of defaultSettings) {
        await this.findOneAndUpdate(
            { settingType: setting.settingType },
            { $setOnInsert: setting },
            { upsert: true, new: true }
        );
    }
};

export default mongoose.models.ManufacturingSettings ||
    mongoose.model("ManufacturingSettings", ManufacturingSettingsSchema);
