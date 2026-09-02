"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { FaPlus, FaTrash, FaSave, FaCog, FaSlidersH, FaTimes, FaCheckSquare, FaListUl, FaCamera, FaImage } from "react-icons/fa";
import { getMachinePresetDetails } from "@/utils/machinePresets";
import { compressImageFile } from "@/utils/imageCompressor";

export default function ManufacturingSettingsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [savingSpecs, setSavingSpecs] = useState(false);
    const [activeTab, setActiveTab] = useState("defaults"); // "defaults" | "allowed"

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

    // Modal state for editing machine product details
    const [activeMachineModal, setActiveMachineModal] = useState(null);
    const [machineSpecForm, setMachineSpecForm] = useState({
        inputType: "",
        cropName: "",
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
        image: "",
        accessories: [],
        allowedOptions: {
            inputTypes: [],
            driveTypes: [],
            bucketSizes: [],
            cuttingWheelThickness: [],
            blades: [],
            joints: [],
            tyres: [],
            conveyorLengths: [],
            boomHeights: [],
            accessories: [],
        },
    });

    const settingSections = [
        {
            key: "machines",
            title: "Machine Names",
            description: "Manage machine models and configure individual product details, images & allowed options for each machine",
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
            description: "Manage input type options (e.g., Dry, Moist, Both)",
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
                setNewValues({ ...newValues, [settingType]: "" });
                await fetchSettings();

                if (settingType === "machines") {
                    Swal.fire({
                        title: "Machine Added!",
                        text: `"${value}" added. Click "Product Details" to upload image & configure specifications.`,
                        icon: "success",
                        confirmButtonText: "Configure Now",
                        showCancelButton: true,
                        cancelButtonText: "Later",
                    }).then((res) => {
                        if (res.isConfirmed) {
                            openMachineSpecModal(value);
                        }
                    });
                } else {
                    Swal.fire("Success", "Option added successfully!", "success");
                }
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

    // Helper to sanitize default spec values in Tab 1 based on active allowedOptions in Tab 2
    const sanitizeSpecFormDefaults = (form, globalSettings) => {
        const allowed = form.allowedOptions || {};

        const sanitizeField = (fieldValue, categoryKey) => {
            const allowedList = (allowed[categoryKey] !== undefined ? allowed[categoryKey] : (globalSettings[categoryKey] || []))
                .filter((opt) => (globalSettings[categoryKey] || []).includes(opt));

            if (allowedList.length === 0) return "";
            if (fieldValue && allowedList.includes(fieldValue)) return fieldValue;
            if (allowedList.length === 1) return allowedList[0];
            return "";
        };

        const sanitizedAccs = (form.accessories || []).filter((acc) => {
            const allowedAccs = (allowed.accessories !== undefined ? allowed.accessories : (globalSettings.accessories || []))
                .filter((opt) => (globalSettings.accessories || []).includes(opt));
            return acc.name && allowedAccs.includes(acc.name);
        });

        return {
            ...form,
            inputType: sanitizeField(form.inputType, "inputTypes"),
            driveType: sanitizeField(form.driveType, "driveTypes"),
            bucketSize: sanitizeField(form.bucketSize, "bucketSizes"),
            wheelSize: sanitizeField(form.wheelSize, "cuttingWheelThickness"),
            bladeSize: sanitizeField(form.bladeSize, "blades"),
            joint: sanitizeField(form.joint, "joints"),
            tyre: sanitizeField(form.tyre, "tyres"),
            conveyorLength: sanitizeField(form.conveyorLength, "conveyorLengths"),
            boomHeight: sanitizeField(form.boomHeight, "boomHeights"),
            accessories: sanitizedAccs,
        };
    };

    // Open Modal to Configure Specs, Image & Allowed Options for a Machine
    const openMachineSpecModal = (machineName) => {
        setActiveMachineModal(machineName);
        setActiveTab("defaults");

        const existingSpecs = (settings.machinePresets && settings.machinePresets[machineName]) ||
            getMachinePresetDetails(machineName) || {};

        const existingAllowed = existingSpecs.allowedOptions || {};

        const initialAllowedOptions = {
            inputTypes: existingAllowed.inputTypes !== undefined ? existingAllowed.inputTypes.filter(opt => settings.inputTypes.includes(opt)) : [...settings.inputTypes],
            driveTypes: existingAllowed.driveTypes !== undefined ? existingAllowed.driveTypes.filter(opt => settings.driveTypes.includes(opt)) : [...settings.driveTypes],
            bucketSizes: existingAllowed.bucketSizes !== undefined ? existingAllowed.bucketSizes.filter(opt => settings.bucketSizes.includes(opt)) : [...settings.bucketSizes],
            cuttingWheelThickness: existingAllowed.cuttingWheelThickness !== undefined ? existingAllowed.cuttingWheelThickness.filter(opt => settings.cuttingWheelThickness.includes(opt)) : [...settings.cuttingWheelThickness],
            blades: existingAllowed.blades !== undefined ? existingAllowed.blades.filter(opt => settings.blades.includes(opt)) : [...settings.blades],
            joints: existingAllowed.joints !== undefined ? existingAllowed.joints.filter(opt => settings.joints.includes(opt)) : [...settings.joints],
            tyres: existingAllowed.tyres !== undefined ? existingAllowed.tyres.filter(opt => settings.tyres.includes(opt)) : [...settings.tyres],
            conveyorLengths: existingAllowed.conveyorLengths !== undefined ? existingAllowed.conveyorLengths.filter(opt => settings.conveyorLengths.includes(opt)) : [...settings.conveyorLengths],
            boomHeights: existingAllowed.boomHeights !== undefined ? existingAllowed.boomHeights.filter(opt => settings.boomHeights.includes(opt)) : [...settings.boomHeights],
            accessories: existingAllowed.accessories !== undefined ? existingAllowed.accessories.filter(opt => settings.accessories.includes(opt)) : [...settings.accessories],
        };

        const rawForm = {
            inputType: existingSpecs.inputType || "",
            cropName: existingSpecs.cropName || "",
            outputSize: existingSpecs.outputSize || "",
            driveType: existingSpecs.driveType || "",
            powerHP: existingSpecs.powerHP !== undefined ? String(existingSpecs.powerHP) : "",
            wheelSize: existingSpecs.wheelSize || "",
            bladeSize: existingSpecs.bladeSize || "",
            bladeUnits: existingSpecs.bladeUnits !== undefined ? String(existingSpecs.bladeUnits) : "",
            joint: existingSpecs.joint || "",
            tyre: existingSpecs.tyre || "",
            conveyorLength: existingSpecs.conveyorLength || "",
            boomHeight: existingSpecs.boomHeight || "",
            bucketSize: existingSpecs.bucketSize || "",
            customization: existingSpecs.customization || "",
            image: existingSpecs.image || "",
            accessories: existingSpecs.accessories ? existingSpecs.accessories.map(acc => ({ name: acc.name, quantity: acc.quantity })) : [],
            allowedOptions: initialAllowedOptions,
        };

        const sanitized = sanitizeSpecFormDefaults(rawForm, settings);
        setMachineSpecForm(sanitized);
    };

    const handleSpecFormChange = (field, value) => {
        setMachineSpecForm(prev => ({ ...prev, [field]: value }));
    };

    const handleImageFileSelected = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        try {
            const compressed = await compressImageFile(file);
            setMachineSpecForm(prev => ({ ...prev, image: compressed }));
        } catch (error) {
            console.error("Error processing image file:", error);
            Swal.fire("Error", "Could not process image file", "error");
        }
    };

    const handleRemoveImage = () => {
        setMachineSpecForm(prev => ({ ...prev, image: "" }));
    };

    const handleToggleAllowedOption = (categoryKey, optionValue) => {
        setMachineSpecForm(prev => {
            const currentList = prev.allowedOptions[categoryKey] || [];
            const exists = currentList.includes(optionValue);
            const newList = exists
                ? currentList.filter(item => item !== optionValue)
                : [...currentList, optionValue];
            const updatedForm = {
                ...prev,
                allowedOptions: {
                    ...prev.allowedOptions,
                    [categoryKey]: newList,
                },
            };
            return sanitizeSpecFormDefaults(updatedForm, settings);
        });
    };

    const handleSelectAllAllowedOptions = (categoryKey, optionsList) => {
        setMachineSpecForm(prev => {
            const updatedForm = {
                ...prev,
                allowedOptions: {
                    ...prev.allowedOptions,
                    [categoryKey]: [...optionsList],
                },
            };
            return sanitizeSpecFormDefaults(updatedForm, settings);
        });
    };

    const handleDeselectAllAllowedOptions = (categoryKey) => {
        setMachineSpecForm(prev => {
            const updatedForm = {
                ...prev,
                allowedOptions: {
                    ...prev.allowedOptions,
                    [categoryKey]: [],
                },
            };
            return sanitizeSpecFormDefaults(updatedForm, settings);
        });
    };

    const handleSpecAccessoryChange = (accIndex, field, value) => {
        const updated = [...machineSpecForm.accessories];
        updated[accIndex][field] = value;
        setMachineSpecForm(prev => ({ ...prev, accessories: updated }));
    };

    const addSpecAccessory = () => {
        setMachineSpecForm(prev => ({
            ...prev,
            accessories: [...prev.accessories, { name: "", quantity: 1 }],
        }));
    };

    const removeSpecAccessory = (accIndex) => {
        setMachineSpecForm(prev => ({
            ...prev,
            accessories: prev.accessories.filter((_, i) => i !== accIndex),
        }));
    };

    const handleSaveMachineSpecs = async (e) => {
        e.preventDefault();
        if (!activeMachineModal) return;

        try {
            setSavingSpecs(true);
            const token = localStorage.getItem("adminToken");

            const response = await fetch("/api/manufacturing/settings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    settingType: "machinePresets",
                    machineName: activeMachineModal,
                    specs: {
                        inputType: machineSpecForm.inputType,
                        cropName: machineSpecForm.cropName,
                        outputSize: machineSpecForm.outputSize,
                        driveType: machineSpecForm.driveType,
                        powerHP: machineSpecForm.powerHP ? Number(machineSpecForm.powerHP) : undefined,
                        wheelSize: machineSpecForm.wheelSize,
                        bladeSize: machineSpecForm.bladeSize,
                        bladeUnits: machineSpecForm.bladeUnits ? Number(machineSpecForm.bladeUnits) : undefined,
                        joint: machineSpecForm.joint,
                        tyre: machineSpecForm.tyre,
                        conveyorLength: machineSpecForm.conveyorLength,
                        boomHeight: machineSpecForm.boomHeight,
                        bucketSize: machineSpecForm.bucketSize,
                        customization: machineSpecForm.customization,
                        image: machineSpecForm.image,
                        accessories: machineSpecForm.accessories.filter(a => a.name && a.quantity > 0),
                        allowedOptions: machineSpecForm.allowedOptions,
                    },
                }),
            });

            const result = await response.json();
            if (response.ok && result.success) {
                Swal.fire("Saved!", `Image & Specifications for "${activeMachineModal}" updated successfully!`, "success");
                setActiveMachineModal(null);
                await fetchSettings();
            } else {
                Swal.fire("Error", result.message || "Failed to save product details", "error");
            }
        } catch (error) {
            console.error("Error saving machine specs:", error);
            Swal.fire("Error", "Failed to save product details", "error");
        } finally {
            setSavingSpecs(false);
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

    const optionCategoriesForAllowed = [
        { key: "inputTypes", title: "Input Types", items: settings.inputTypes },
        { key: "driveTypes", title: "Drive Types", items: settings.driveTypes },
        { key: "bucketSizes", title: "Bucket Sizes", items: settings.bucketSizes },
        { key: "cuttingWheelThickness", title: "Cutting Wheel Thickness", items: settings.cuttingWheelThickness },
        { key: "blades", title: "Blade Sizes", items: settings.blades },
        { key: "joints", title: "No. of Joints", items: settings.joints },
        { key: "tyres", title: "Tyres", items: settings.tyres },
        { key: "conveyorLengths", title: "Conveyor Lengths", items: settings.conveyorLengths },
        { key: "boomHeights", title: "Boom Heights", items: settings.boomHeights },
        { key: "accessories", title: "Accessories", items: settings.accessories },
    ];

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                    <div className="flex items-center gap-3">
                        <FaCog className="text-3xl text-purple-600" />
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Manufacturing Settings</h1>
                            <p className="text-gray-600 mt-1">
                                Manage global options and upload machine images & specifications for each machine model
                            </p>
                        </div>
                    </div>
                </div>

                {/* Settings Sections */}
                <div className="space-y-6">
                    {settingSections.map((section) => {
                        const colorClasses = getColorClasses(section.color);
                        const isMachinesSection = section.key === "machines";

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
                                            {settings[section.key].map((option, index) => {
                                                const machineData = (settings.machinePresets && settings.machinePresets[option]) || {};
                                                const hasCustomSpecs = !!(settings.machinePresets && settings.machinePresets[option]);
                                                const machineImg = machineData.image;

                                                return (
                                                    <div
                                                        key={index}
                                                        className={`flex items-center justify-between p-3 ${colorClasses.badge} rounded-lg border ${colorClasses.border} hover:shadow-md transition`}
                                                    >
                                                        <div className="flex items-center gap-3 truncate flex-1 pr-2">
                                                            {isMachinesSection && (
                                                                <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                                                                    {machineImg ? (
                                                                        <img src={machineImg} alt={option} className="w-full h-full object-cover" />
                                                                    ) : (
                                                                        <FaImage className="text-gray-400 text-lg" />
                                                                    )}
                                                                </div>
                                                            )}
                                                            <span className="font-medium truncate" title={option}>
                                                                {option}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-1 flex-shrink-0">
                                                            {/* If Machine section, show Product Details button */}
                                                            {isMachinesSection && (
                                                                <button
                                                                    onClick={() => openMachineSpecModal(option)}
                                                                    className={`px-2 py-1 text-xs font-semibold rounded-md transition flex items-center gap-1 ${
                                                                        hasCustomSpecs
                                                                            ? "bg-purple-600 text-white hover:bg-purple-700"
                                                                            : "bg-white text-purple-700 border border-purple-300 hover:bg-purple-50"
                                                                    }`}
                                                                    title="Configure Image, Details & Options"
                                                                >
                                                                    <FaSlidersH size={12} /> Product Details
                                                                </button>
                                                            )}

                                                            <button
                                                                onClick={() => handleRemove(section.key, option)}
                                                                className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                                                                title="Remove"
                                                            >
                                                                <FaTrash size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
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

            {/* MODAL: CONFIGURE PRODUCT DETAILS, IMAGE & ALLOWED OPTIONS FOR MACHINE */}
            {activeMachineModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto border border-gray-200 flex flex-col">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-purple-50 rounded-t-2xl">
                            <div>
                                <h3 className="text-xl font-bold text-purple-800">
                                    Product Configuration: {activeMachineModal}
                                </h3>
                                <p className="text-xs text-purple-600 mt-1">
                                    Upload machine image, configure default auto-fill specifications & machine-specific dropdown options
                                </p>
                            </div>
                            <button
                                onClick={() => setActiveMachineModal(null)}
                                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-full transition"
                            >
                                <FaTimes size={18} />
                            </button>
                        </div>

                        {/* Modal Navigation Tabs */}
                        <div className="flex border-b border-gray-200 bg-gray-50 px-6 pt-3 gap-3">
                            <button
                                type="button"
                                onClick={() => setActiveTab("defaults")}
                                className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
                                    activeTab === "defaults"
                                        ? "border-purple-600 text-purple-700"
                                        : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                            >
                                <FaSlidersH /> Image & Default Specs
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("allowed")}
                                className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition ${
                                    activeTab === "allowed"
                                        ? "border-purple-600 text-purple-700"
                                        : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                            >
                                <FaListUl /> Allowed Dropdown Choices
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleSaveMachineSpecs} className="p-6 space-y-6 flex-1 overflow-y-auto">
                            {/* TAB 1: IMAGE & DEFAULT SPECS */}
                            {activeTab === "defaults" && (
                                <div className="space-y-6">
                                    {/* PRODUCT IMAGE UPLOAD SECTION */}
                                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-200">
                                        <h4 className="text-sm font-bold text-indigo-900 mb-3 border-b border-indigo-200 pb-2 flex items-center gap-2">
                                            <FaCamera /> Product Image
                                        </h4>
                                        <div className="flex flex-col sm:flex-row items-center gap-4">
                                            <div className="w-28 h-28 rounded-xl bg-white border-2 border-dashed border-indigo-300 flex items-center justify-center overflow-hidden relative shadow-inner">
                                                {machineSpecForm.image ? (
                                                    <img
                                                        src={machineSpecForm.image}
                                                        alt={activeMachineModal}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="text-center p-2">
                                                        <FaImage className="text-3xl text-indigo-300 mx-auto mb-1" />
                                                        <span className="text-[10px] text-indigo-500 block font-semibold">No Image</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex-1 space-y-2">
                                                <label className="block text-xs font-semibold text-gray-700">
                                                    Upload Machine Model Image (PNG, JPG, WEBP)
                                                </label>
                                                <div className="flex flex-wrap gap-2">
                                                    <label className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition cursor-pointer flex items-center gap-2 shadow">
                                                        <FaCamera /> Select Image File
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={handleImageFileSelected}
                                                            className="hidden"
                                                        />
                                                    </label>

                                                    {machineSpecForm.image && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveImage}
                                                            className="px-3 py-2 bg-red-100 text-red-700 text-xs font-semibold rounded-lg hover:bg-red-200 transition"
                                                        >
                                                            Remove Image
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-gray-500">
                                                    This image will be shown when selecting this machine in Manufacturing Orders.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* SECTION 1: BASIC SPECS */}
                                    {(() => {
                                        const allowedInputTypes = machineSpecForm.allowedOptions?.inputTypes ?? settings.inputTypes;
                                        const showInputType = allowedInputTypes.length > 0;

                                        return (
                                            <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                                                <h4 className="text-sm font-bold text-green-800 mb-3 border-b border-green-200 pb-2">
                                                    1. Default Basic Specs
                                                </h4>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                    {showInputType && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Input Type</label>
                                                            <select
                                                                value={allowedInputTypes.includes(machineSpecForm.inputType) ? machineSpecForm.inputType : ""}
                                                                onChange={(e) => handleSpecFormChange("inputType", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Input Type</option>
                                                                {allowedInputTypes.map((type) => (
                                                                    <option key={type} value={type}>{type}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <label className="block text-xs font-semibold text-gray-700 mb-1">Crop Name</label>
                                                        <input
                                                            type="text"
                                                            value={machineSpecForm.cropName}
                                                            onChange={(e) => handleSpecFormChange("cropName", e.target.value)}
                                                            placeholder="E.g., Wheat / Paddy / Multi-Crop"
                                                            className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-semibold text-gray-700 mb-1">Output Size</label>
                                                        <input
                                                            type="text"
                                                            value={machineSpecForm.outputSize}
                                                            onChange={(e) => handleSpecFormChange("outputSize", e.target.value)}
                                                            placeholder="E.g., Fine / Standard"
                                                            className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* SECTION 2: TECHNICAL SPECIFICATIONS */}
                                    {(() => {
                                        const allowedDrives = machineSpecForm.allowedOptions?.driveTypes ?? settings.driveTypes;
                                        const allowedBuckets = machineSpecForm.allowedOptions?.bucketSizes ?? settings.bucketSizes;
                                        const allowedWheels = machineSpecForm.allowedOptions?.cuttingWheelThickness ?? settings.cuttingWheelThickness;
                                        const allowedBlades = machineSpecForm.allowedOptions?.blades ?? settings.blades;
                                        const allowedJoints = machineSpecForm.allowedOptions?.joints ?? settings.joints;
                                        const allowedTyres = machineSpecForm.allowedOptions?.tyres ?? settings.tyres;
                                        const allowedConveyors = machineSpecForm.allowedOptions?.conveyorLengths ?? settings.conveyorLengths;
                                        const allowedBooms = machineSpecForm.allowedOptions?.boomHeights ?? settings.boomHeights;

                                        return (
                                            <div className="bg-orange-50 p-4 rounded-xl border border-orange-200">
                                                <h4 className="text-sm font-bold text-orange-800 mb-3 border-b border-orange-200 pb-2">
                                                    2. Default Technical Specifications & Drive
                                                </h4>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                                                    {allowedDrives.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Drive Type</label>
                                                            <select
                                                                value={allowedDrives.includes(machineSpecForm.driveType) ? machineSpecForm.driveType : ""}
                                                                onChange={(e) => handleSpecFormChange("driveType", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Drive Type</option>
                                                                {allowedDrives.map((type) => (
                                                                    <option key={type} value={type}>{type}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <label className="block text-xs font-semibold text-gray-700 mb-1">Power (HP)</label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={machineSpecForm.powerHP}
                                                            onChange={(e) => handleSpecFormChange("powerHP", e.target.value)}
                                                            placeholder="HP"
                                                            className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                        />
                                                    </div>
                                                    {allowedBuckets.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Bucket Size</label>
                                                            <select
                                                                value={allowedBuckets.includes(machineSpecForm.bucketSize) ? machineSpecForm.bucketSize : ""}
                                                                onChange={(e) => handleSpecFormChange("bucketSize", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Bucket Size</option>
                                                                {allowedBuckets.map((size) => (
                                                                    <option key={size} value={size}>{size}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                    {allowedWheels.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Wheel Size</label>
                                                            <select
                                                                value={allowedWheels.includes(machineSpecForm.wheelSize) ? machineSpecForm.wheelSize : ""}
                                                                onChange={(e) => handleSpecFormChange("wheelSize", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Wheel Size</option>
                                                                {allowedWheels.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    {allowedBlades.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Blade Size</label>
                                                            <select
                                                                value={allowedBlades.includes(machineSpecForm.bladeSize) ? machineSpecForm.bladeSize : ""}
                                                                onChange={(e) => handleSpecFormChange("bladeSize", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Blade Size</option>
                                                                {allowedBlades.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <label className="block text-xs font-semibold text-gray-700 mb-1">Blade Units</label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={machineSpecForm.bladeUnits}
                                                            onChange={(e) => handleSpecFormChange("bladeUnits", e.target.value)}
                                                            placeholder="Units"
                                                            className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                        />
                                                    </div>
                                                    {allowedJoints.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Joint</label>
                                                            <select
                                                                value={allowedJoints.includes(machineSpecForm.joint) ? machineSpecForm.joint : ""}
                                                                onChange={(e) => handleSpecFormChange("joint", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Joint</option>
                                                                {allowedJoints.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    {allowedTyres.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Tyre</label>
                                                            <select
                                                                value={allowedTyres.includes(machineSpecForm.tyre) ? machineSpecForm.tyre : ""}
                                                                onChange={(e) => handleSpecFormChange("tyre", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Tyre</option>
                                                                {allowedTyres.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    {allowedConveyors.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Conveyor Length</label>
                                                            <select
                                                                value={allowedConveyors.includes(machineSpecForm.conveyorLength) ? machineSpecForm.conveyorLength : ""}
                                                                onChange={(e) => handleSpecFormChange("conveyorLength", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Conveyor</option>
                                                                {allowedConveyors.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                    {allowedBooms.length > 0 && (
                                                        <div>
                                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Boom Height</label>
                                                            <select
                                                                value={allowedBooms.includes(machineSpecForm.boomHeight) ? machineSpecForm.boomHeight : ""}
                                                                onChange={(e) => handleSpecFormChange("boomHeight", e.target.value)}
                                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                            >
                                                                <option value="">Select Boom</option>
                                                                {allowedBooms.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* SECTION 3: CUSTOMIZATION & DEFAULT ACCESSORIES */}
                                    <div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
                                        <h4 className="text-sm font-bold text-purple-800 mb-3 border-b border-purple-200 pb-2">
                                            3. Customization & Default Accessories
                                        </h4>

                                        <div className="mb-4">
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Default Customization Note</label>
                                            <textarea
                                                rows="2"
                                                value={machineSpecForm.customization}
                                                onChange={(e) => handleSpecFormChange("customization", e.target.value)}
                                                placeholder="E.g., Heavy duty body with extra safety guards..."
                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                        </div>

                                        {(() => {
                                            const allowedAccs = machineSpecForm.allowedOptions?.accessories ?? settings.accessories;
                                            if (allowedAccs.length === 0) return null;

                                            return (
                                                <div>
                                                    <div className="flex items-center justify-between mb-2">
                                                        <label className="block text-xs font-semibold text-gray-700">Default Accessories</label>
                                                        <button
                                                            type="button"
                                                            onClick={addSpecAccessory}
                                                            className="text-xs bg-purple-600 text-white px-3 py-1 rounded-md hover:bg-purple-700 transition flex items-center gap-1"
                                                        >
                                                            <FaPlus size={10} /> Add Accessory
                                                        </button>
                                                    </div>

                                                    {machineSpecForm.accessories.length === 0 ? (
                                                        <p className="text-xs text-gray-500 italic">No default accessories added.</p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {machineSpecForm.accessories.map((acc, accIdx) => (
                                                                <div key={accIdx} className="flex items-center gap-2">
                                                                    <select
                                                                        value={allowedAccs.includes(acc.name) ? acc.name : ""}
                                                                        onChange={(e) => handleSpecAccessoryChange(accIdx, "name", e.target.value)}
                                                                        className="flex-1 p-2 border border-gray-300 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                                    >
                                                                        <option value="">Select Accessory</option>
                                                                        {allowedAccs.map((accOpt) => (
                                                                            <option key={accOpt} value={accOpt}>{accOpt}</option>
                                                                        ))}
                                                                    </select>
                                                                    <input
                                                                        type="number"
                                                                        min="1"
                                                                        value={acc.quantity}
                                                                        onChange={(e) => handleSpecAccessoryChange(accIdx, "quantity", Number(e.target.value))}
                                                                        className="w-20 p-2 border border-gray-300 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-purple-500"
                                                                        placeholder="Qty"
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeSpecAccessory(accIdx)}
                                                                        className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                                                                    >
                                                                        <FaTimes size={14} />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>
                            )}

                            {/* TAB 2: ALLOWED OPTIONS FOR THIS MACHINE */}
                            {activeTab === "allowed" && (
                                <div className="space-y-6">
                                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                                        <h4 className="text-sm font-bold text-blue-900 mb-1">
                                            Select Allowed Options for "{activeMachineModal}"
                                        </h4>
                                        <p className="text-xs text-blue-700">
                                            Check the options that are valid for this machine model. When creating an order for this machine, form dropdowns will show ONLY these selected options!
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {optionCategoriesForAllowed.map((cat) => {
                                            const allowedForCat = (machineSpecForm.allowedOptions[cat.key] || []).filter((opt) => cat.items.includes(opt));

                                            return (
                                                <div key={cat.key} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
                                                        <h5 className="font-bold text-gray-800 text-sm">{cat.title}</h5>
                                                        <div className="flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSelectAllAllowedOptions(cat.key, cat.items)}
                                                                className="text-[11px] text-purple-600 hover:underline font-semibold"
                                                            >
                                                                Select All
                                                            </button>
                                                            <span className="text-gray-300">|</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeselectAllAllowedOptions(cat.key)}
                                                                className="text-[11px] text-red-600 hover:underline font-semibold"
                                                            >
                                                                Clear All
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {cat.items.length === 0 ? (
                                                        <p className="text-xs text-gray-400 italic">No global options added yet for {cat.title}.</p>
                                                    ) : (
                                                        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                                                            {cat.items.map((opt) => {
                                                                const isChecked = allowedForCat.includes(opt);
                                                                return (
                                                                    <label
                                                                        key={opt}
                                                                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition select-none ${
                                                                            isChecked
                                                                                ? "bg-purple-50 border-purple-300 text-purple-800 font-semibold"
                                                                                : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                                                                        }`}
                                                                    >
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={isChecked}
                                                                            onChange={() => handleToggleAllowedOption(cat.key, opt)}
                                                                            className="rounded text-purple-600 focus:ring-purple-500"
                                                                        />
                                                                        <span className="truncate">{opt}</span>
                                                                    </label>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Modal Footer */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={() => setActiveMachineModal(null)}
                                    className="px-5 py-2.5 bg-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-300 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingSpecs}
                                    className="px-6 py-2.5 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition shadow flex items-center gap-2 disabled:opacity-50"
                                >
                                    <FaSave /> {savingSpecs ? "Saving..." : "Save Product Configurations"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
