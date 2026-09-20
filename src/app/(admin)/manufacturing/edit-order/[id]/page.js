"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter, useParams } from "next/navigation";
import { FaPlus, FaMinus, FaTimes, FaList, FaImage } from "react-icons/fa";

import { getMachinePresetDetails } from "@/utils/machinePresets";
import { getProductFieldsConfig, ALL_PRODUCT_NAMES, DEFAULT_CATEGORY_OPTIONS } from "@/utils/productOptionsMapping";

export default function EditManufacturingOrderPage() {
    const router = useRouter();
    const params = useParams();
    const { id } = params;
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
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
        machinePresets: {},
    });

    // Form State
    const [formData, setFormData] = useState({
        // Basic Details (Order-level)
        agentName: "",
        salesPersonName: "",
        contactNumber: "",
        customerDetail: "",
        date: "",

        // Machines array
        machines: [],

        // Status
        status: "Pending",
    });

    useEffect(() => {
        fetchSettings();
        if (id) {
            fetchOrderDetails();
        }

        const handleFocus = () => {
            fetchSettings();
        };

        window.addEventListener("focus", handleFocus);
        return () => window.removeEventListener("focus", handleFocus);
    }, [id]);

    const fetchSettings = async () => {
        try {
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/settings", {
                headers: { Authorization: `Bearer ${token}` },
            });

            const data = await response.json();
            if (data.success) {
                const settingsMap = {};
                let presetsFromDB = {};
                data.settings.forEach((setting) => {
                    if (setting.settingType === "machinePresets") {
                        presetsFromDB = setting.machineSpecs || {};
                    } else {
                        settingsMap[setting.settingType] = setting.options || [];
                    }
                });

                const combinedMachines = Array.from(
                    new Set([...(settingsMap.machines || []), ...ALL_PRODUCT_NAMES])
                );

                const mergedSettings = { ...DEFAULT_CATEGORY_OPTIONS };
                Object.keys(settingsMap).forEach((key) => {
                    if (settingsMap[key] !== undefined) {
                        mergedSettings[key] = settingsMap[key];
                    }
                });
                mergedSettings.machines = combinedMachines;
                mergedSettings.machinePresets = presetsFromDB;

                setSettings(mergedSettings);
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        }
    };

    const fetchOrderDetails = async () => {
        try {
            setFetching(true);
            const token = localStorage.getItem("adminToken");

            const response = await fetch(`/api/manufacturing/orders?id=${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            const data = await response.json();
            if (data.success) {
                const order = data.order || (data.orders && data.orders[0]);

                if (order) {
                    if (order.isOrderAccepted || (order.status && order.status !== "Pending")) {
                        Swal.fire("Error", "This order has been accepted and cannot be edited.", "error");
                        router.push("/manufacturing/order-list");
                        return;
                    }

                    setFormData({
                        agentName: order.agentName || "",
                        salesPersonName: order.salesPersonName || order.agentName || "",
                        contactNumber: order.contactNumber || "",
                        customerDetail: order.customerDetail || "",
                        date: order.date ? order.date.split("T")[0] : "",
                        machines: order.machines || [],
                        status: order.status,
                    });
                } else {
                    Swal.fire("Error", "Order not found", "error");
                    router.push("/manufacturing/order-list");
                }
            } else {
                Swal.fire("Error", data.message || "Failed to fetch order", "error");
            }
        } catch (error) {
            console.error("Error fetching order:", error);
            Swal.fire("Error", "Error fetching order details", "error");
        } finally {
            setFetching(false);
        }
    };

    const handleBasicDetailsChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleMachineChange = (index, field, value) => {
        const newMachines = [...formData.machines];

        if (field === "machineName") {
            const dynamicFields = getProductFieldsConfig(value);

            // Case-insensitive lookup in DB presets
            let dbPreset = settings.machinePresets && settings.machinePresets[value];
            if (!dbPreset && settings.machinePresets) {
                const foundDbKey = Object.keys(settings.machinePresets).find(
                    (k) => k.trim().toUpperCase() === value.trim().toUpperCase()
                );
                if (foundDbKey) dbPreset = settings.machinePresets[foundDbKey];
            }

            // Fallback to default preset helper
            const preset = dbPreset || getMachinePresetDetails(value);
            const imageToUse = (dbPreset && dbPreset.image) || (preset && preset.image) || "";
            const mergedPreset = preset || dbPreset || {};

            const freshMachine = {
                machineName: value,
                quantity: newMachines[index]?.quantity || "1",
                driveType: mergedPreset.driveType || "",
                powerHP: mergedPreset.powerHP !== undefined ? String(mergedPreset.powerHP) : "",
                customization: mergedPreset.customization || "",
                image: imageToUse,
                accessories: mergedPreset.accessories ? mergedPreset.accessories.map(acc => ({ name: acc.name, quantity: acc.quantity })) : [],
            };

            // Populate only relevant dynamic fields for this machine
            dynamicFields.forEach((df) => {
                if (mergedPreset[df.key] !== undefined) {
                    freshMachine[df.key] = mergedPreset[df.key];
                }
            });

            newMachines[index] = freshMachine;

            if (value && (preset || dbPreset)) {
                Swal.fire({
                    toast: true,
                    position: "top-end",
                    icon: "info",
                    title: `Auto-filled details for ${value}`,
                    showConfirmButton: false,
                    timer: 2000,
                });
            }
        } else {
            newMachines[index][field] = value;
        }

        setFormData((prev) => ({ ...prev, machines: newMachines }));
    };

    const getAllowedOptionsForMachine = (machineName, categoryKey) => {
        const globalOptions =
            settings[categoryKey] && settings[categoryKey].length > 0
                ? settings[categoryKey]
                : (DEFAULT_CATEGORY_OPTIONS[categoryKey] || []);

        if (!machineName) return globalOptions;

        let preset = settings.machinePresets && settings.machinePresets[machineName];
        if (!preset && settings.machinePresets) {
            const foundDbKey = Object.keys(settings.machinePresets).find(
                (k) => k.trim().toUpperCase() === machineName.trim().toUpperCase()
            );
            if (foundDbKey) preset = settings.machinePresets[foundDbKey];
        }

        if (
            preset &&
            preset.allowedOptions &&
            Array.isArray(preset.allowedOptions[categoryKey])
        ) {
            const filtered = preset.allowedOptions[categoryKey].filter((opt) => globalOptions.includes(opt));
            return filtered;
        }

        const fallback = getMachinePresetDetails(machineName);
        if (
            fallback &&
            fallback.allowedOptions &&
            Array.isArray(fallback.allowedOptions[categoryKey])
        ) {
            const filtered = fallback.allowedOptions[categoryKey].filter((opt) => globalOptions.includes(opt));
            return filtered;
        }

        return globalOptions;
    };

    const handleMachineAccessoryChange = (machineIndex, accessoryIndex, field, value) => {
        const newMachines = [...formData.machines];
        newMachines[machineIndex].accessories[accessoryIndex][field] = value;
        setFormData((prev) => ({ ...prev, machines: newMachines }));
    };

    const addMachine = () => {
        setFormData((prev) => ({
            ...prev,
            machines: [
                ...prev.machines,
                {
                    machineName: "",
                    quantity: "1",
                    driveType: "",
                    powerHP: "",
                    customization: "",
                    accessories: [],
                },
            ],
        }));
    };

    const removeMachine = (index) => {
        if (formData.machines.length === 1) {
            Swal.fire("Error", "At least one machine is required", "error");
            return;
        }
        const newMachines = formData.machines.filter((_, i) => i !== index);
        setFormData((prev) => ({ ...prev, machines: newMachines }));
    };

    const addAccessoryToMachine = (machineIndex) => {
        const newMachines = [...formData.machines];
        if (!newMachines[machineIndex].accessories) newMachines[machineIndex].accessories = [];
        newMachines[machineIndex].accessories.push({ name: "", quantity: 1 });
        setFormData((prev) => ({ ...prev, machines: newMachines }));
    };

    const removeAccessoryFromMachine = (machineIndex, accessoryIndex) => {
        const newMachines = [...formData.machines];
        newMachines[machineIndex].accessories = newMachines[machineIndex].accessories.filter(
            (_, i) => i !== accessoryIndex
        );
        setFormData((prev) => ({ ...prev, machines: newMachines }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validate basic details
        if (!formData.agentName || !formData.date) {
            Swal.fire("Error", "Please fill in Sales Person/Agent Name and Date", "error");
            return;
        }

        // Validate machines
        for (let i = 0; i < formData.machines.length; i++) {
            const machine = formData.machines[i];
            if (!machine.machineName || !machine.quantity) {
                Swal.fire("Error", `Machine ${i + 1}: Name and Quantity are required`, "error");
                return;
            }
        }

        const payload = {
            id,
            action: "update_details",
            agentName: formData.agentName,
            salesPersonName: formData.salesPersonName || formData.agentName,
            contactNumber: formData.contactNumber,
            customerDetail: formData.customerDetail,
            date: formData.date,
            machines: formData.machines.map((machine) => {
                const dynamicFields = getProductFieldsConfig(machine.machineName);
                const machineObj = {
                    machineName: machine.machineName,
                    quantity: Number(machine.quantity),
                    driveType: machine.driveType || undefined,
                    powerHP: machine.powerHP ? Number(machine.powerHP) : undefined,
                    customization: machine.customization || undefined,
                    image: machine.image || undefined,
                    accessories: machine.accessories ? machine.accessories.filter((acc) => acc.name && acc.quantity > 0) : [],
                };
                dynamicFields.forEach((df) => {
                    if (machine[df.key] !== undefined && machine[df.key] !== null && String(machine[df.key]).trim() !== "") {
                        machineObj[df.key] = df.type === "number" || df.key === "bladeUnits" ? Number(machine[df.key]) : machine[df.key];
                    }
                });
                return machineObj;
            }),
        };

        try {
            setLoading(true);
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/orders", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (response.ok && result.success) {
                Swal.fire("Success", "Order updated successfully!", "success");
                router.push("/manufacturing/order-list");
            } else {
                Swal.fire("Error", result.message || "Failed to update order", "error");
            }
        } catch (error) {
            console.error("Error submitting order:", error);
            Swal.fire("Error", "Something went wrong", "error");
        } finally {
            setLoading(false);
        }
    };

    if (fetching) {
        return (
            <div className="flex justify-center items-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-6xl mx-auto bg-white rounded-xl shadow-lg p-8">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-800">Edit Manufacturing Order</h1>
                    <p className="text-gray-600 mt-2">Update order details and machine specifications</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* SECTION 1: BASIC DETAILS */}
                    <div className="bg-white p-6 rounded-lg border-2 border-purple-200 shadow-md">
                        <h3 className="text-lg font-bold text-purple-700 mb-4 pb-2 border-b-2 border-purple-200">
                            1. Basic Details
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleBasicDetailsChange}
                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Sales Person / Agent Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="agentName"
                                    value={formData.agentName}
                                    onChange={handleBasicDetailsChange}
                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    placeholder="Enter sales person name"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Contact Number</label>
                                <input
                                    type="tel"
                                    name="contactNumber"
                                    value={formData.contactNumber}
                                    onChange={handleBasicDetailsChange}
                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    placeholder="Enter contact number"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Customer Detail</label>
                                <input
                                    type="text"
                                    name="customerDetail"
                                    value={formData.customerDetail}
                                    onChange={handleBasicDetailsChange}
                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    placeholder="Enter customer details"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2: MACHINES */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-blue-700">2. Products / Machines ({formData.machines.length})</h3>

                        {formData.machines.map((machine, machineIndex) => {
                            const dynamicFields = getProductFieldsConfig(machine.machineName);

                            return (
                                <div key={machineIndex} className="bg-white p-6 rounded-lg border-2 border-blue-200 shadow-md relative">
                                    {/* Remove Machine Button */}
                                    {formData.machines.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeMachine(machineIndex)}
                                            className="absolute top-4 right-4 p-2 text-red-600 hover:bg-red-100 rounded-full transition"
                                            title="Remove Product"
                                        >
                                            <FaTimes size={20} />
                                        </button>
                                    )}

                                    <h4 className="text-md font-bold text-blue-600 mb-4 border-b pb-2">
                                        Product #{machineIndex + 1}
                                    </h4>

                                    {/* COMMON MACHINE BASIC DETAILS */}
                                    <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border border-green-300 mb-4">
                                        <div className="flex items-center justify-between mb-3 border-b border-green-300 pb-2">
                                            <h5 className="text-sm font-bold text-green-700">
                                                Basic Product Selection
                                            </h5>
                                            {machine.machineName && (
                                                <span className="text-xs font-bold text-green-800 bg-green-200 px-3 py-1 rounded-full uppercase">
                                                    {machine.machineName}
                                                </span>
                                            )}
                                        </div>

                                        {/* Image & Preset Info Card */}
                                        {machine.machineName && (() => {
                                            const displayImg =
                                                machine.image ||
                                                (settings.machinePresets &&
                                                    (settings.machinePresets[machine.machineName]?.image ||
                                                        Object.entries(settings.machinePresets).find(
                                                            ([k]) => k.trim().toUpperCase() === (machine.machineName || "").trim().toUpperCase()
                                                        )?.[1]?.image));

                                            return (
                                                <div className="mb-4 bg-white p-3 rounded-xl border border-green-300 shadow-sm flex items-center gap-4">
                                                    <div className="w-20 h-20 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 flex-shrink-0 shadow flex items-center justify-center">
                                                        {displayImg ? (
                                                            <img src={displayImg} alt={machine.machineName} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="text-center p-1 text-gray-400">
                                                                <FaImage className="mx-auto text-xl mb-1 text-gray-300" />
                                                                <p className="text-[10px] font-semibold">No Image</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h6 className="font-bold text-gray-800 text-sm">{machine.machineName}</h6>
                                                        <p className="text-xs text-green-700 font-semibold mt-0.5">✓ Auto-filled Default Specifications Loaded</p>
                                                        <p className="text-[11px] text-gray-500 mt-1">You can customize any field below as needed</p>
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Product Name / Machine <span className="text-red-500">*</span>
                                                </label>
                                                <select
                                                    value={machine.machineName}
                                                    onChange={(e) => handleMachineChange(machineIndex, "machineName", e.target.value)}
                                                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white font-medium"
                                                    required
                                                >
                                                    <option value="">Select Product</option>
                                                    {settings.machines.map((name) => (
                                                        <option key={name} value={name}>
                                                            {name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Quantity <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="number"
                                                    value={machine.quantity}
                                                    onChange={(e) => handleMachineChange(machineIndex, "quantity", e.target.value)}
                                                    min="1"
                                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white font-semibold"
                                                    placeholder="Enter quantity"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* DYNAMIC PRODUCT-SPECIFIC OPTIONS SECTION */}
                                    {(() => {
                                        const visibleFields = dynamicFields.filter((field) => {
                                            if (field.type === "select") {
                                                const allowedOpts = getAllowedOptionsForMachine(
                                                    machine.machineName,
                                                    field.categoryKey
                                                );
                                                return Array.isArray(allowedOpts) && allowedOpts.length > 0;
                                            }
                                            return true;
                                        });

                                        if (visibleFields.length === 0) return null;

                                        return (
                                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-300 mb-4">
                                                <h5 className="text-sm font-bold text-blue-800 mb-3 border-b border-blue-300 pb-2 flex items-center gap-2">
                                                    <FaList className="text-blue-600" />
                                                    {machine.machineName
                                                        ? `${machine.machineName} Specific Options`
                                                        : "Product Specific Options"}
                                                </h5>

                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                    {visibleFields.map((field) => {
                                                        if (field.type === "select") {
                                                            let allowedOpts = getAllowedOptionsForMachine(
                                                                machine.machineName,
                                                                field.categoryKey
                                                            );
                                                            const rawVal = machine[field.key] !== undefined ? machine[field.key] : "";
                                                            const value = rawVal ? String(rawVal) : "";
                                                            if (value && !allowedOpts.includes(value)) {
                                                                allowedOpts = [...allowedOpts, value];
                                                            }

                                                            return (
                                                                <div key={field.key}>
                                                                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                                                                        {field.label}
                                                                    </label>
                                                                    <select
                                                                        value={value}
                                                                        onChange={(e) =>
                                                                            handleMachineChange(machineIndex, field.key, e.target.value)
                                                                        }
                                                                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm font-medium"
                                                                    >
                                                                        <option value="">Select {field.label}</option>
                                                                        {allowedOpts.map((opt) => (
                                                                            <option key={opt} value={opt}>
                                                                                {opt}
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                            );
                                                        }

                                                        const value = machine[field.key] !== undefined ? machine[field.key] : "";
                                                        return (
                                                            <div key={field.key}>
                                                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                                                    {field.label}
                                                                </label>
                                                                <input
                                                                    type={field.type || "text"}
                                                                    value={value}
                                                                    onChange={(e) =>
                                                                        handleMachineChange(machineIndex, field.key, e.target.value)
                                                                    }
                                                                    placeholder={field.placeholder || `Enter ${field.label}`}
                                                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm font-medium"
                                                                />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* COMMON SPECIFICATIONS (Drive Type, Power HP) */}
                                    <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-300 mb-4">
                                        <h5 className="text-sm font-bold text-orange-700 mb-3 border-b border-orange-300 pb-2">
                                            Common Power Specs & Customization
                                        </h5>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {(() => {
                                                const allowedDriveTypes = getAllowedOptionsForMachine(
                                                    machine.machineName,
                                                    "driveTypes"
                                                );

                                                if (Array.isArray(allowedDriveTypes) && allowedDriveTypes.length === 0) {
                                                    return null;
                                                }

                                                const driveValue =
                                                    machine.driveType && allowedDriveTypes.includes(machine.driveType)
                                                        ? machine.driveType
                                                        : "";

                                                return (
                                                    <div>
                                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Drive Type</label>
                                                        <select
                                                            value={driveValue}
                                                            onChange={(e) => handleMachineChange(machineIndex, "driveType", e.target.value)}
                                                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white font-medium"
                                                        >
                                                            <option value="">Select Drive Type</option>
                                                            {allowedDriveTypes.map((type) => (
                                                                <option key={type} value={type}>
                                                                    {type}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                );
                                            })()}

                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">Power (HP)</label>
                                                <input
                                                    type="number"
                                                    value={machine.powerHP || ""}
                                                    onChange={(e) => handleMachineChange(machineIndex, "powerHP", e.target.value)}
                                                    min="0"
                                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white font-medium"
                                                    placeholder="Enter Power HP"
                                                />
                                            </div>
                                        </div>

                                        {/* Customization */}
                                        <div className="mt-4">
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Customization</label>
                                            <textarea
                                                value={machine.customization || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "customization", e.target.value)}
                                                rows="2"
                                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-white font-medium"
                                                placeholder="E.g., Heavy duty frame, Special paint, Custom attachment..."
                                            />
                                        </div>
                                    </div>

                                    {/* Accessories */}
                                    {(() => {
                                        const allowedAccs = getAllowedOptionsForMachine(
                                            machine.machineName,
                                            "accessories"
                                        );

                                        if (Array.isArray(allowedAccs) && allowedAccs.length === 0) {
                                            return null;
                                        }

                                        return (
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">Accessories</label>
                                                <div className="space-y-2">
                                                    {machine.accessories &&
                                                        machine.accessories.map((accessory, accessoryIndex) => {
                                                            const currentAccName =
                                                                accessory.name && allowedAccs.includes(accessory.name)
                                                                    ? accessory.name
                                                                    : "";

                                                            return (
                                                                <div key={accessoryIndex} className="flex gap-2 items-center">
                                                                    <select
                                                                        value={currentAccName}
                                                                        onChange={(e) =>
                                                                            handleMachineAccessoryChange(
                                                                                machineIndex,
                                                                                accessoryIndex,
                                                                                "name",
                                                                                e.target.value
                                                                            )
                                                                        }
                                                                        className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-medium"
                                                                    >
                                                                        <option value="">Select Accessory</option>
                                                                        {allowedAccs.map((acc) => (
                                                                            <option key={acc} value={acc}>
                                                                                {acc}
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                    <input
                                                                        type="number"
                                                                        value={accessory.quantity}
                                                                        onChange={(e) =>
                                                                            handleMachineAccessoryChange(
                                                                                machineIndex,
                                                                                accessoryIndex,
                                                                                "quantity",
                                                                                Number(e.target.value)
                                                                            )
                                                                        }
                                                                        min="1"
                                                                        placeholder="Qty"
                                                                        className="w-24 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-medium"
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            removeAccessoryFromMachine(machineIndex, accessoryIndex)
                                                                        }
                                                                        className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                                                                    >
                                                                        <FaMinus />
                                                                    </button>
                                                                </div>
                                                            );
                                                        })}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => addAccessoryToMachine(machineIndex)}
                                                    className="mt-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition text-sm font-semibold flex items-center gap-1"
                                                >
                                                    <FaPlus size={12} /> Add Accessory
                                                </button>
                                            </div>
                                        );
                                    })()}
                                </div>
                            );
                        })}

                        {/* Add Machine Button */}
                        <button
                            type="button"
                            onClick={addMachine}
                            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold flex items-center justify-center gap-2 shadow"
                        >
                            <FaPlus /> Add Another Product / Machine
                        </button>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end gap-4 pt-6 border-t">
                        <button
                            type="button"
                            onClick={() => router.push("/manufacturing/order-list")}
                            className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-8 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-bold shadow-lg disabled:opacity-50"
                        >
                            {loading ? "Updating Order..." : "Update Manufacturing Order"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
