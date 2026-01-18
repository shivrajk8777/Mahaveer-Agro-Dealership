import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongoose";
import ManufacturingOrder from "@/models/ManufacturingOrder";
import User from "@/models/User";
import { verifyJwt } from "@/lib/jwt";

export async function POST(request) {
    try {
        await connectToDatabase();
        const reqBody = await request.json();
        const auth = request.headers.get("authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

        if (!token) {
            return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
        }

        const decodedToken = await verifyJwt(token);
        if (!decodedToken || !decodedToken.id) {
            return NextResponse.json({ success: false, message: "Invalid or expired token" }, { status: 401 });
        }

        const { agentName, date, orderType, machineName, reqDetails, quantity, dispatchDate, status } = reqBody;

        if (!agentName || !date || !orderType || !machineName || !quantity) {
            return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
        }

        const newOrder = new ManufacturingOrder({
            agentName,
            date,
            orderType,
            machineName,
            reqDetails,
            quantity,
            dispatchDate: status === "Dispatched" ? dispatchDate : undefined,
            status: "Pending",
            createdBy: decodedToken.id,
        });

        await newOrder.save();

        return NextResponse.json({
            success: true,
            message: "Manufacturing order created successfully",
            order: newOrder,
        });
    } catch (error) {
        console.error("Error creating manufacturing order:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}

export async function GET(request) {
    try {
        await connectToDatabase();
        const auth = request.headers.get("authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

        if (!token) {
            return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
        }

        // Optional: Verify token if you want to restrict access
        // const decodedToken = await verifyJwt(token);
        // if (!decodedToken) { ... }

        // Optional: Verify token if you want to restrict access

        const url = new URL(request.url);
        const search = url.searchParams.get("search") || "";
        const page = parseInt(url.searchParams.get("page")) || 1;
        const limit = parseInt(url.searchParams.get("limit")) || 10;
        const skip = (page - 1) * limit;

        let query = {};
        if (search) {
            query = {
                $or: [
                    { agentName: { $regex: search, $options: "i" } },
                    { machineName: { $regex: search, $options: "i" } },
                ],
            };
        }

        const orders = await ManufacturingOrder.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("createdBy", "username email");

        const total = await ManufacturingOrder.countDocuments(query);

        return NextResponse.json({
            success: true,
            orders,
            pagination: {
                current: page,
                total: Math.ceil(total / limit),
                totalRecords: total,
            },
        });
    } catch (error) {
        console.error("Error fetching manufacturing orders:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}

export async function PUT(request) {
    try {
        await connectToDatabase();
        const auth = request.headers.get("authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

        if (!token) {
            return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
        }

        const decodedToken = await verifyJwt(token);
        if (!decodedToken || !decodedToken.id) {
            return NextResponse.json({ success: false, message: "Invalid or expired token" }, { status: 401 });
        }

        const reqBody = await request.json();
        const { id, agentName, date, orderType, machineName, reqDetails, quantity, dispatchDate, status } = reqBody;

        if (!id) {
            return NextResponse.json({ success: false, message: "Order ID is required" }, { status: 400 });
        }

        const updateData = {
            agentName,
            date,
            orderType,
            machineName,
            reqDetails,
            quantity,
            status
        };

        if (status === "Dispatched") {
            updateData.dispatchDate = dispatchDate;
        }

        const updatedOrder = await ManufacturingOrder.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        if (!updatedOrder) {
            return NextResponse.json({ success: false, message: "Order not found" }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            message: "Order updated successfully",
            order: updatedOrder,
        });

    } catch (error) {
        console.error("Error updating manufacturing order:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}
