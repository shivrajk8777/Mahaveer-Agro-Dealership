"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter, useParams } from "next/navigation";
import { FaPlus, FaMinus, FaTimes } from "react-icons/fa";

import { getMachinePresetDetails } from "@/utils/machinePresets";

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
                    machinePresets: presetsFromDB,
                });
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
                // If the API returns a list, take the first one; if object, take it.
                // My update to API will return { order } if id is passed.
                const order = data.order || (data.orders && data.orders[0]);

                if (order) {
                    if (order.isOrderAccepted) {
                        Swal.fire("Error", "This order has been accepted and cannot be edited.", "error");
                        router.push("/manufacturing/order-list");
                        return;
                    }

                    setFormData({
                        agentName: order.agentName || "",
                        salesPersonName: order.salesPersonName || "",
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
        newMachines[index][field] = value;

        if (field === "machineName" && value) {
            const dbPreset = settings.machinePresets && settings.machinePresets[value];
            const preset = dbPreset || getMachinePresetDetails(value);
            const imageToUse = (dbPreset && dbPreset.image) || (preset && preset.image) || "";
            if (preset || dbPreset) {
                newMachines[index] = {
                    ...newMachines[index],
                    ...(preset || {}),
                    image: imageToUse,
                    quantity: newMachines[index].quantity || "1",
                };
                Swal.fire({
                    toast: true,
                    position: "top-end",
                    icon: "info",
                    title: `Auto-filled details for ${value}`,
                    showConfirmButton: false,
                    timer: 2000,
                });
            }
        }

        setFormData((prev) => ({ ...prev, machines: newMachines }));
    };

    const getAllowedOptionsForMachine = (machineName, categoryKey) => {
        const globalOptions = settings[categoryKey] || [];
        if (!machineName) return globalOptions;

        const preset = settings.machinePresets && settings.machinePresets[machineName];
        if (preset && preset.allowedOptions && Array.isArray(preset.allowedOptions[categoryKey]) && preset.allowedOptions[categoryKey].length > 0) {
            return preset.allowedOptions[categoryKey];
        }

        const fallback = getMachinePresetDetails(machineName);
        if (fallback && fallback.allowedOptions && Array.isArray(fallback.allowedOptions[categoryKey]) && fallback.allowedOptions[categoryKey].length > 0) {
            return fallback.allowedOptions[categoryKey];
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
                    inputType: "",
                    cropName: "",
                    quantity: "",
                    outputSize: "",
                    driveType: "",
                    powerHP: "",
                    wheelSize: "",
                    bladeSize: "",
                    bladeUnits: "",
                    joint: "",
                    tyre: "",
                    conveyorLength: "",
                    boomHeight: "",
                    bucketSize: "",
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
            Swal.fire("Error", "Please fill in Agent Name and Date", "error");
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
            action: 'update_details',
            agentName: formData.agentName,
            salesPersonName: formData.salesPersonName,
            contactNumber: formData.contactNumber,
            customerDetail: formData.customerDetail,
            date: formData.date,
            machines: formData.machines.map((machine) => ({
                ...machine,
                quantity: Number(machine.quantity),
                powerHP: machine.powerHP ? Number(machine.powerHP) : undefined,
                bladeUnits: machine.bladeUnits ? Number(machine.bladeUnits) : undefined,
                accessories: machine.accessories ? machine.accessories.filter((acc) => acc.name && acc.quantity > 0) : [],
            })),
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
                    <p className="text-gray-600 mt-2">Update the order details below</p>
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
                                    Sales Person Name <span className="text-red-500">*</span>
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
                        <h3 className="text-lg font-bold text-blue-700">2. Machines ({formData.machines.length})</h3>

                        {formData.machines.map((machine, machineIndex) => (
                            <div key={machineIndex} className="bg-white p-6 rounded-lg border-2 border-blue-200 shadow-md relative">
                                {/* Remove Machine Button */}
                                {formData.machines.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeMachine(machineIndex)}
                                        className="absolute top-4 right-4 p-2 text-red-600 hover:bg-red-100 rounded-full transition"
                                        title="Remove Machine"
                                    >
                                        <FaTimes size={20} />
                                    </button>
                                )}

                                <h4 className="text-md font-bold text-blue-600 mb-4 border-b pb-2">
                                    Machine #{machineIndex + 1}
                                </h4>

                                {/* MACHINE DETAILS SECTION */}
                                <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border border-green-300 mb-4">
                                    <div className="flex items-center justify-between mb-3 border-b border-green-300 pb-2">
                                        <h5 className="text-sm font-bold text-green-700">
                                            Machine Details
                                        </h5>
                                        {machine.machineName && (
                                            <span className="text-xs font-semibold text-green-800 bg-green-200 px-2.5 py-1 rounded-full">
                                                {machine.machineName}
                                            </span>
                                        )}
                                    </div>

                                    {/* Prominent Image Preview if available */}
                                    {(() => {
                                        const displayImg = machine.image || (settings.machinePresets && settings.machinePresets[machine.machineName]?.image);
                                        if (!displayImg) return null;
                                        return (
                                            <div className="mb-4 bg-white p-3 rounded-xl border border-green-300 shadow-sm flex items-center gap-4">
                                                <div className="w-20 h-20 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 flex-shrink-0 shadow">
                                                    <img src={displayImg} alt={machine.machineName} className="w-full h-full object-cover" />
                                                </div>
                                                <div>
                                                    <h6 className="font-bold text-gray-800 text-sm">{machine.machineName}</h6>
                                                    <p className="text-xs text-green-700 font-semibold mt-0.5">✓ Product Image Specs Loaded</p>
                                                    <p className="text-[11px] text-gray-500 mt-1">Image saved from Manufacturing Settings</p>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                Machine Name <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={machine.machineName}
                                                onChange={(e) => handleMachineChange(machineIndex, "machineName", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                                required
                                            >
                                                <option value="">Select Machine</option>
                                                {settings.machines.map((name) => (
                                                    <option key={name} value={name}>
                                                        {name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Input Type</label>
                                            <select
                                                value={machine.inputType}
                                                onChange={(e) => handleMachineChange(machineIndex, "inputType", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                            >
                                                <option value="">Select Type</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "inputTypes")];
                                                    if (machine.inputType && !opts.includes(machine.inputType)) {
                                                        opts.push(machine.inputType);
                                                    }
                                                    return opts.map((type) => (
                                                        <option key={type} value={type}>
                                                            {type}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Crop Name</label>
                                            <input
                                                type="text"
                                                value={machine.cropName}
                                                onChange={(e) => handleMachineChange(machineIndex, "cropName", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                                placeholder="Enter crop name"
                                            />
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
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                                placeholder="Enter quantity"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">Output Size</label>
                                            <input
                                                type="text"
                                                value={machine.outputSize}
                                                onChange={(e) => handleMachineChange(machineIndex, "outputSize", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
                                                placeholder="Enter output size"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* TECHNICAL SPECIFICATIONS SECTION */}
                                <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-300 mb-4">
                                    <h5 className="text-sm font-bold text-orange-700 mb-3 border-b border-orange-300 pb-2">
                                        Technical Specifications
                                    </h5>

                                    {/* Drive Type - First as a full-width field */}
                                    <div className="mb-3">
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Drive Type</label>
                                        <select
                                            value={machine.driveType}
                                            onChange={(e) => handleMachineChange(machineIndex, "driveType", e.target.value)}
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                                        >
                                            <option value="">Select Type</option>
                                            {(() => {
                                                const opts = [...getAllowedOptionsForMachine(machine.machineName, "driveTypes")];
                                                if (machine.driveType && !opts.includes(machine.driveType)) {
                                                    opts.push(machine.driveType);
                                                }
                                                return opts.map((type) => (
                                                    <option key={type} value={type}>
                                                        {type}
                                                    </option>
                                                ));
                                            })()}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Power (HP)</label>
                                            <input
                                                type="number"
                                                value={machine.powerHP}
                                                onChange={(e) => handleMachineChange(machineIndex, "powerHP", e.target.value)}
                                                min="0"
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                                placeholder="HP"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Wheel Size</label>
                                            <select
                                                value={machine.wheelSize || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "wheelSize", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                            >
                                                <option value="">Select Wheel Size</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "cuttingWheelThickness")];
                                                    if (machine.wheelSize && !opts.includes(machine.wheelSize)) {
                                                        opts.push(machine.wheelSize);
                                                    }
                                                    return opts.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Blade Size</label>
                                            <select
                                                value={machine.bladeSize || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "bladeSize", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                            >
                                                <option value="">Select Blade Size</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "blades")];
                                                    if (machine.bladeSize && !opts.includes(machine.bladeSize)) {
                                                        opts.push(machine.bladeSize);
                                                    }
                                                    return opts.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Blade Units</label>
                                            <input
                                                type="number"
                                                value={machine.bladeUnits}
                                                onChange={(e) => handleMachineChange(machineIndex, "bladeUnits", e.target.value)}
                                                min="0"
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                                placeholder="Units"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Joint</label>
                                            <select
                                                value={machine.joint || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "joint", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                            >
                                                <option value="">Select Joint</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "joints")];
                                                    if (machine.joint && !opts.includes(machine.joint)) {
                                                        opts.push(machine.joint);
                                                    }
                                                    return opts.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Tyre</label>
                                            <select
                                                value={machine.tyre || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "tyre", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                            >
                                                <option value="">Select Tyre</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "tyres")];
                                                    if (machine.tyre && !opts.includes(machine.tyre)) {
                                                        opts.push(machine.tyre);
                                                    }
                                                    return opts.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Conveyor Length</label>
                                            <select
                                                value={machine.conveyorLength || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "conveyorLength", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                            >
                                                <option value="">Select Conveyor Length</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "conveyorLengths")];
                                                    if (machine.conveyorLength && !opts.includes(machine.conveyorLength)) {
                                                        opts.push(machine.conveyorLength);
                                                    }
                                                    return opts.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Boom Height</label>
                                            <select
                                                value={machine.boomHeight || ""}
                                                onChange={(e) => handleMachineChange(machineIndex, "boomHeight", e.target.value)}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm bg-white"
                                            >
                                                <option value="">Select Boom Height</option>
                                                {(() => {
                                                    const opts = [...getAllowedOptionsForMachine(machine.machineName, "boomHeights")];
                                                    if (machine.boomHeight && !opts.includes(machine.boomHeight)) {
                                                        opts.push(machine.boomHeight);
                                                    }
                                                    return opts.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ));
                                                })()}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Bucket Size */}
                                    <div className="mt-3">
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">Bucket Size</label>
                                        <select
                                            value={machine.bucketSize}
                                            onChange={(e) => handleMachineChange(machineIndex, "bucketSize", e.target.value)}
                                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                                        >
                                            <option value="">Select Size</option>
                                            {(() => {
                                                const opts = [...getAllowedOptionsForMachine(machine.machineName, "bucketSizes")];
                                                if (machine.bucketSize && !opts.includes(machine.bucketSize)) {
                                                    opts.push(machine.bucketSize);
                                                }
                                                return opts.map((size) => (
                                                    <option key={size} value={size}>
                                                        {size}
                                                    </option>
                                                ));
                                            })()}
                                        </select>
                                    </div>
                                </div>

                                {/* CUSTOMIZATION SECTION */}
                                <div className="mb-4">
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Customization</label>
                                    <textarea
                                        value={machine.customization}
                                        onChange={(e) => handleMachineChange(machineIndex, "customization", e.target.value)}
                                        rows="2"
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                        placeholder="E.g., Motor Stand, 6 blade system..."
                                    />
                                </div>

                                {/* Accessories */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Accessories</label>
                                    <div className="space-y-2">
                                        {machine.accessories && machine.accessories.map((accessory, accessoryIndex) => (
                                            <div key={accessoryIndex} className="flex gap-2 items-center">
                                                <select
                                                    value={accessory.name}
                                                    onChange={(e) =>
                                                        handleMachineAccessoryChange(
                                                            machineIndex,
                                                            accessoryIndex,
                                                            "name",
                                                            e.target.value
                                                        )
                                                    }
                                                    className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                                >
                                                    <option value="">Select Accessory</option>
                                                    {(() => {
                                                        const opts = [...getAllowedOptionsForMachine(machine.machineName, "accessories")];
                                                        if (accessory.name && !opts.includes(accessory.name)) {
                                                            opts.push(accessory.name);
                                                        }
                                                        return opts.map((acc) => (
                                                            <option key={acc} value={acc}>
                                                                {acc}
                                                            </option>
                                                        ));
                                                    })()}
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
                                                    className="w-24 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => removeAccessoryFromMachine(machineIndex, accessoryIndex)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                                >
                                                    <FaMinus />
                                                </button>
                                            </div>
                                        ))}

                                        <button
                                            type="button"
                                            onClick={() => addAccessoryToMachine(machineIndex)}
                                            className="w-full p-2 border-2 border-dashed border-blue-300 rounded-lg text-blue-700 hover:bg-blue-50 transition flex items-center justify-center gap-2"
                                        >
                                            <FaPlus /> Add Accessory
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Add Machine Button */}
                        <button
                            type="button"
                            onClick={addMachine}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md hover:shadow-lg mt-4"
                        >
                            <FaPlus /> Add Machine
                        </button>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end gap-4 pt-6 border-t">
                        <button
                            type="button"
                            onClick={() => router.push("/manufacturing/order-list")}
                            className="px-6 py-2.5 rounded-lg text-gray-600 hover:bg-gray-200 transition font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-8 py-2.5 bg-purple-600 text-white rounded-lg shadow-lg hover:bg-purple-700 hover:shadow-purple-500/30 transition-all font-semibold disabled:opacity-50 flex items-center gap-2"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>}
                            {loading ? "Updating..." : "Update Order"}
                        </button>
                    </div>
                </form>
            </div >
        </div >
    );
}
