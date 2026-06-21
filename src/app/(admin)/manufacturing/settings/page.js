"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { FaPlus, FaTrash, FaSave, FaCog } from "react-icons/fa";

export default function ManufacturingSettingsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState({
        machines: [],
        accessories: [],
        inputTypes: [],
        driveTypes: [],
        bucketSizes: [],
        cuttingWheelThickness: [],
        blades: [],
        joints: [],
        tyres: [],
        conveyorLengths: [],
        boomHeights: [],
    });
    const [newValues, setNewValues] = useState({
        machines: "",
        accessories: "",
        inputTypes: "",
        driveTypes: "",
        bucketSizes: "",
        cuttingWheelThickness: "",
        blades: "",
        joints: "",
        tyres: "",
        conveyorLengths: "",
        boomHeights: "",
    });

    const settingSections = [
        {
            key: "machines",
            title: "Machine Names",
            description: "Manage available machine models",
            color: "purple",
        },
        {
            key: "accessories",
            title: "Accessories",
            description: "Manage accessory options",
            color: "blue",
        },
        {
            key: "inputTypes",
            title: "Input Types",
            description: "Manage input type options (e.g., Dry, Moist)",
            color: "green",
        },
        {
            key: "driveTypes",
            title: "Drive Types",
            description: "Manage drive type options (e.g., Tractor, Motor, Engine)",
            color: "orange",
        },
        {
            key: "bucketSizes",
            title: "Bucket Sizes",
            description: "Manage bucket size options",
            color: "pink",
        },
        {
            key: "cuttingWheelThickness",
            title: "Cutting Wheel Thickness",
            description: "Manage cutting wheel thickness options",
            color: "indigo",
        },
        {
            key: "blades",
            title: "Blade Sizes",
            description: "Manage blade size options",
            color: "teal",
        },
        {
            key: "joints",
            title: "No. of Joints",
            description: "Manage joint options",
            color: "cyan",
        },
        {
            key: "tyres",
            title: "Tyres",
            description: "Manage tyre options",
            color: "emerald",
        },
        {
            key: "conveyorLengths",
            title: "Conveyor Lengths",
            description: "Manage conveyor length options",
            color: "amber",
        },
        {
            key: "boomHeights",
            title: "Boom Heights",
            description: "Manage boom height options",
            color: "rose",
        },
    ];

    useEffect(() => {
        checkPermissionAndFetch();
    }, []);

    const checkPermissionAndFetch = async () => {
        try {
            const token = localStorage.getItem("adminToken");
            if (!token) {
                router.push("/login");
                return;
            }

            const authRes = await fetch("/api/auth", {
                headers: { Authorization: `Bearer ${token}` },
            });
            const authData = await authRes.json();

            if (authData.success && authData.user) {
                const role = (authData.user.role || "").toLowerCase();
                const menuPermissions = authData.user.menuPermissions || [];
                const hasPermission = role === "admin" || (role === "employee" && menuPermissions.includes("Manufacturing.Settings"));
                if (!hasPermission) {
                    Swal.fire("Access Denied", "You do not have permission to access this page", "error");
                    router.push("/");
                    return;
                }
            }

            await fetchSettings(token);
        } catch (error) {
            console.error("Error initializing page:", error);
        }
    };

    const fetchSettings = async (token = null) => {
        try {
            setLoading(true);
            const authToken = token || localStorage.getItem("adminToken");

            const response = await fetch("/api/manufacturing/settings", {
                headers: {
                    Authorization: `Bearer ${authToken}`,
                },
            });

            const data = await response.json();
            if (data.success) {
                const settingsMap = {};
                data.settings.forEach((setting) => {
                    settingsMap[setting.settingType] = setting.options || [];
                });
                setSettings({
                    machines: settingsMap.machines || [],
                    accessories: settingsMap.accessories || [],
                    inputTypes: settingsMap.inputTypes || [],
                    driveTypes: settingsMap.driveTypes || [],
                    bucketSizes: settingsMap.bucketSizes || [],
                    cuttingWheelThickness: settingsMap.cuttingWheelThickness || [],
                    blades: settingsMap.blades || [],
                    joints: settingsMap.joints || [],
                    tyres: settingsMap.tyres || [],
                    conveyorLengths: settingsMap.conveyorLengths || [],
                    boomHeights: settingsMap.boomHeights || [],
                });
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (settingType) => {
        const value = newValues[settingType]?.trim();
        if (!value) {
            Swal.fire("Error", "Please enter a value", "error");
            return;
        }

        if (settings[settingType].includes(value)) {
            Swal.fire("Error", "This option already exists", "error");
            return;
        }

        try {
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/settings", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    settingType,
                    action: "add",
                    option: value,
                }),
            });

            const result = await response.json();
            if (response.ok && result.success) {
                Swal.fire("Success", "Option added successfully!", "success");
                setNewValues({ ...newValues, [settingType]: "" });
                await fetchSettings();
            } else {
                Swal.fire("Error", result.message || "Failed to add option", "error");
            }
        } catch (error) {
            console.error("Error adding option:", error);
            Swal.fire("Error", "Something went wrong", "error");
        }
    };

    const handleRemove = async (settingType, option) => {
        const result = await Swal.fire({
            title: "Are you sure?",
            text: `Remove "${option}" from ${settingType}?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Yes, remove it!",
        });

        if (!result.isConfirmed) return;

        try {
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/settings", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    settingType,
                    action: "remove",
                    option,
                }),
            });

            const responseData = await response.json();
            if (response.ok && responseData.success) {
                Swal.fire("Removed!", "Option has been removed.", "success");
                await fetchSettings();
            } else {
                Swal.fire("Error", responseData.message || "Failed to remove option", "error");
            }
        } catch (error) {
            console.error("Error removing option:", error);
            Swal.fire("Error", "Something went wrong", "error");
        }
    };

    const getColorClasses = (color) => {
        const colors = {
            purple: {
                border: "border-purple-200",
                bg: "bg-purple-50",
                text: "text-purple-700",
                button: "bg-purple-600 hover:bg-purple-700",
                badge: "bg-purple-100 text-purple-800",
            },
            blue: {
                border: "border-blue-200",
                bg: "bg-blue-50",
                text: "text-blue-700",
                button: "bg-blue-600 hover:bg-blue-700",
                badge: "bg-blue-100 text-blue-800",
            },
            green: {
                border: "border-green-200",
                bg: "bg-green-50",
                text: "text-green-700",
                button: "bg-green-600 hover:bg-green-700",
                badge: "bg-green-100 text-green-800",
            },
            orange: {
                border: "border-orange-200",
                bg: "bg-orange-50",
                text: "text-orange-700",
                button: "bg-orange-600 hover:bg-orange-700",
                badge: "bg-orange-100 text-orange-800",
            },
            pink: {
                border: "border-pink-200",
                bg: "bg-pink-50",
                text: "text-pink-700",
                button: "bg-pink-600 hover:bg-pink-700",
                badge: "bg-pink-100 text-pink-800",
            },
            indigo: {
                border: "border-indigo-200",
                bg: "bg-indigo-50",
                text: "text-indigo-700",
                button: "bg-indigo-600 hover:bg-indigo-700",
                badge: "bg-indigo-100 text-indigo-800",
            },
            teal: {
                border: "border-teal-200",
                bg: "bg-teal-50",
                text: "text-teal-700",
                button: "bg-teal-600 hover:bg-teal-700",
                badge: "bg-teal-100 text-teal-800",
            },
            cyan: {
                border: "border-cyan-200",
                bg: "bg-cyan-50",
                text: "text-cyan-700",
                button: "bg-cyan-600 hover:bg-cyan-700",
                badge: "bg-cyan-100 text-cyan-800",
            },
            emerald: {
                border: "border-emerald-200",
                bg: "bg-emerald-50",
                text: "text-emerald-700",
                button: "bg-emerald-600 hover:bg-emerald-700",
                badge: "bg-emerald-100 text-emerald-800",
            },
            amber: {
                border: "border-amber-200",
                bg: "bg-amber-50",
                text: "text-amber-700",
                button: "bg-amber-600 hover:bg-amber-700",
                badge: "bg-amber-100 text-amber-800",
            },
            rose: {
                border: "border-rose-200",
                bg: "bg-rose-50",
                text: "text-rose-700",
                button: "bg-rose-600 hover:bg-rose-700",
                badge: "bg-rose-100 text-rose-800",
            },
        };
        return colors[color] || colors.purple;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                    <div className="flex items-center gap-3">
                        <FaCog className="text-3xl text-purple-600" />
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Manufacturing Settings</h1>
                            <p className="text-gray-600 mt-1">Manage dropdown options for order forms</p>
                        </div>
                    </div>
                </div>

                {/* Settings Sections */}
                <div className="space-y-6">
                    {settingSections.map((section) => {
                        const colorClasses = getColorClasses(section.color);
                        return (
                            <div
                                key={section.key}
                                className={`bg-white rounded-xl shadow-md border-2 ${colorClasses.border} overflow-hidden`}
                            >
                                {/* Section Header */}
                                <div className={`${colorClasses.bg} px-6 py-4 border-b-2 ${colorClasses.border}`}>
                                    <h2 className={`text-xl font-bold ${colorClasses.text}`}>{section.title}</h2>
                                    <p className="text-sm text-gray-600 mt-1">{section.description}</p>
                                </div>

                                {/* Section Content */}
                                <div className="p-6">
                                    {/* Add New Option */}
                                    <div className="flex gap-2 mb-4">
                                        <input
                                            type="text"
                                            value={newValues[section.key]}
                                            onChange={(e) =>
                                                setNewValues({ ...newValues, [section.key]: e.target.value })
                                            }
                                            onKeyPress={(e) => {
                                                if (e.key === "Enter") {
                                                    handleAdd(section.key);
                                                }
                                            }}
                                            placeholder={`Enter new ${section.title.toLowerCase()}`}
                                            className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                        />
                                        <button
                                            onClick={() => handleAdd(section.key)}
                                            className={`px-6 py-3 ${colorClasses.button} text-white rounded-lg transition shadow flex items-center gap-2 font-semibold`}
                                        >
                                            <FaPlus /> Add
                                        </button>
                                    </div>

                                    {/* Options List */}
                                    {settings[section.key].length === 0 ? (
                                        <p className="text-center text-gray-500 py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                                            No options available. Add one above.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {settings[section.key].map((option, index) => (
                                                <div
                                                    key={index}
                                                    className={`flex items-center justify-between p-3 ${colorClasses.badge} rounded-lg border ${colorClasses.border} hover:shadow-md transition`}
                                                >
                                                    <span className="font-medium truncate flex-1">{option}</span>
                                                    <button
                                                        onClick={() => handleRemove(section.key, option)}
                                                        className="ml-2 p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                                                        title="Remove"
                                                    >
                                                        <FaTrash size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Count */}
                                    <p className="text-sm text-gray-500 mt-4">
                                        Total: <span className="font-semibold">{settings[section.key].length}</span> options
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
