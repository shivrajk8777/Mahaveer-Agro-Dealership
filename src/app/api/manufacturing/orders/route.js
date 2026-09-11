import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongoose";
import ManufacturingOrder from "@/models/ManufacturingOrder";
import User from "@/models/User";
import EmployeeRole from "@/models/EmployeeRole";
import { verifyJwt } from "@/lib/jwt";
import { transporter } from "@/lib/nodemailer";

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

        const {
            // Basic Details (order-level)
            agentName,
            salesPersonName,
            contactNumber,
            customerDetail,
            date,
            // Machines array
            machines,
            // Status & Dispatch
            dispatchDate,
            status,
        } = reqBody;

        // Validate essential fields
        if (!agentName || !date) {
            return NextResponse.json({ success: false, message: "Agent name and date are required" }, { status: 400 });
        }

        // Validate machines array
        if (!machines || !Array.isArray(machines) || machines.length === 0) {
            return NextResponse.json({ success: false, message: "At least one machine is required" }, { status: 400 });
        }

        // Validate each machine has required fields
        for (const machine of machines) {
            if (!machine.machineName || !machine.quantity) {
                return NextResponse.json({ success: false, message: "Each machine must have a name and quantity" }, { status: 400 });
            }
        }

        const newOrder = new ManufacturingOrder({
            // Basic Details
            agentName,
            salesPersonName,
            contactNumber,
            customerDetail,
            date,
            // Machines array
            machines,
            // Status & Dispatch
            dispatchDate: status === "Dispatched" ? dispatchDate : undefined,
            status: "Pending",
            createdBy: decodedToken.id,
        });

        await newOrder.save();

        // Send Email Notification using environment variables
        try {
            const senderEmail = process.env.EMAIL_USER || "info@mahaveeragroexports.com";
            const recipientEmail = process.env.MANUFACTURING_NOTIFICATION_EMAIL || "sales@mahaveeragro.in";

            const machinesListHtml = (machines || []).map((m, idx) => `
                <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
                    <h4 style="margin: 0 0 10px 0; color: #1e3a8a; font-size: 15px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px;">
                        Machine #${idx + 1}: ${m.machineName} (Qty: ${m.quantity})
                    </h4>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #374151;">
                        ${m.inputType ? `<tr><td style="padding: 4px 0; font-weight: 600; width: 40%;">Input Type:</td><td>${m.inputType}</td></tr>` : ''}
                        ${m.cropName ? `<tr><td style="padding: 4px 0; font-weight: 600;">Crop Name:</td><td>${m.cropName}</td></tr>` : ''}
                        ${m.outputSize ? `<tr><td style="padding: 4px 0; font-weight: 600;">Output Size:</td><td>${m.outputSize}</td></tr>` : ''}
                        ${m.driveType ? `<tr><td style="padding: 4px 0; font-weight: 600;">Drive Type:</td><td>${m.driveType}</td></tr>` : ''}
                        ${m.powerHP ? `<tr><td style="padding: 4px 0; font-weight: 600;">Power (HP):</td><td>${m.powerHP} HP</td></tr>` : ''}
                        ${m.wheelSize ? `<tr><td style="padding: 4px 0; font-weight: 600;">Wheel Size:</td><td>${m.wheelSize}</td></tr>` : ''}
                        ${m.bladeSize ? `<tr><td style="padding: 4px 0; font-weight: 600;">Blade Size:</td><td>${m.bladeSize}</td></tr>` : ''}
                        ${m.bladeUnits ? `<tr><td style="padding: 4px 0; font-weight: 600;">Blade Units:</td><td>${m.bladeUnits}</td></tr>` : ''}
                        ${m.joint ? `<tr><td style="padding: 4px 0; font-weight: 600;">Joint:</td><td>${m.joint}</td></tr>` : ''}
                        ${m.tyre ? `<tr><td style="padding: 4px 0; font-weight: 600;">Tyre:</td><td>${m.tyre}</td></tr>` : ''}
                        ${m.conveyorLength ? `<tr><td style="padding: 4px 0; font-weight: 600;">Conveyor Length:</td><td>${m.conveyorLength}</td></tr>` : ''}
                        ${m.boomHeight ? `<tr><td style="padding: 4px 0; font-weight: 600;">Boom Height:</td><td>${m.boomHeight}</td></tr>` : ''}
                        ${m.bucketSize ? `<tr><td style="padding: 4px 0; font-weight: 600;">Bucket Size:</td><td>${m.bucketSize}</td></tr>` : ''}
                        ${m.customization ? `<tr><td style="padding: 4px 0; font-weight: 600;">Customization:</td><td>${m.customization}</td></tr>` : ''}
                    </table>
                    ${m.accessories && m.accessories.length > 0 ? `
                        <div style="margin-top: 10px; padding-top: 8px; border-top: 1px dashed #d1d5db;">
                            <strong style="font-size: 12px; color: #4b5563;">Accessories:</strong>
                            <ul style="margin: 4px 0 0 0; padding-left: 20px; font-size: 12px; color: #374151;">
                                ${m.accessories.map(acc => `<li>${acc.name} (Qty: ${acc.quantity || 1})</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                </div>
            `).join('');

            const formattedDate = date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('en-IN');

            const mailOptions = {
                from: `"Mahaveer Agro" <${senderEmail}>`,
                to: recipientEmail,
                subject: `New Manufacturing Order Created - ${agentName} (${formattedDate})`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background: #ffffff;">
                        <div style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); color: white; padding: 24px; text-align: center;">
                            <h1 style="margin: 0; font-size: 22px; font-weight: bold;">Mahaveer Agro</h1>
                            <p style="margin: 6px 0 0 0; font-size: 14px; opacity: 0.9;">New Manufacturing Order Notification</p>
                        </div>

                        <div style="padding: 24px;">
                            <div style="background: #f0fdf4; border-left: 4px solid #16a34a; padding: 16px; border-radius: 6px; margin-bottom: 20px;">
                                <h3 style="margin: 0 0 6px 0; color: #166534; font-size: 16px;">Order Overview</h3>
                                <p style="margin: 0; color: #15803d; font-size: 13px;">A new manufacturing order has been created in the system.</p>
                            </div>

                            <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px;">
                                <tr>
                                    <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; width: 35%; border: 1px solid #e5e7eb;">Agent Name</td>
                                    <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${agentName || 'N/A'}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Sales Person</td>
                                    <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${salesPersonName || 'N/A'}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Contact Number</td>
                                    <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${contactNumber || 'N/A'}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Order Date</td>
                                    <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${formattedDate}</td>
                                </tr>
                                ${customerDetail?.name ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Customer Name</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${customerDetail.name}</td>
                                    </tr>
                                ` : ''}
                                ${customerDetail?.phone ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Customer Phone</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${customerDetail.phone}</td>
                                    </tr>
                                ` : ''}
                                ${customerDetail?.address ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Delivery Address</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${customerDetail.address}</td>
                                    </tr>
                                ` : ''}
                                ${customerDetail?.transport ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Transport Detail</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">${customerDetail.transport}</td>
                                    </tr>
                                ` : ''}
                                ${customerDetail?.totalAmount ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Total Amount</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">₹${customerDetail.totalAmount}</td>
                                    </tr>
                                ` : ''}
                                ${customerDetail?.advanceAmount ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Advance Payment</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">₹${customerDetail.advanceAmount}</td>
                                    </tr>
                                ` : ''}
                                ${customerDetail?.dueAmount ? `
                                    <tr>
                                        <td style="padding: 8px 12px; background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">Due Balance</td>
                                        <td style="padding: 8px 12px; border: 1px solid #e5e7eb;">₹${customerDetail.dueAmount}</td>
                                    </tr>
                                ` : ''}
                            </table>

                            <h3 style="color: #1e293b; font-size: 16px; margin-bottom: 12px;">Machine Specifications (${machines.length})</h3>
                            ${machinesListHtml}
                        </div>

                        <div style="background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
                            © ${new Date().getFullYear()} Mahaveer Agro. Automated Notification System.
                        </div>
                    </div>
                `,
            };

            await transporter.sendMail(mailOptions);
            console.log(`✅ Manufacturing order notification email sent to ${recipientEmail}`);
        } catch (emailErr) {
            console.error("❌ Error sending manufacturing order email:", emailErr);
        }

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

        const url = new URL(request.url);
        const id = url.searchParams.get("id");
        const search = url.searchParams.get("search") || "";
        const page = parseInt(url.searchParams.get("page")) || 1;
        const limitParam = url.searchParams.get("limit");
        const dateFilter = url.searchParams.get("dateFilter") || "all";
        const startDateParam = url.searchParams.get("startDate");
        const endDateParam = url.searchParams.get("endDate");
        const statusParam = url.searchParams.get("status") || "all";

        let limit = limitParam ? parseInt(limitParam) : 10000;
        if (isNaN(limit) || limit <= 0 || limitParam === "all") {
            limit = 10000;
        }
        const skip = (page - 1) * limit;

        if (id) {
            const order = await ManufacturingOrder.findById(id).populate("createdBy", "username email");
            if (!order) {
                return NextResponse.json({ success: false, message: "Order not found" }, { status: 404 });
            }
            return NextResponse.json({ success: true, order });
        }

        let query = {};
        if (search) {
            query.$or = [
                { agentName: { $regex: search, $options: "i" } },
                { salesPersonName: { $regex: search, $options: "i" } },
                { "machines.machineName": { $regex: search, $options: "i" } },
                // Legacy fields for old orders
                { machineName: { $regex: search, $options: "i" } },
            ];
        }

        if (statusParam && statusParam !== "all") {
            query.status = statusParam;
        }

        // Date Filter Logic
        if (dateFilter && dateFilter !== "all") {
            let start, end;
            const now = new Date();

            if (dateFilter === "today") {
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
            } else if (dateFilter === "yesterday") {
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
            } else if (dateFilter === "last_7_days") {
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
            } else if (dateFilter === "this_week") {
                const dayOfWeek = now.getDay();
                const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0, 0);
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
            } else if (dateFilter === "this_month") {
                start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
                end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
            } else if (dateFilter === "last_30_days") {
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
            } else if (dateFilter === "custom") {
                if (startDateParam) {
                    start = new Date(startDateParam);
                    start.setHours(0, 0, 0, 0);
                }
                if (endDateParam) {
                    end = new Date(endDateParam);
                    end.setHours(23, 59, 59, 999);
                }
            }

            if (start || end) {
                query.date = {};
                if (start) query.date.$gte = start;
                if (end) query.date.$lte = end;
            }
        } else if (startDateParam || endDateParam) {
            query.date = {};
            if (startDateParam) {
                const start = new Date(startDateParam);
                start.setHours(0, 0, 0, 0);
                query.date.$gte = start;
            }
            if (endDateParam) {
                const end = new Date(endDateParam);
                end.setHours(23, 59, 59, 999);
                query.date.$lte = end;
            }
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
        const { id, action, ...updateFields } = reqBody;

        if (!id) {
            return NextResponse.json({ success: false, message: "Order ID is required" }, { status: 400 });
        }

        const order = await ManufacturingOrder.findById(id);
        if (!order) {
            return NextResponse.json({ success: false, message: "Order not found" }, { status: 404 });
        }

        // Action: Accept Order
        if (action === "accept") {
            if (order.isOrderAccepted) {
                return NextResponse.json({ success: false, message: "Order is already accepted" }, { status: 400 });
            }

            const { expectedCompletionDate, acceptanceRemarks } = updateFields;
            if (!expectedCompletionDate) {
                return NextResponse.json({ success: false, message: "Expected completion date is required to accept order" }, { status: 400 });
            }

            const updatedOrder = await ManufacturingOrder.findByIdAndUpdate(
                id,
                {
                    $set: {
                        isOrderAccepted: true,
                        status: "Accepted",
                        expectedCompletionDate,
                        acceptedAt: new Date(),
                        acceptedBy: decodedToken.id,
                        ...(acceptanceRemarks ? { acceptanceRemarks } : {}),
                    },
                },
                { new: true }
            );

            return NextResponse.json({ success: true, message: "Order accepted successfully", order: updatedOrder });
        }

        // Action: Update Details
        if (action === "update_details") {
            if (order.isOrderAccepted || (order.status && order.status !== "Pending")) {
                return NextResponse.json({ success: false, message: "Cannot edit details of an accepted order" }, { status: 400 });
            }

            // Update allowed fields
            const {
                agentName, salesPersonName, contactNumber, customerDetail, date, machines
            } = updateFields;

            const updateObj = {};
            if (agentName) updateObj.agentName = agentName;
            if (salesPersonName) updateObj.salesPersonName = salesPersonName;
            if (contactNumber) updateObj.contactNumber = contactNumber;
            if (customerDetail) updateObj.customerDetail = customerDetail;
            if (date) updateObj.date = date;
            if (machines) updateObj.machines = machines;

            const updatedOrder = await ManufacturingOrder.findByIdAndUpdate(
                id,
                { $set: updateObj },
                { new: true }
            );

            return NextResponse.json({ success: true, message: "Order details updated successfully", order: updatedOrder });
        }

        // Action: Cancel Order
        if (action === "cancel") {
            if (order.status === "Cancelled") {
                return NextResponse.json({ success: false, message: "Order is already cancelled" }, { status: 400 });
            }
            if (order.status === "Dispatched") {
                return NextResponse.json({ success: false, message: "Cannot cancel a dispatched order" }, { status: 400 });
            }

            const { cancelReason } = updateFields;
            const updatedOrder = await ManufacturingOrder.findByIdAndUpdate(
                id,
                {
                    $set: {
                        status: "Cancelled",
                        cancelledAt: new Date(),
                        cancelledBy: decodedToken.id,
                        cancelReason: cancelReason || "",
                    },
                },
                { new: true }
            );

            return NextResponse.json({ success: true, message: "Order cancelled successfully", order: updatedOrder });
        }

        // Action: Update Status
        const { status, dispatchDate, expectedCompletionDate } = updateFields;

        if (status) {
            const setObj = { status };
            if (status === "Dispatched" && dispatchDate) {
                setObj.dispatchDate = dispatchDate;
            }
            if (expectedCompletionDate) {
                setObj.expectedCompletionDate = expectedCompletionDate;
            }
            if (status === "Cancelled") {
                setObj.cancelledAt = new Date();
                setObj.cancelledBy = decodedToken.id;
            }
            const updatedOrder = await ManufacturingOrder.findByIdAndUpdate(
                id,
                { $set: setObj },
                { new: true }
            );
            return NextResponse.json({ success: true, message: "Status updated successfully", order: updatedOrder });
        }

        return NextResponse.json({ success: false, message: "Invalid action or missing fields" }, { status: 400 });

    } catch (error) {
        console.error("Error updating manufacturing order:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}
