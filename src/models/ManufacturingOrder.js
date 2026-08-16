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
                    // Machine Details
                    machineName: {
                        type: String,
                        required: true,
                    },
                    inputType: {
                        type: String,
                    },
                    cropName: {
                        type: String,
                    },
                    quantity: {
                        type: Number,
                        required: true,
                        min: 1,
                    },
                    outputSize: {
                        type: String,
                    },

                    // Technical Details
                    driveType: {
                        type: String,
                    },
                    powerHP: {
                        type: Number,
                        min: 0,
                    },
                    wheelSize: {
                        type: String,
                    },
                    bladeSize: {
                        type: String,
                    },
                    bladeUnits: {
                        type: Number,
                        min: 0,
                    },
                    joint: {
                        type: String,
                    },
                    tyre: {
                        type: String,
                    },
                    conveyorLength: {
                        type: String,
                    },
                    boomHeight: {
                        type: String,
                    },
                    bucketSize: {
                        type: String,
                    },

                    // Customization
                    customization: {
                        type: String,
                    },

                    // Accessories for this machine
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
        // These fields are kept for old orders that have single machine data
        machineName: {
            type: String,
        },
        orderType: {
            type: String,
        },
        inputType: {
            type: String,
        },
        cropName: {
            type: String,
        },
        quantity: {
            type: Number,
        },
        outputSize: {
            type: String,
        },
        driveType: {
            type: String,
        },
        powerHP: {
            type: Number,
        },
        wheelSize: {
            type: String,
        },
        bladeSize: {
            type: String,
        },
        bladeUnits: {
            type: Number,
        },
        joint: {
            type: String,
        },
        tyre: {
            type: String,
        },
        conveyorLength: {
            type: String,
        },
        boomHeight: {
            type: String,
        },
        bucketSize: {
            type: String,
        },
        customization: {
            type: String,
        },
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
            enum: ["Pending", "Accepted", "Processing", "Completed", "Dispatched"],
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

// Virtual to check if this is a legacy single-machine order
ManufacturingOrderSchema.virtual("isLegacyOrder").get(function () {
    return !this.machines || this.machines.length === 0;
});

// Method to convert legacy order to new format
ManufacturingOrderSchema.methods.toLegacyFormat = function () {
    if (this.isLegacyOrder) {
        return this;
    }
    // Return first machine data for backward compatibility
    const firstMachine = this.machines[0];
    return {
        ...this.toObject(),
        machineName: firstMachine.machineName,
        inputType: firstMachine.inputType,
        cropName: firstMachine.cropName,
        quantity: firstMachine.quantity,
        outputSize: firstMachine.outputSize,
        driveType: firstMachine.driveType,
        powerHP: firstMachine.powerHP,
        wheelSize: firstMachine.wheelSize,
        bladeSize: firstMachine.bladeSize,
        bladeUnits: firstMachine.bladeUnits,
        joint: firstMachine.joint,
        tyre: firstMachine.tyre,
        conveyorLength: firstMachine.conveyorLength,
        boomHeight: firstMachine.boomHeight,
        bucketSize: firstMachine.bucketSize,
        customization: firstMachine.customization,
        accessories: firstMachine.accessories,
    };
};

export default mongoose.models.ManufacturingOrder ||
    mongoose.model("ManufacturingOrder", ManufacturingOrderSchema);
