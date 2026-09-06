import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongoose";
import ManufacturingSettings from "@/models/ManufacturingSettings";
import { verifyJwt } from "@/lib/jwt";
import User from "@/models/User";
import EmployeeRole from "@/models/EmployeeRole";
import { DEFAULT_CATEGORY_OPTIONS } from "@/utils/productOptionsMapping";

// GET - Fetch all settings or specific type
export async function GET(request) {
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

        const requestingUser = await User.findById(decodedToken.id)
            .populate("employeeRole", "menuPermissions")
            .lean();

        if (!requestingUser) {
            return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
        }

        const role = (requestingUser.role || "").toLowerCase();
        const menuPermissions = requestingUser.employeeRole?.menuPermissions || [];
        const hasGetPermission = role === "admin" || (role === "employee" && menuPermissions.includes("Manufacturing"));

        if (!hasGetPermission) {
            return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
        }

        // Initialize defaults if not already done
        await ManufacturingSettings.initializeDefaults();

        const url = new URL(request.url);
        const type = url.searchParams.get("type");

        let query = { isActive: true };
        if (type) {
            query.settingType = type;
        }

        const settings = await ManufacturingSettings.find(query).sort({ settingType: 1 });

        return NextResponse.json({
            success: true,
            settings,
        });
    } catch (error) {
        console.error("Error fetching settings:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }

}

// POST - Create or update settings
export async function POST(request) {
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

        const requestingUser = await User.findById(decodedToken.id)
            .populate("employeeRole", "menuPermissions")
            .lean();

        if (!requestingUser) {
            return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
        }

        const role = (requestingUser.role || "").toLowerCase();
        const menuPermissions = requestingUser.employeeRole?.menuPermissions || [];
        const hasWritePermission = role === "admin" || (role === "employee" && menuPermissions.includes("Manufacturing.Settings"));

        if (!hasWritePermission) {
            return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
        }

        const reqBody = await request.json();
        const { settingType, options, machineName, specs, machineSpecs } = reqBody;

        if (!settingType) {
            return NextResponse.json({ success: false, message: "Setting type is required" }, { status: 400 });
        }

        if (settingType === "machinePresets") {
            const existingDoc = await ManufacturingSettings.findOne({ settingType: "machinePresets" });
            const currentSpecs = (existingDoc && existingDoc.machineSpecs) ? { ...existingDoc.machineSpecs } : {};

            if (machineName && specs) {
                currentSpecs[machineName] = specs;
            } else if (machineSpecs) {
                Object.assign(currentSpecs, machineSpecs);
            }

            const updatedSettings = await ManufacturingSettings.findOneAndUpdate(
                { settingType: "machinePresets" },
                {
                    settingType: "machinePresets",
                    machineSpecs: currentSpecs,
                    updatedBy: decodedToken.id,
                },
                { upsert: true, new: true }
            );

            return NextResponse.json({
                success: true,
                message: "Machine specifications saved successfully",
                settings: updatedSettings,
            });
        }

        if (!options) {
            return NextResponse.json({ success: false, message: "Options are required" }, { status: 400 });
        }

        const updatedSettings = await ManufacturingSettings.findOneAndUpdate(
            { settingType },
            {
                settingType,
                options,
                updatedBy: decodedToken.id,
            },
            { upsert: true, new: true }
        );

        return NextResponse.json({
            success: true,
            message: "Settings updated successfully",
            settings: updatedSettings,
        });
    } catch (error) {
        console.error("Error updating settings:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}

// PUT - Add or remove individual option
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

        const requestingUser = await User.findById(decodedToken.id)
            .populate("employeeRole", "menuPermissions")
            .lean();

        if (!requestingUser) {
            return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
        }

        const role = (requestingUser.role || "").toLowerCase();
        const menuPermissions = requestingUser.employeeRole?.menuPermissions || [];
        const hasWritePermission = role === "admin" || (role === "employee" && menuPermissions.includes("Manufacturing.Settings"));

        if (!hasWritePermission) {
            return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
        }

        const reqBody = await request.json();
        const { settingType, action, option } = reqBody;

        if (!settingType || !action || !option) {
            return NextResponse.json({ success: false, message: "Setting type, action, and option are required" }, { status: 400 });
        }

        let existing = await ManufacturingSettings.findOne({ settingType });
        let updatedSettings;

        if (action === "add") {
            if (!existing) {
                const defaultOpts = DEFAULT_CATEGORY_OPTIONS[settingType] || [];
                const newOpts = Array.from(new Set([...defaultOpts, option]));
                updatedSettings = await ManufacturingSettings.create({
                    settingType,
                    options: newOpts,
                    updatedBy: decodedToken.id,
                });
            } else {
                updatedSettings = await ManufacturingSettings.findOneAndUpdate(
                    { settingType },
                    {
                        $addToSet: { options: option },
                        updatedBy: decodedToken.id,
                    },
                    { new: true, upsert: true }
                );
            }
        } else if (action === "remove") {
            if (!existing) {
                const defaultOpts = DEFAULT_CATEGORY_OPTIONS[settingType] || [];
                const remainingOpts = defaultOpts.filter((opt) => opt !== option);
                updatedSettings = await ManufacturingSettings.create({
                    settingType,
                    options: remainingOpts,
                    updatedBy: decodedToken.id,
                });
            } else {
                updatedSettings = await ManufacturingSettings.findOneAndUpdate(
                    { settingType },
                    {
                        $pull: { options: option },
                        updatedBy: decodedToken.id,
                    },
                    { new: true }
                );
            }
        } else {
            return NextResponse.json({ success: false, message: "Invalid action. Use 'add' or 'remove'" }, { status: 400 });
        }

        return NextResponse.json({
            success: true,
            message: `Option ${action === "add" ? "added" : "removed"} successfully`,
            settings: updatedSettings,
        });
    } catch (error) {
        console.error("Error modifying settings:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}

// DELETE - Deactivate settings (soft delete)
export async function DELETE(request) {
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

        const requestingUser = await User.findById(decodedToken.id)
            .populate("employeeRole", "menuPermissions")
            .lean();

        if (!requestingUser) {
            return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
        }

        const role = (requestingUser.role || "").toLowerCase();
        const menuPermissions = requestingUser.employeeRole?.menuPermissions || [];
        const hasWritePermission = role === "admin" || (role === "employee" && menuPermissions.includes("Manufacturing.Settings"));

        if (!hasWritePermission) {
            return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
        }

        const url = new URL(request.url);
        const settingType = url.searchParams.get("type");

        if (!settingType) {
            return NextResponse.json({ success: false, message: "Setting type is required" }, { status: 400 });
        }

        const updatedSettings = await ManufacturingSettings.findOneAndUpdate(
            { settingType },
            { isActive: false, updatedBy: decodedToken.id },
            { new: true }
        );

        if (!updatedSettings) {
            return NextResponse.json({ success: false, message: "Settings not found" }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            message: "Settings deactivated successfully",
            settings: updatedSettings,
        });
    } catch (error) {
        console.error("Error deleting settings:", error);
        return NextResponse.json({ success: false, message: "Server error", error: error.message }, { status: 500 });
    }
}
