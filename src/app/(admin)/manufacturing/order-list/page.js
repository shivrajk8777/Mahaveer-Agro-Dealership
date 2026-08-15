"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { FaPlus, FaEye, FaTimes, FaCheck, FaEdit } from "react-icons/fa";

export default function ManufacturingOrderListPage() {
    const router = useRouter();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [newStatus, setNewStatus] = useState("");
    const [dispatchDate, setDispatchDate] = useState("");
    const [userPermissions, setUserPermissions] = useState([]);
    const [userRole, setUserRole] = useState("");

    const [machinePresets, setMachinePresets] = useState({});

    useEffect(() => {
        fetchUserPermissions();
        fetchOrders();
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const token = localStorage.getItem("adminToken");
            if (!token) return;
            const res = await fetch("/api/manufacturing/settings", {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (data.success && data.settings) {
                const presetObj = data.settings.find((s) => s.settingType === "machinePresets");
                if (presetObj && presetObj.machineSpecs) {
                    setMachinePresets(presetObj.machineSpecs);
                }
            }
        } catch (err) {
            console.error("Error fetching settings for presets:", err);
        }
    };

    const getGroupedMachines = (order) => {
        if (!order || !order.machines || order.machines.length === 0) {
            if (order && order.machineName) {
                return [{
                    machineName: order.machineName,
                    quantity: order.quantity || 1,
                    image: order.image || ""
                }];
            }
            return [];
        }

        const map = new Map();
        order.machines.forEach((m) => {
            const name = m.machineName || "Machine";
            if (map.has(name)) {
                const existing = map.get(name);
                existing.quantity = (Number(existing.quantity) || 0) + (Number(m.quantity) || 0);
                if (!existing.image && m.image) existing.image = m.image;
            } else {
                map.set(name, {
                    ...m,
                    machineName: name,
                    quantity: Number(m.quantity) || 0,
                });
            }
        });
        return Array.from(map.values());
    };

    const getMachineImage = (machine) => {
        if (!machine) return "";
        if (machine.image) return machine.image;
        if (machine.machineName && machinePresets[machine.machineName]?.image) {
            return machinePresets[machine.machineName].image;
        }
        return "";
    };

    const fetchUserPermissions = async () => {
        try {
            const token = localStorage.getItem("adminToken");
            if (!token) return;
            const res = await fetch("/api/auth", {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (data.success) {
                // For employees, permissions are in menuPermissions
                // For admin/others, logic might differ but usually admin has all access.
                // We'll normalize to a list of permission strings.

                let permissions = [];
                if (data.user.role === 'employee') {
                    permissions = data.user.menuPermissions || [];
                } else if (data.user.role === 'admin') {
                    // Admin effectively has all permissions
                    permissions = ["Manufacturing.CreateOrder", "Manufacturing.OrderList", "Manufacturing.Settings"];
                } else {
                    // Other roles logic if needed, utilizing what's returned
                    permissions = data.user.menuPermissions || []; // if available
                }
                setUserPermissions(permissions);
                setUserRole(data.user.role);
            }
        } catch (error) {
            console.error("Error fetching permissions:", error);
        }
    };

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("adminToken");
            const response = await fetch(`/api/manufacturing/orders?search=${searchTerm}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            const data = await response.json();
            if (data.success) {
                setOrders(data.orders);
            }
        } catch (error) {
            console.error("Error fetching orders:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = (order) => {
        setSelectedOrder(order);
        setShowDetailsModal(true);
    };

    const handleUpdateStatus = (order) => {
        setSelectedOrder(order);
        setNewStatus(order.status);
        setDispatchDate(order.dispatchDate ? order.dispatchDate.split("T")[0] : "");
        setShowStatusModal(true);
    };

    const handleAcceptOrder = async (order) => {
        try {
            const result = await Swal.fire({
                title: 'Accept Order?',
                text: "Status will be changed to 'Accepted'.",
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Yes, accept it!'
            });

            if (result.isConfirmed) {
                const token = localStorage.getItem("adminToken");
                const response = await fetch("/api/manufacturing/orders", {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        id: order._id,
                        action: 'accept'
                    }),
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    Swal.fire("Accepted!", "Order has been accepted.", "success");
                    fetchOrders();
                } else {
                    Swal.fire("Error", data.message || "Failed to accept order", "error");
                }
            }
        } catch (error) {
            console.error("Error accepting order:", error);
            Swal.fire("Error", "Something went wrong", "error");
        }
    };

    const handleEditOrder = (order) => {
        router.push(`/manufacturing/edit-order/${order._id}`);
    };

    const submitStatusUpdate = async () => {
        if (!newStatus) {
            Swal.fire("Error", "Please select a status", "error");
            return;
        }

        if (newStatus === "Dispatched" && !dispatchDate) {
            Swal.fire("Error", "Please select a dispatch date", "error");
            return;
        }

        try {
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/orders", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    id: selectedOrder._id,
                    status: newStatus,
                    dispatchDate: newStatus === "Dispatched" ? dispatchDate : undefined,
                }),
            });

            const result = await response.json();
            if (response.ok && result.success) {
                Swal.fire("Success", "Status updated successfully!", "success");
                setShowStatusModal(false);
                fetchOrders();
            } else {
                Swal.fire("Error", result.message || "Failed to update status", "error");
            }
        } catch (error) {
            console.error("Error updating status:", error);
            Swal.fire("Error", "Something went wrong", "error");
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case "Pending":
                return "bg-yellow-100 text-yellow-800";
            case "Accepted":
                return "bg-indigo-100 text-indigo-800";
            case "Processing":
                return "bg-blue-100 text-blue-800";
            case "Completed":
                return "bg-green-100 text-green-800";
            case "Dispatched":
                return "bg-purple-100 text-purple-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    const getTotalMachines = (order) => {
        if (order.machines && order.machines.length > 0) {
            return order.machines.length;
        }
        return 1;
    };

    const getTotalQuantity = (order) => {
        if (order.machines && order.machines.length > 0) {
            return order.machines.reduce((total, machine) => total + (machine.quantity || 0), 0);
        }
        return order.quantity || 0;
    };

    // Permission Check Helpers
    const canCreate = userRole === 'admin' || userPermissions.includes("Manufacturing.CreateOrder");
    // const canList = userRole === 'admin' || userPermissions.includes("Manufacturing.OrderList"); // Implied if on page

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                    <div className="flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Manufacturing Orders</h1>
                            <p className="text-gray-600 mt-2">View and manage all manufacturing orders</p>
                        </div>
                        {canCreate && (
                            <button
                                onClick={() => router.push("/manufacturing/create-order")}
                                className="px-6 py-3 bg-purple-600 text-white rounded-lg shadow-lg hover:bg-purple-700 transition flex items-center gap-2 font-semibold"
                            >
                                <FaPlus /> Create New Order
                            </button>
                        )}
                    </div>

                    {/* Search Bar */}
                    <div className="mt-4">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyPress={(e) => e.key === "Enter" && fetchOrders()}
                            placeholder="Search by agent, sales person, or machine name..."
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                        />
                        <button
                            onClick={fetchOrders}
                            className="mt-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
                        >
                            Search
                        </button>
                    </div>
                </div>

                {/* Orders Table */}
                {loading ? (
                    <div className="flex justify-center items-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                        <p className="text-gray-500 text-lg">No orders found</p>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gradient-to-r from-purple-100 to-blue-100">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Date</th>
                                        <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Agent/Sales Person</th>
                                        <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Machines</th>
                                        <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Total Qty</th>
                                        <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Status</th>
                                        <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {orders.map((order) => (
                                        <tr key={order._id} className="hover:bg-gray-50 transition">
                                            <td className="px-4 py-4 text-sm text-gray-800">
                                                {new Date(order.date).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-4 text-sm font-semibold text-gray-800">
                                                {order.salesPersonName || order.agentName}
                                            </td>
                                             <td className="px-4 py-4 text-sm text-gray-800">
                                                <div className="flex flex-col gap-2">
                                                    {(() => {
                                                        const grouped = getGroupedMachines(order);
                                                        if (grouped.length === 0) return <span>-</span>;
                                                        return grouped.map((machine, idx) => {
                                                            const img = getMachineImage(machine);
                                                            return (
                                                                <div key={idx} className="flex items-center gap-2">
                                                                    {img ? (
                                                                        <img
                                                                            src={img}
                                                                            alt={machine.machineName}
                                                                            className="w-9 h-9 rounded-lg border border-purple-200 object-cover shadow-sm flex-shrink-0"
                                                                        />
                                                                    ) : (
                                                                        <div className="w-9 h-9 rounded-lg border border-gray-200 bg-gray-100 flex items-center justify-center text-[10px] text-gray-400 font-medium flex-shrink-0">
                                                                            No Img
                                                                        </div>
                                                                    )}
                                                                    <div>
                                                                        <span className="font-semibold text-gray-800 text-xs block">
                                                                            {machine.machineName || "Machine"}
                                                                        </span>
                                                                        <span className="text-[11px] text-gray-500 font-medium">
                                                                            Qty: {machine.quantity}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        });
                                                    })()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-sm text-gray-800">
                                                {getTotalQuantity(order)}
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)}`}>
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleViewDetails(order)}
                                                        className="px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition font-semibold flex items-center gap-1"
                                                    >
                                                        <FaEye /> View
                                                    </button>

                                                    {!order.isOrderAccepted ? (
                                                        <>
                                                            {/* Accept Button: Strict rule - If user has Create permission, they DO NOT see Accept button. */}
                                                            {!canCreate && (
                                                                <button
                                                                    onClick={() => handleAcceptOrder(order)}
                                                                    className="px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-1"
                                                                >
                                                                    <FaCheck /> Accept
                                                                </button>
                                                            )}

                                                            {/* Edit Button: Show if has CreateOrder permission */}
                                                            {(canCreate) && (
                                                                <button
                                                                    onClick={() => handleEditOrder(order)}
                                                                    className="px-3 py-1.5 bg-orange-500 text-white text-xs rounded-lg hover:bg-orange-600 transition font-semibold flex items-center gap-1"
                                                                >
                                                                    <FaEdit /> Edit
                                                                </button>
                                                            )}
                                                        </>
                                                    ) : (
                                                        // Update Status Button: Show if order is Accepted and logic says "both can update status"
                                                        <button
                                                            onClick={() => handleUpdateStatus(order)}
                                                            className="px-3 py-1.5 bg-purple-600 text-white text-xs rounded-lg hover:bg-purple-700 transition font-semibold"
                                                        >
                                                            Update Status
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Details Modal */}
            {showDetailsModal && selectedOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-t-xl flex justify-between items-center z-10">
                            <div>
                                <h2 className="text-2xl font-bold">Order Details</h2>
                                <p className="text-purple-100 text-sm mt-1">
                                    Order Date: {new Date(selectedOrder.date).toLocaleDateString()}
                                </p>
                            </div>
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition"
                            >
                                <FaTimes size={24} />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6 space-y-6">
                            {/* Basic Details */}
                            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                                <h3 className="text-md font-bold text-purple-700 mb-3 pb-2 border-b border-purple-200">
                                    Basic Details
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <p className="text-xs text-gray-600 font-semibold">Agent Name</p>
                                        <p className="text-sm font-bold text-gray-800">{selectedOrder.agentName || "-"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-600 font-semibold">Sales Person</p>
                                        <p className="text-sm font-bold text-gray-800">{selectedOrder.salesPersonName || "-"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-600 font-semibold">Contact</p>
                                        <p className="text-sm font-bold text-gray-800">{selectedOrder.contactNumber || "-"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-600 font-semibold">Customer</p>
                                        <p className="text-sm font-bold text-gray-800">{selectedOrder.customerDetail || "-"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-600 font-semibold">Status</p>
                                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(selectedOrder.status)}`}>
                                            {selectedOrder.status}
                                        </span>
                                    </div>
                                    {selectedOrder.dispatchDate && (
                                        <div>
                                            <p className="text-xs text-gray-600 font-semibold">Dispatch Date</p>
                                            <p className="text-sm font-bold text-gray-800">
                                                {new Date(selectedOrder.dispatchDate).toLocaleDateString()}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Machines */}
                            <div>
                                <h3 className="text-md font-bold text-blue-700 mb-3 pb-2 border-b border-blue-200">
                                    Machines ({getTotalMachines(selectedOrder)})
                                </h3>
                                <div className="space-y-4">
                                    {selectedOrder.machines && selectedOrder.machines.length > 0 ? (
                                        selectedOrder.machines.map((machine, index) => {
                                            const img = getMachineImage(machine);
                                            return (
                                                <div key={index} className="bg-white p-4 rounded-lg shadow border border-blue-200">
                                                    <div className="flex items-center justify-between border-b pb-2 mb-3">
                                                        <h4 className="font-bold text-blue-600">Machine #{index + 1}</h4>
                                                        {img && (
                                                            <div className="flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                                                                <img
                                                                    src={img}
                                                                    alt={machine.machineName}
                                                                    className="w-10 h-10 rounded-md border border-blue-300 object-cover"
                                                                />
                                                                <span className="text-xs font-bold text-blue-800">{machine.machineName}</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Machine Details */}
                                                    <div className="bg-green-50 p-3 rounded-lg mb-3">
                                                        <p className="text-xs font-bold text-green-700 mb-2">Machine Details</p>
                                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                                            <div>
                                                                <p className="text-xs text-gray-600">Name</p>
                                                                <p className="font-semibold">{machine.machineName}</p>
                                                            </div>
                                                        <div>
                                                            <p className="text-xs text-gray-600">Input Type</p>
                                                            <p className="font-semibold">{machine.inputType || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-gray-600">Crop Name</p>
                                                            <p className="font-semibold">{machine.cropName || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-gray-600">Quantity</p>
                                                            <p className="font-semibold">{machine.quantity}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-gray-600">Output Size</p>
                                                            <p className="font-semibold">{machine.outputSize || "-"}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Technical Specs */}
                                                <div className="bg-orange-50 p-3 rounded-lg mb-3">
                                                    <p className="text-xs font-bold text-orange-700 mb-2">Technical Specifications</p>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                                                        <div>
                                                            <p className="text-gray-600">Drive Type</p>
                                                            <p className="font-semibold">{machine.driveType || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Power (HP)</p>
                                                            <p className="font-semibold">{machine.powerHP || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Wheel Size</p>
                                                            <p className="font-semibold">{machine.wheelSize || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Blade Size</p>
                                                            <p className="font-semibold">{machine.bladeSize || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Blade Units</p>
                                                            <p className="font-semibold">{machine.bladeUnits || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Joint</p>
                                                            <p className="font-semibold">{machine.joint || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Tyre</p>
                                                            <p className="font-semibold">{machine.tyre || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Conveyor</p>
                                                            <p className="font-semibold">{machine.conveyorLength || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Boom Height</p>
                                                            <p className="font-semibold">{machine.boomHeight || "-"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-gray-600">Bucket Size</p>
                                                            <p className="font-semibold">{machine.bucketSize || "-"}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Customization */}
                                                {machine.customization && (
                                                    <div className="mb-2">
                                                        <p className="text-xs text-gray-600 font-semibold">Customization</p>
                                                        <p className="text-sm bg-gray-50 p-2 rounded">{machine.customization}</p>
                                                    </div>
                                                )}

                                                {/* Accessories */}
                                                {machine.accessories && machine.accessories.length > 0 && (
                                                    <div>
                                                        <p className="text-xs text-gray-600 font-semibold mb-1">Accessories</p>
                                                        <div className="flex flex-wrap gap-2">
                                                            {machine.accessories.map((acc, i) => (
                                                                <span
                                                                    key={i}
                                                                    className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold"
                                                                >
                                                                    {acc.name} (x{acc.quantity})
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                ) : (
                                        // Legacy single machine display
                                        <div className="bg-white p-4 rounded-lg shadow border border-blue-200">
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                                <div>
                                                    <p className="text-xs text-gray-600">Name</p>
                                                    <p className="font-semibold">{selectedOrder.machineName}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-600">Type</p>
                                                    <p className="font-semibold">{selectedOrder.inputType || selectedOrder.orderType || "-"}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-600">Quantity</p>
                                                    <p className="font-semibold">{selectedOrder.quantity}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-600">Drive Type</p>
                                                    <p className="font-semibold">{selectedOrder.driveType || "-"}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="sticky bottom-0 bg-gray-100 p-4 rounded-b-xl flex justify-end">
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition font-semibold"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Status Update Modal */}
            {showStatusModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">Update Order Status</h2>

                        <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                            <select
                                value={newStatus}
                                onChange={(e) => setNewStatus(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                {/* Only show relevant statuses. If Accepted, maybe don't show Pending? */}
                                <option value="Pending">Pending</option>
                                <option value="Accepted">Accepted</option>
                                <option value="Processing">Processing</option>
                                <option value="Completed">Completed</option>
                                <option value="Dispatched">Dispatched</option>
                            </select>
                        </div>

                        {newStatus === "Dispatched" && (
                            <div className="mb-4">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Dispatch Date</label>
                                <input
                                    type="date"
                                    value={dispatchDate}
                                    onChange={(e) => setDispatchDate(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                />
                            </div>
                        )}

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowStatusModal(false)}
                                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={submitStatusUpdate}
                                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-semibold"
                            >
                                Update
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
