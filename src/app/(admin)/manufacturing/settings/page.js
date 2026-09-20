"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { FaPlus, FaTrash, FaSave, FaCog, FaSlidersH, FaTimes, FaCheckSquare, FaListUl, FaCamera, FaImage } from "react-icons/fa";
import { getMachinePresetDetails } from "@/utils/machinePresets";
import { getProductFieldsConfig, DEFAULT_CATEGORY_OPTIONS } from "@/utils/productOptionsMapping";
import { compressImageFile } from "@/utils/imageCompressor";

export default function ManufacturingSettingsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [savingSpecs, setSavingSpecs] = useState(false);
    const [activeTab, setActiveTab] = useState("defaults"); // "defaults" | "allowed"
    const [searchQuery, setSearchQuery] = useState("");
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
        { key: "machines", title: "Machine Names", description: "Manage machine models and configure individual product details, images & allowed options for each machine", color: "purple" },
        { key: "accessories", title: "Accessories", description: "Manage accessory options", color: "blue" },
        { key: "driveTypes", title: "Drive Types", description: "Manage drive type options (e.g., Tractor, Motor, Engine)", color: "orange" },
        { key: "inputTypes", title: "Input Types", description: "Manage input type options (e.g., Dry, Moist, Both)", color: "green" },
        { key: "cuttingWheelThickness", title: "Wheel Sizes / Cutting Wheel Thickness", description: "Manage cutting wheel thickness options", color: "indigo" },
        { key: "blades", title: "Blade Sizes", description: "Manage blade size options", color: "teal" },
        { key: "bladeUnits", title: "Blade Units", description: "Manage blade unit options", color: "sky" },
        { key: "joints", title: "No. of Joints", description: "Manage joint options", color: "cyan" },
        { key: "tyres", title: "Tyres", description: "Manage tyre options", color: "emerald" },
        { key: "conveyorLengths", title: "Conveyor Lengths", description: "Manage conveyor length options", color: "amber" },
        { key: "boomHeights", title: "Boom Heights", description: "Manage boom height options", color: "rose" },
        { key: "noOfFans", title: "No. of Fans", description: "Manage fan count options (e.g., 2 Fans, 3 Fans)", color: "violet" },
        { key: "drumSizes", title: "Drum Sizes", description: "Manage drum size options (e.g., 30 Inch, 36 Inch)", color: "purple" },
        { key: "noOfDiscs", title: "No. of Discs", description: "Manage disc count options (e.g., 2 Discs, 16 Discs)", color: "fuchsia" },
        { key: "discSizes", title: "Disc Sizes", description: "Manage disc size options (e.g., 20 Inch, 22 Inch)", color: "pink" },
        { key: "discTypes", title: "Disc Types", description: "Manage disc type options (e.g., Plain, Notched, Curved)", color: "rose" },
        { key: "colors", title: "Colors", description: "Manage color options (e.g., Red, Green, Blue)", color: "red" },
        { key: "discThicknesses", title: "Disc Thicknesses", description: "Manage disc thickness options (e.g., 8mm, 10mm)", color: "orange" },
        { key: "pipeLengths", title: "Pipe Lengths", description: "Manage pipe length options (e.g., 50 Meter, 100 Meter)", color: "amber" },
        { key: "tankCapacities", title: "Tank Capacities", description: "Manage tank capacity options (e.g., 300 Litres, 500 Litres)", color: "yellow" },
        { key: "noOfGuns", title: "No. of Guns", description: "Manage gun count options (e.g., 1 Gun, 2 Guns)", color: "lime" },
        { key: "bitLengths", title: "Bit Lengths", description: "Manage bit length options (e.g., 3 Feet, 4 Feet)", color: "green" },
        { key: "bitWidths", title: "Bit Widths", description: "Manage bit width options (e.g., 9 Inch, 12 Inch)", color: "emerald" },
        { key: "noOfJacks", title: "No. of Jacks", description: "Manage jack count options (e.g., 1 Jack, 2 Jacks)", color: "teal" },
        { key: "jackTypes", title: "Jack Types", description: "Manage jack type options (e.g., Single Jack, Double Jack)", color: "cyan" },
        { key: "bucketSizes", title: "Bucket Sizes", description: "Manage bucket size options (e.g., Small, Medium, Large)", color: "sky" },
        { key: "widths", title: "Widths", description: "Manage width options (e.g., 5 Feet, 6 Feet, 7 Feet)", color: "blue" },
        { key: "noOfBlades", title: "No. of Blades", description: "Manage blade count options (e.g., 36 Blades, 42 Blades)", color: "indigo" },
        { key: "sideDiscs", title: "Side Discs", description: "Manage side disc options (e.g., Single, Double, Yes, No)", color: "violet" },
        { key: "noOfHoles", title: "No. of Holes", description: "Manage hole count options (e.g., 9 Holes, 11 Holes)", color: "purple" },
        { key: "typeOfHoles", title: "Type of Holes", description: "Manage hole type options (e.g., Round, Oval, Square)", color: "fuchsia" },
        { key: "seedBoxTypes", title: "Seed Box Types", description: "Manage seed box type options (e.g., Single Box, Double Box)", color: "pink" },
        { key: "noOfTynes", title: "No. of Tynes", description: "Manage tyne count options (e.g., 7 Tynes, 9 Tynes)", color: "rose" },
        { key: "frameSizes", title: "Frame Sizes", description: "Manage frame size options (e.g., 3x3 Inch, 4x4 Inch)", color: "slate" },
        { key: "seedBoxes", title: "Seed Boxes", description: "Manage seed box options", color: "gray" },
        { key: "badMakerTypes", title: "Bed Maker Types", description: "Manage bed maker type options (e.g., Single Bed, Ridge Maker)", color: "zinc" },
        { key: "mountedTypes", title: "Mounted Types", description: "Manage mounted type options (e.g., Front Mounted, Rear Mounted)", color: "neutral" },
        { key: "models", title: "Models", description: "Manage model options (e.g., Standard Model, Pro Model)", color: "stone" },
        { key: "craneSystems", title: "Crane Systems", description: "Manage crane system options (e.g., Hydraulic, Manual)", color: "emerald" },
        { key: "bladeTypes", title: "Blade Types", description: "Manage blade type options (e.g., High Carbon Steel, Carbide)", color: "teal" },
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

                const mergedSettings = { ...DEFAULT_CATEGORY_OPTIONS };
                Object.keys(settingsMap).forEach((key) => {
                    if (settingsMap[key] !== undefined) {
                        mergedSettings[key] = settingsMap[key];
                    }
                });
                mergedSettings.machines = settingsMap.machines || [];
                mergedSettings.machinePresets = presetsFromDB;

                setSettings(mergedSettings);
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

        const currentOpts = settings[settingType] || DEFAULT_CATEGORY_OPTIONS[settingType] || [];
        if (currentOpts.includes(value)) {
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

        const initialAllowedOptions = {};
        Object.keys(DEFAULT_CATEGORY_OPTIONS).forEach((catKey) => {
            const globalOpts = settings[catKey] || DEFAULT_CATEGORY_OPTIONS[catKey] || [];
            if (existingAllowed[catKey] !== undefined && Array.isArray(existingAllowed[catKey])) {
                initialAllowedOptions[catKey] = existingAllowed[catKey].filter(opt => globalOpts.includes(opt));
            } else {
                initialAllowedOptions[catKey] = [...globalOpts];
            }
        });

        const rawForm = {
            ...existingSpecs,
            driveType: existingSpecs.driveType || "",
            powerHP: existingSpecs.powerHP !== undefined ? String(existingSpecs.powerHP) : "",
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

    const autoSaveAllowedOptions = async (updatedAllowedOptions) => {
        if (!activeMachineModal) return;
        try {
            const token = localStorage.getItem("adminToken");
            const existingSpecs = (settings.machinePresets && settings.machinePresets[activeMachineModal]) ||
                getMachinePresetDetails(activeMachineModal) || {};

            const dynamicFields = getProductFieldsConfig(activeMachineModal);
            const sanitizedSpecificSpecs = {};
            const combinedData = { ...existingSpecs, ...machineSpecForm };
            dynamicFields.forEach(f => {
                if (combinedData[f.key] !== undefined && combinedData[f.key] !== "") {
                    sanitizedSpecificSpecs[f.key] = combinedData[f.key];
                }
            });

            const specsPayload = {
                ...sanitizedSpecificSpecs,
                driveType: machineSpecForm.driveType || existingSpecs.driveType || "",
                powerHP: machineSpecForm.powerHP ? Number(machineSpecForm.powerHP) : (existingSpecs.powerHP !== undefined ? Number(existingSpecs.powerHP) : undefined),
                customization: machineSpecForm.customization || existingSpecs.customization || "",
                image: machineSpecForm.image || existingSpecs.image || "",
                accessories: ((machineSpecForm.accessories || existingSpecs.accessories) || []).filter(a => a.name && a.quantity > 0),
                allowedOptions: updatedAllowedOptions || {},
            };

            await fetch("/api/manufacturing/settings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    settingType: "machinePresets",
                    machineName: activeMachineModal,
                    specs: specsPayload,
                }),
            });

            setSettings(prev => ({
                ...prev,
                machinePresets: {
                    ...prev.machinePresets,
                    [activeMachineModal]: specsPayload,
                },
            }));
        } catch (err) {
            console.error("Error auto-saving allowed options:", err);
        }
    };

    const handleToggleAllowedOption = (categoryKey, optionValue) => {
        const currentList = machineSpecForm.allowedOptions[categoryKey] || [];
        const exists = currentList.includes(optionValue);
        const newList = exists
            ? currentList.filter(item => item !== optionValue)
            : [...currentList, optionValue];

        const updatedAllowed = {
            ...machineSpecForm.allowedOptions,
            [categoryKey]: newList,
        };

        const updatedForm = {
            ...machineSpecForm,
            allowedOptions: updatedAllowed,
        };

        const sanitized = sanitizeSpecFormDefaults(updatedForm, settings);
        setMachineSpecForm(sanitized);

        autoSaveAllowedOptions(updatedAllowed);
    };

    const handleSelectAllAllowedOptions = (categoryKey, optionsList) => {
        const updatedAllowed = {
            ...machineSpecForm.allowedOptions,
            [categoryKey]: [...optionsList],
        };

        const updatedForm = {
            ...machineSpecForm,
            allowedOptions: updatedAllowed,
        };

        const sanitized = sanitizeSpecFormDefaults(updatedForm, settings);
        setMachineSpecForm(sanitized);

        autoSaveAllowedOptions(updatedAllowed);
    };

    const handleDeselectAllAllowedOptions = (categoryKey) => {
        const updatedAllowed = {
            ...machineSpecForm.allowedOptions,
            [categoryKey]: [],
        };

        const updatedForm = {
            ...machineSpecForm,
            allowedOptions: updatedAllowed,
        };

        const sanitized = sanitizeSpecFormDefaults(updatedForm, settings);
        setMachineSpecForm(sanitized);

        autoSaveAllowedOptions(updatedAllowed);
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

            const { allowedOptions, image, accessories, customization, driveType, powerHP } = machineSpecForm;

            const dynamicFields = getProductFieldsConfig(activeMachineModal);
            const sanitizedSpecificSpecs = {};
            dynamicFields.forEach(f => {
                if (machineSpecForm[f.key] !== undefined && machineSpecForm[f.key] !== "") {
                    sanitizedSpecificSpecs[f.key] = machineSpecForm[f.key];
                }
            });

            const specsPayload = {
                ...sanitizedSpecificSpecs,
                driveType: driveType || "",
                powerHP: powerHP ? Number(powerHP) : undefined,
                customization: customization || "",
                image: image || "",
                accessories: (accessories || []).filter(a => a.name && a.quantity > 0),
                allowedOptions: allowedOptions || {},
            };

            const response = await fetch("/api/manufacturing/settings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    settingType: "machinePresets",
                    machineName: activeMachineModal,
                    specs: specsPayload,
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

    // Get allowed dropdown categories relevant to the selected machine
    const getMachineAllowedCategories = (machineName) => {
        if (!machineName) return [];

        const dynamicFields = getProductFieldsConfig(machineName);
        const relevantCategoryKeys = new Set();
        dynamicFields.forEach((field) => {
            if (field.type === "select" && field.categoryKey) {
                relevantCategoryKeys.add(field.categoryKey);
            }
        });

        // Common for all machines (Drive Type and Accessories)
        relevantCategoryKeys.add("driveTypes");
        relevantCategoryKeys.add("accessories");

        return settingSections
            .filter((sec) => sec.key !== "machines" && relevantCategoryKeys.has(sec.key))
            .map((sec) => ({
                key: sec.key,
                title: sec.title,
                items: settings[sec.key] || DEFAULT_CATEGORY_OPTIONS[sec.key] || [],
            }));
    };

    const filteredSections = settingSections.filter((section) =>
        section.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        section.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        section.key.toLowerCase().includes(searchQuery.toLowerCase())
    );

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

                {/* Search Bar */}
                <div className="bg-white p-4 rounded-xl shadow-md mb-6 border border-purple-100 flex items-center gap-3">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="🔍 Search settings category (e.g., Discs, Fans, Tyre, Blade, Pipe, Gun)..."
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm font-medium"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-semibold transition"
                        >
                            Clear
                        </button>
                    )}
                </div>

                {/* Settings Sections */}
                <div className="space-y-6">
                    {filteredSections.map((section) => {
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
                                    {(() => {
                                        const currentOptions = settings[section.key] || DEFAULT_CATEGORY_OPTIONS[section.key] || [];

                                        if (currentOptions.length === 0) {
                                            return (
                                                <p className="text-center text-gray-500 py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                                                    No options available. Add one above.
                                                </p>
                                            );
                                        }

                                        return (
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                {currentOptions.map((option, index) => {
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
                                    );
                                })()}

                                    {/* Count */}
                                    <p className="text-sm text-gray-500 mt-4">
                                        Total: <span className="font-semibold">{(settings[section.key] || DEFAULT_CATEGORY_OPTIONS[section.key] || []).length}</span> options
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

                                    {/* DYNAMIC PRODUCT SPECIFICATIONS */}
                                    {(() => {
                                        const dynamicFields = getProductFieldsConfig(activeMachineModal);

                                        if (!dynamicFields || dynamicFields.length === 0) return null;

                                        return (
                                            <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                                                <h4 className="text-sm font-bold text-green-800 mb-3 border-b border-green-200 pb-2">
                                                    1. Default Machine Specifications ({activeMachineModal})
                                                </h4>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                    {dynamicFields.map((field) => {
                                                        if (field.type === "select") {
                                                            const allowedOpts = machineSpecForm.allowedOptions?.[field.categoryKey] ?? settings[field.categoryKey] ?? [];
                                                            const fieldValue = machineSpecForm[field.key] || "";

                                                            return (
                                                                <div key={field.key}>
                                                                    <label className="block text-xs font-semibold text-gray-700 mb-1">{field.label}</label>
                                                                    <select
                                                                        value={allowedOpts.includes(fieldValue) ? fieldValue : ""}
                                                                        onChange={(e) => handleSpecFormChange(field.key, e.target.value)}
                                                                        className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                                                                    >
                                                                        <option value="">Select {field.label}</option>
                                                                        {allowedOpts.map((type) => (
                                                                            <option key={type} value={type}>{type}</option>
                                                                        ))}
                                                                    </select>
                                                                </div>
                                                            );
                                                        }

                                                        return (
                                                            <div key={field.key}>
                                                                <label className="block text-xs font-semibold text-gray-700 mb-1">{field.label}</label>
                                                                <input
                                                                    type={field.type || "text"}
                                                                    value={machineSpecForm[field.key] !== undefined ? machineSpecForm[field.key] : ""}
                                                                    onChange={(e) => handleSpecFormChange(field.key, e.target.value)}
                                                                    placeholder={field.placeholder || `Enter ${field.label}`}
                                                                    className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                                                                />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* COMMON TECHNICAL SPECIFICATIONS & DRIVE */}
                                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-200">
                                        <h4 className="text-sm font-bold text-orange-800 mb-3 border-b border-orange-200 pb-2">
                                            2. Common Drive & Power Specifications
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {(() => {
                                                const allowedDrives = machineSpecForm.allowedOptions?.driveTypes ?? settings.driveTypes;
                                                return (
                                                    <div>
                                                        <label className="block text-xs font-semibold text-gray-700 mb-1">Drive Type</label>
                                                        <select
                                                            value={allowedDrives.includes(machineSpecForm.driveType) ? machineSpecForm.driveType : ""}
                                                            onChange={(e) => handleSpecFormChange("driveType", e.target.value)}
                                                            className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                                                        >
                                                            <option value="">Select Drive Type</option>
                                                            {allowedDrives.map((type) => (
                                                                <option key={type} value={type}>{type}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                );
                                            })()}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-700 mb-1">Power (HP)</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={machineSpecForm.powerHP || ""}
                                                    onChange={(e) => handleSpecFormChange("powerHP", e.target.value)}
                                                    placeholder="HP"
                                                    className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* CUSTOMIZATION & DEFAULT ACCESSORIES */}
                                    <div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
                                        <h4 className="text-sm font-bold text-purple-800 mb-3 border-b border-purple-200 pb-2">
                                            3. Customization & Default Accessories
                                        </h4>

                                        <div className="mb-4">
                                            <label className="block text-xs font-semibold text-gray-700 mb-1">Default Customization Note</label>
                                            <textarea
                                                rows="2"
                                                value={machineSpecForm.customization || ""}
                                                onChange={(e) => handleSpecFormChange("customization", e.target.value)}
                                                placeholder="E.g., Heavy duty body with extra safety guards..."
                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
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
                                                            className="text-xs bg-purple-600 text-white px-3 py-1 rounded-md hover:bg-purple-700 transition flex items-center gap-1 font-semibold"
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
                                                                        className="flex-1 p-2 border border-gray-300 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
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
                                                                        className="w-20 p-2 border border-gray-300 rounded-lg text-xs bg-white outline-none focus:ring-2 focus:ring-purple-500 font-medium"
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
                            {activeTab === "allowed" && (() => {
                                const categoriesForThisMachine = getMachineAllowedCategories(activeMachineModal);

                                return (
                                    <div className="space-y-6">
                                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                                            <h4 className="text-sm font-bold text-blue-900 mb-1">
                                                Select Allowed Dropdown Choices for "{activeMachineModal}"
                                            </h4>
                                            <p className="text-xs text-blue-700">
                                                Showing only dropdown categories applicable to this machine ({activeMachineModal}). When creating an order for this machine, form dropdowns will show ONLY these selected choices!
                                            </p>
                                        </div>

                                        {categoriesForThisMachine.length === 0 ? (
                                            <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
                                                <p className="text-gray-500 text-sm">No dropdown specifications configured for this product.</p>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                {categoriesForThisMachine.map((cat) => {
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
                                        )}
                                    </div>
                                );
                            })()}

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
