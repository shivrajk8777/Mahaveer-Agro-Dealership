import mongoose from "mongoose";

const ManufacturingOrderSchema = new mongoose.Schema(
    {
        agentName: {
            type: String,
            required: [true, "Please provide agent name"],
            trim: true,
        },
        date: {
            type: Date,
            required: [true, "Please provide a date"],
            default: Date.now,
        },
        orderType: {
            type: String,
            required: [true, "Please select an order type"],
        },
        machineName: {
            type: String,
            required: [true, "Please select a machine model"],
        },
        reqDetails: {
            type: [String], // Array of strings for checkbox selections
            default: [],
        },
        quantity: {
            type: Number,
            required: [true, "Please provide quantity"],
            min: 1,
        },
        status: {
            type: String,
            enum: ["Pending", "Processing", "Completed", "Dispatched"],
            default: "Pending",
        },
        dispatchDate: {
            type: Date,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

export default mongoose.models.ManufacturingOrder ||
    mongoose.model("ManufacturingOrder", ManufacturingOrderSchema);
