import mongoose from "mongoose";

const ManufacturingOrderSchema = new mongoose.Schema(
    {
        // ========== ORDER-LEVEL BASIC DETAILS (Shared across all machines) ==========
        agentName: {
            type: String,
            required: [true, "Please provide agent name"],
            trim: true,
        },
        salesPersonName: {
            type: String,
            trim: true,
        },
        contactNumber: {
            type: String,
            trim: true,
        },
        customerDetail: {
            type: String,
            trim: true,
        },
        date: {
            type: Date,
            required: [true, "Please provide a date"],
            default: Date.now,
        },

        // ========== MACHINES ARRAY (Multiple machines in one order) ==========
        machines: {
            type: [
                {
                    // Common Machine Details
                    machineName: {
                        type: String,
                        required: true,
                    },
                    quantity: {
                        type: Number,
                        required: true,
                        min: 1,
                    },
                    driveType: {
                        type: String,
                    },
                    powerHP: {
                        type: Number,
                        min: 0,
                    },
                    customization: {
                        type: String,
                    },
                    accessories: {
                        type: [
                            {
                                name: {
                                    type: String,
                                    required: true,
                                },
                                quantity: {
                                    type: Number,
                                    required: true,
                                    min: 1,
                                },
                            },
                        ],
                        default: [],
                    },

                    // Product-Specific Specifications (PDF list)
                    inputType: { type: String },
                    cropName: { type: String },
                    outputSize: { type: String },
                    wheelSize: { type: String },
                    bladeSize: { type: String },
                    bladeUnits: { type: Number, min: 0 },
                    joint: { type: String },
                    tyre: { type: String },
                    conveyorLength: { type: String },
                    boomHeight: { type: String },
                    bucketSize: { type: String },

                    noOfFans: { type: String },
                    drumSize: { type: String },
                    netType: { type: String },

                    totalPipe: { type: String },

                    noOfDisc: { type: String },
                    discSize: { type: String },
                    discType: { type: String },
                    color: { type: String },
                    discThickness: { type: String },

                    pipeLength: { type: String },
                    tankCapacity: { type: String },
                    noOfGun: { type: String },

                    bitLength: { type: String },
                    bitWidth: { type: String },
                    noOfJack: { type: String },

                    jackType: { type: String },

                    width: { type: String },
                    noOfBlades: { type: String },
                    sideDisc: { type: String },

                    noOfHoles: { type: String },
                    typeOfHoles: { type: String },
                    seedBoxType: { type: String },

                    noOfTynes: { type: String },
                    frameSize: { type: String },
                    totalWidth: { type: String },

                    type: { type: String },
                    seedBox: { type: String },

                    mountedType: { type: String },

                    feederSize: { type: String },

                    model: { type: String },
                    woodSize: { type: String },
                    craneSystem: { type: String },

                    bladeType: { type: String },
                    motorPower: { type: String },

                    image: { type: String },
                    productSpecs: { type: mongoose.Schema.Types.Mixed },
                },
            ],
            default: [],
            validate: {
                validator: function (machines) {
                    return machines && machines.length > 0;
                },
                message: "Order must have at least one machine",
            },
        },

        // ========== LEGACY FIELDS (For backward compatibility) ==========
        machineName: { type: String },
        orderType: { type: String },
        inputType: { type: String },
        cropName: { type: String },
        quantity: { type: Number },
        outputSize: { type: String },
        driveType: { type: String },
        powerHP: { type: Number },
        wheelSize: { type: String },
        bladeSize: { type: String },
        bladeUnits: { type: Number },
        joint: { type: String },
        tyre: { type: String },
        conveyorLength: { type: String },
        boomHeight: { type: String },
        bucketSize: { type: String },
        customization: { type: String },
        accessories: {
            type: [
                {
                    name: String,
                    quantity: Number,
                },
            ],
            default: [],
        },
        reqDetails: {
            type: [String],
            default: [],
        },

        // ========== STATUS & DISPATCH ==========
        status: {
            type: String,
            enum: ["Pending", "Accepted", "Processing", "Completed", "Dispatched", "Cancelled"],
            default: "Pending",
        },
        dispatchDate: {
            type: Date,
        },
        expectedCompletionDate: {
            type: Date,
        },
        acceptedAt: {
            type: Date,
        },
        acceptedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        acceptanceRemarks: {
            type: String,
            trim: true,
        },
        cancelledAt: {
            type: Date,
        },
        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        cancelReason: {
            type: String,
            trim: true,
        },

        // ========== SYSTEM FIELDS ==========
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        isOrderAccepted: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

ManufacturingOrderSchema.virtual("isLegacyOrder").get(function () {
    return !this.machines || this.machines.length === 0;
});

if (mongoose.models.ManufacturingOrder) {
    delete mongoose.models.ManufacturingOrder;
}

export default mongoose.models.ManufacturingOrder ||
    mongoose.model("ManufacturingOrder", ManufacturingOrderSchema);
