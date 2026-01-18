"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { FaTrash, FaEye, FaPlus, FaTimes, FaEdit } from "react-icons/fa";

export default function ManufacturingOrderPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [orders, setOrders] = useState([]);
    const [pagination, setPagination] = useState({ current: 1, total: 1, totalRecords: 0 });
    const [search, setSearch] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [hasCreatePermission, setHasCreatePermission] = useState(false);
    const [checkingPermission, setCheckingPermission] = useState(true);

    // Form State
    const [formData, setFormData] = useState({
        agentName: "",
        date: new Date().toISOString().split("T")[0],
        orderType: "",
        otherOrderType: "",
        machineName: "",
        otherMachineName: "",
        reqDetails: [],
        otherReqDetail: "",
        quantity: "",
        status: "Pending",
        dispatchDate: "",
    });

    const orderTypeOptions = ["DRY", "MOIST", "Dry & Moist", "Other"];
    const statusOptions = ["Pending", "Processing", "Completed", "Dispatched"];

    const machineOptions = [
        "CHAMPION MODEL",
        "CHAMPION MODEL PRO",
        "SONA MODEL",
        "SONA MODEL (WITH ELEVATOR)",
        "SONA CUM CHAFF CUTTER MODEL",
        "MINI SONA CUM CHAFF CUTTER MODEL",
        "LITTLE TIGER MODEL",
        "HYDRAULIC CHAFF CUTTER MODEL",
        "BIG STRAW BLOWER TRACTOR (CATTLE FEEDER)",
        "MULTI THRESHER CUM",
        "MULTI THRESHER PADDY CUTTER",
        "SUNFLOWER THRESHER",
        "GROUNDNUT THRESHER",
        "MAIZE HULLER",
        "WHEAT DE STONER GRADER VAC - BIG SIZE + MOTOR",
        "WHEAT DE STONER GRADER VAC - BIG SIZE + TRACTOR",
        "WHEAT DE STONER GRADER VAC - MEDIUM SIZE + MOTOR",
        "CHAFF CUTTER",
        "OTHER",
    ];

    const reqDetailsOptions = [
        "WHEEL TYRE 6X16MM",
        "WHEEL TYRE 7X19MM",
        "WHEEL RIM 6X16MM",
        "WHEEL RIM 7X19MM",
        "WHEEL TUBE 6X16MM",
        "WHEEL TUBE 7X19MM",
        "WHEEL HUB",
        "WHEEL CAP",
        "WHEEL BEARING",
        "SIEVE (JAALI)",
        "TOOL BOX",
        "GRILL",
        "CANVAS",
        "PAINT",
        "STICKER",
        "LIGHT",
        "FAN",
        "ROTOR",
        "CUTTER BAR",
        "DRIVE PULLEY",
        "BLADE",
        "OTHER",
    ];

    const quantityOptions = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Other"];

    useEffect(() => {
        checkPermissionAndFetch();
    }, [pagination.current, search]);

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
                const permissions = authData.user.menuPermissions || [];
                setHasCreatePermission(role === "admin" || permissions.includes("Manufacturing.CreateOrder"));
            }

            setCheckingPermission(false);
            await fetchOrders(token);

        } catch (error) {
            console.error("Error initializing page:", error);
            setCheckingPermission(false);
        }
    };

    const fetchOrders = async (token = null) => {
        try {
            setLoading(true);
            const authToken = token || localStorage.getItem("adminToken");

            const params = new URLSearchParams({
                page: pagination.current,
                limit: 10,
                search: search,
            });

            const response = await fetch(`/api/manufacturing/orders?${params}`, {
                headers: {
                    Authorization: `Bearer ${authToken}`,
                },
            });

            const data = await response.json();
            if (data.success) {
                setOrders(data.orders);
                setPagination(data.pagination);
            } else {
                console.error("Failed to fetch orders");
            }
        } catch (error) {
            console.error("Error fetching orders:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleCheckboxChange = (option) => {
        setFormData((prev) => {
            const newReqDetails = prev.reqDetails.includes(option)
                ? prev.reqDetails.filter((item) => item !== option)
                : [...prev.reqDetails, option];
            return { ...prev, reqDetails: newReqDetails };
        });
    };

    const openCreateModal = () => {
        setFormData({
            agentName: "",
            date: new Date().toISOString().split("T")[0],
            orderType: "",
            otherOrderType: "",
            machineName: "",
            otherMachineName: "",
            reqDetails: [],
            otherReqDetail: "",
            quantity: "",
            status: "Pending",
            dispatchDate: "",
        });
        setIsEditing(false);
        setEditingId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (order) => {
        const isOtherOrderType = !orderTypeOptions.includes(order.orderType) && order.orderType !== "Other";
        const isOtherMachine = !machineOptions.includes(order.machineName) && order.machineName !== "OTHER";

        // Filter reqDetails into known vs other
        // Simple logic: if in list keep, else treat as other (simplified for now)

        setFormData({
            agentName: order.agentName || order.name, // Fallback for old records
            date: new Date(order.date).toISOString().split("T")[0],
            orderType: orderTypeOptions.includes(order.orderType) ? order.orderType : "Other",
            otherOrderType: !orderTypeOptions.includes(order.orderType) ? order.orderType : "",
            machineName: machineOptions.includes(order.machineName) ? order.machineName : "Other",
            otherMachineName: !machineOptions.includes(order.machineName) ? order.machineName : "",
            reqDetails: order.reqDetails || [],
            otherReqDetail: "",
            quantity: order.quantity,
            status: order.status || "Pending",
            dispatchDate: order.dispatchDate ? new Date(order.dispatchDate).toISOString().split("T")[0] : "",
        });
        setIsEditing(true);
        setEditingId(order._id);
        setIsModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Finalize data
        const finalOrderType = formData.orderType === "Other" ? formData.otherOrderType : formData.orderType;
        const finalMachineName = formData.machineName === "Other" ? formData.otherMachineName : formData.machineName;

        // For reqDetails, replacing "Other" with the text value if present
        const finalReqDetails = formData.reqDetails.map(d => d === "Other" ? formData.otherReqDetail : d).filter(d => d && d.trim() !== "");

        if (!formData.agentName || !formData.date || !finalOrderType || !finalMachineName || !formData.quantity) {
            Swal.fire("Error", "Please fill in all required fields", "error");
            return;
        }

        if (formData.status === "Dispatched" && !formData.dispatchDate) {
            Swal.fire("Error", "Please provide Dispatch Date for dispatched orders", "error");
            return;
        }

        const payload = {
            agentName: formData.agentName,
            date: formData.date,
            orderType: finalOrderType,
            machineName: finalMachineName,
            reqDetails: finalReqDetails,
            quantity: formData.quantity,
            status: formData.status,
            dispatchDate: formData.status === "Dispatched" ? formData.dispatchDate : undefined,
        }

        try {
            setLoading(true);
            const token = localStorage.getItem("adminToken");
            const url = "/api/manufacturing/orders";
            const method = isEditing ? "PUT" : "POST";

            if (isEditing) {
                payload.id = editingId;
            }

            const response = await fetch(url, {
                method: method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (response.ok && result.success) {
                Swal.fire("Success", `Order ${isEditing ? "updated" : "created"} successfully!`, "success");
                setIsModalOpen(false);
                fetchOrders();
            } else {
                Swal.fire("Error", result.message || `Failed to ${isEditing ? "update" : "create"} order`, "error");
            }
        } catch (error) {
            console.error("Error submitting order:", error);
            Swal.fire("Error", "Something went wrong", "error");
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case "Pending": return "bg-yellow-100 text-yellow-800";
            case "Processing": return "bg-blue-100 text-blue-800";
            case "Completed": return "bg-green-100 text-green-800";
            case "Dispatched": return "bg-purple-100 text-purple-800";
            default: return "bg-gray-100 text-gray-800";
        }
    };

    if (checkingPermission) {
        return (
            <div className="flex justify-center items-center h-screen bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto bg-white rounded-xl shadow-lg p-6">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-800 mb-4 md:mb-0">Manufacturing Orders</h1>

                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <input
                            type="text"
                            placeholder="Search..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="flex-1 md:w-64 p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                        />

                        {hasCreatePermission && (
                            <button
                                onClick={openCreateModal}
                                className="flex items-center gap-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition shadow"
                            >
                                <FaPlus size={14} /> Create Order
                            </button>
                        )}
                    </div>
                </div>

                {/* List View */}
                {loading && !isModalOpen ? (
                    <div className="text-center py-10">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600 mx-auto"></div>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                        <p className="mb-2">No orders found</p>
                        {hasCreatePermission && (
                            <p className="text-sm">Click "Create Order" to get started.</p>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-100 text-gray-600 text-sm uppercase font-semibold">
                                    <th className="p-4 border-b">Date</th>
                                    <th className="p-4 border-b">Agent Name</th>
                                    <th className="p-4 border-b">Type</th>
                                    <th className="p-4 border-b">Machine</th>
                                    <th className="p-4 border-b text-center">Qty</th>
                                    <th className="p-4 border-b">Status</th>
                                    <th className="p-4 border-b">Dispatch Date</th>
                                    <th className="p-4 border-b">Action</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm">
                                {orders.map((order) => (
                                    <tr key={order._id} className="hover:bg-purple-50 border-b last:border-0 transition-colors">
                                        <td className="p-4 text-gray-600 font-medium whitespace-nowrap">
                                            {new Date(order.date).toLocaleDateString()}
                                        </td>
                                        <td className="p-4">
                                            <span className="font-bold text-gray-800">{order.agentName || order.name}</span>
                                        </td>
                                        <td className="p-4">
                                            <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold border border-blue-100">{order.orderType}</span>
                                        </td>
                                        <td className="p-4 text-purple-700 font-medium">{order.machineName}</td>
                                        <td className="p-4 text-center">
                                            <span className="bg-gray-200 px-2 py-1 rounded text-xs font-bold">{order.quantity}</span>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status || 'Pending')}`}>
                                                {order.status || 'Pending'}
                                            </span>
                                        </td>
                                        <td className="p-4 text-gray-600 whitespace-nowrap">
                                            {order.dispatchDate ? new Date(order.dispatchDate).toLocaleDateString() : "-"}
                                        </td>
                                        <td className="p-4">
                                            <button
                                                onClick={() => openEditModal(order)}
                                                className="text-purple-600 hover:text-purple-800 transition p-2 hover:bg-purple-100 rounded-full"
                                                title="Edit"
                                            >
                                                <FaEdit />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {pagination.total > 1 && (
                    <div className="flex justify-center gap-2 mt-6">
                        <button
                            onClick={() => setPagination((prev) => ({ ...prev, current: prev.current - 1 }))}
                            disabled={pagination.current === 1}
                            className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50 hover:bg-gray-300 transition"
                        >
                            Prev
                        </button>
                        <span className="px-3 py-1 text-gray-600">
                            Page {pagination.current} of {pagination.total}
                        </span>
                        <button
                            onClick={() => setPagination((prev) => ({ ...prev, current: prev.current + 1 }))}
                            disabled={pagination.current === pagination.total}
                            className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50 hover:bg-gray-300 transition"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>

            {/* CREATE/EDIT ORDER MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative animate-fadeIn custom-scrollbar">

                        {/* Modal Header */}
                        <div className="sticky top-0 bg-purple-700 z-10 px-8 py-5 border-b flex justify-between items-center text-white rounded-t-xl">
                            <div>
                                <h2 className="text-2xl font-bold">{isEditing ? "Update Order Status" : "New Manufacturing Order"}</h2>
                                <p className="text-sm opacity-90">{isEditing ? "Update status and details below." : "Please fill out the details accurately."}</p>
                            </div>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="text-white hover:text-red-200 transition p-2 rounded-full hover:bg-white/20"
                            >
                                <FaTimes size={24} />
                            </button>
                        </div>

                        {/* Modal Body (Form) */}
                        <div className="p-8 bg-gray-50">
                            <form onSubmit={handleSubmit} className="space-y-6">

                                {/* Status Selection (Only if Editing) */}
                                {isEditing && (
                                    <div className="bg-orange-50 p-5 rounded-lg border border-orange-200 shadow-sm animate-pulse-once">
                                        <label className="block text-sm font-bold text-orange-800 mb-2">
                                            UPDATE STATUS <span className="text-red-500">*</span>
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                            {statusOptions.map((status) => (
                                                <label key={status} className={`flex-1 min-w-[100px] cursor-pointer text-center p-2 rounded border transition ${formData.status === status ? 'bg-orange-600 text-white border-orange-600' : 'bg-white text-gray-600 border-gray-300 hover:border-orange-400'}`}>
                                                    <input
                                                        type="radio"
                                                        name="status"
                                                        value={status}
                                                        checked={formData.status === status}
                                                        onChange={handleInputChange}
                                                        className="hidden"
                                                    />
                                                    <span className="font-semibold text-sm">{status}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* AGENT NAME */}
                                <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        AGENT NAME <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="agentName"
                                        value={formData.agentName}
                                        onChange={handleInputChange}
                                        disabled={isEditing} // Disable editing details if only status update allowed
                                        className={`w-full border-b-2 border-gray-200 focus:border-purple-500 outline-none py-2 transition-colors bg-transparent placeholder-gray-400 ${isEditing ? 'text-gray-500 cursor-not-allowed' : ''}`}
                                        placeholder="Enter Agent Name"
                                        required
                                    />
                                </div>

                                {/* DATE */}
                                <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        DATE <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        name="date"
                                        value={formData.date}
                                        onChange={handleInputChange}
                                        disabled={isEditing}
                                        className={`w-full border-b-2 border-gray-200 focus:border-purple-500 outline-none py-2 transition-colors bg-transparent ${isEditing ? 'text-gray-500 cursor-not-allowed' : ''}`}
                                        required
                                    />
                                </div>

                                {/* ORDER TYPE */}
                                <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition">
                                    <label className="block text-sm font-bold text-gray-700 mb-4">
                                        ORDER TYPE <span className="text-red-500">*</span>
                                    </label>
                                    <div className="space-y-3">
                                        {orderTypeOptions.map((option) => (
                                            <div key={option} className="flex items-center">
                                                <label className={`flex items-center space-x-3 cursor-pointer group flex-1 ${isEditing ? 'pointer-events-none opacity-60' : ''}`}>
                                                    <div className="relative flex items-center justify-center w-5 h-5">
                                                        <input
                                                            type="radio"
                                                            name="orderType"
                                                            value={option}
                                                            checked={formData.orderType === option}
                                                            onChange={handleInputChange}
                                                            disabled={isEditing}
                                                            className="peer appearance-none w-5 h-5 border-2 border-gray-300 rounded-full checked:border-purple-600 checked:before:bg-purple-600 checked:before:w-2.5 checked:before:h-2.5 checked:before:rounded-full checked:before:absolute focus:ring-0 transition-all"
                                                        />
                                                    </div>
                                                    <span className="text-gray-700 text-sm font-medium group-hover:text-purple-700 transition">{option}</span>
                                                </label>
                                                {option === "Other" && formData.orderType === "Other" && (
                                                    <input
                                                        type="text"
                                                        name="otherOrderType"
                                                        value={formData.otherOrderType}
                                                        onChange={handleInputChange}
                                                        disabled={isEditing}
                                                        placeholder="Type here..."
                                                        className="ml-2 border-b border-gray-300 focus:border-purple-500 outline-none py-1 text-sm flex-1 disabled:bg-transparent"
                                                    />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>


                                {/* MACHINE NAME */}
                                <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition">
                                    <label className="block text-sm font-bold text-gray-700 mb-4">
                                        MACHINE NAME <span className="text-red-500">*</span>
                                    </label>
                                    <div className="space-y-3">
                                        {machineOptions.map((option) => (
                                            <div key={option} className="flex items-center">
                                                <label className={`flex items-center space-x-3 cursor-pointer group flex-1 ${isEditing ? 'pointer-events-none opacity-60' : ''}`}>
                                                    <div className="relative flex items-center justify-center w-5 h-5">
                                                        <input
                                                            type="radio"
                                                            name="machineName"
                                                            value={option}
                                                            checked={formData.machineName === option}
                                                            onChange={handleInputChange}
                                                            disabled={isEditing}
                                                            className="peer appearance-none w-5 h-5 border-2 border-gray-300 rounded-full checked:border-purple-600 checked:before:bg-purple-600 checked:before:w-2.5 checked:before:h-2.5 checked:before:rounded-full checked:before:absolute focus:ring-0 transition-all"
                                                        />
                                                    </div>
                                                    <span className="text-gray-700 text-sm leading-tight group-hover:text-purple-700 transition">{option}</span>
                                                </label>
                                                {option === "Other" && formData.machineName === "Other" && (
                                                    <input
                                                        type="text"
                                                        name="otherMachineName"
                                                        value={formData.otherMachineName}
                                                        onChange={handleInputChange}
                                                        disabled={isEditing}
                                                        placeholder="Type here..."
                                                        className="ml-2 border-b border-gray-300 focus:border-purple-500 outline-none py-1 text-sm flex-1 disabled:bg-transparent"
                                                    />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* REQ DETAILS */}
                                <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition">
                                    <label className="block text-sm font-bold text-gray-700 mb-4">
                                        REQUIRED DETAIL (Multiple Selection)
                                    </label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {reqDetailsOptions.map((option) => (
                                            <div key={option} className={`flex items-start p-2 rounded transition ${formData.reqDetails.includes(option) ? 'bg-purple-50' : 'hover:bg-gray-50'} ${isEditing ? 'opacity-60 pointer-events-none' : ''}`}>
                                                <label className="flex items-start space-x-3 cursor-pointer w-full">
                                                    <div className="flex items-center h-5 mt-0.5">
                                                        <input
                                                            type="checkbox"
                                                            checked={formData.reqDetails.includes(option)}
                                                            onChange={() => handleCheckboxChange(option)}
                                                            disabled={isEditing}
                                                            className="w-4 h-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                                                        />
                                                    </div>
                                                    <span className="text-gray-700 text-sm leading-tight flex-1">{option}</span>
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* QTY */}
                                <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        QTY <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        name="quantity"
                                        value={formData.quantity}
                                        onChange={handleInputChange}
                                        disabled={isEditing}
                                        min="1"
                                        className={`w-full border-b-2 border-gray-200 focus:border-purple-500 outline-none py-2 transition-colors bg-transparent ${isEditing ? 'text-gray-500 cursor-not-allowed' : ''}`}
                                        placeholder="Enter Quantity"
                                        required
                                    />
                                </div>

                                {/* DISPATCH DATE (Shown only if status is Dispatched) */}
                                {formData.status === "Dispatched" && (
                                    <div className="bg-white p-5 rounded-lg border-2 border-purple-500 shadow-md animate-fadeIn">
                                        <label className="block text-sm font-bold text-purple-700 mb-2">
                                            DISPATCH DATE <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="date"
                                            name="dispatchDate"
                                            value={formData.dispatchDate}
                                            onChange={handleInputChange}
                                            className="w-full border-b-2 border-gray-300 focus:border-purple-500 outline-none py-2 transition-colors bg-transparent font-medium"
                                            required
                                        />
                                    </div>
                                )}

                                {/* Modal Footer */}
                                <div className="flex justify-end gap-4 pt-6 mt-4 border-t">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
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
                                        {loading ? (isEditing ? "Updating..." : "Creating...") : (isEditing ? "Update Status" : "Submit Order")}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}


        </div>
    );
}
