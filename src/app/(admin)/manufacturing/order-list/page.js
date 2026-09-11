"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { FaPlus, FaEye, FaTimes, FaCheck, FaEdit, FaCalendarAlt, FaBan, FaFileExcel, FaFilter, FaUndo, FaSearch } from "react-icons/fa";
import * as XLSX from "xlsx";
import { getProductFieldsConfig } from "@/utils/productOptionsMapping";

export default function ManufacturingOrderListPage() {
    const router = useRouter();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [dateFilter, setDateFilter] = useState("all");
    const [customStartDate, setCustomStartDate] = useState("");
    const [customEndDate, setCustomEndDate] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Status Modal State
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [newStatus, setNewStatus] = useState("");
    const [dispatchDate, setDispatchDate] = useState("");
    const [expectedCompletionDate, setExpectedCompletionDate] = useState("");

    // Accept Order Modal State
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [acceptingOrder, setAcceptingOrder] = useState(null);
    const [acceptanceRemarks, setAcceptanceRemarks] = useState("");
    const [isSubmittingAccept, setIsSubmittingAccept] = useState(false);

    const [userPermissions, setUserPermissions] = useState([]);
    const [userRole, setUserRole] = useState("");
    const [userRoleName, setUserRoleName] = useState("");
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
                let permissions = [];
                const role = data.user.role || data.user.userType || "";
                const roleName = data.user.roleName || "";

                if (role === 'employee') {
                    permissions = data.user.menuPermissions || [];
                } else if (role === 'admin') {
                    permissions = ["Manufacturing.CreateOrder", "Manufacturing.OrderList", "Manufacturing.Settings", "Manufacturing.AcceptOrder"];
                } else {
                    permissions = data.user.menuPermissions || [];
                }
                setUserPermissions(permissions);
                setUserRole(role);
                setUserRoleName(roleName);
            }
        } catch (error) {
            console.error("Error fetching permissions:", error);
        }
    };

    const fetchOrders = async (overrideParams = {}) => {
        try {
            setLoading(true);
            setCurrentPage(1);
            const token = localStorage.getItem("adminToken");

            const activeSearch = overrideParams.search !== undefined ? overrideParams.search : searchTerm;
            const activeDateFilter = overrideParams.dateFilter !== undefined ? overrideParams.dateFilter : dateFilter;
            const activeStartDate = overrideParams.startDate !== undefined ? overrideParams.startDate : customStartDate;
            const activeEndDate = overrideParams.endDate !== undefined ? overrideParams.endDate : customEndDate;
            const activeStatusFilter = overrideParams.statusFilter !== undefined ? overrideParams.statusFilter : statusFilter;

            const params = new URLSearchParams();
            if (activeSearch) params.append("search", activeSearch);
            if (activeDateFilter && activeDateFilter !== "all") params.append("dateFilter", activeDateFilter);
            if (activeDateFilter === "custom") {
                if (activeStartDate) params.append("startDate", activeStartDate);
                if (activeEndDate) params.append("endDate", activeEndDate);
            }
            if (activeStatusFilter && activeStatusFilter !== "all") params.append("status", activeStatusFilter);

            const response = await fetch(`/api/manufacturing/orders?${params.toString()}`, {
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

    const handleDateFilterChange = (val) => {
        setDateFilter(val);
        if (val !== "custom") {
            fetchOrders({ dateFilter: val });
        }
    };

    const handleStatusFilterChange = (val) => {
        setStatusFilter(val);
        fetchOrders({ statusFilter: val });
    };

    const handleResetFilters = () => {
        setSearchTerm("");
        setDateFilter("all");
        setCustomStartDate("");
        setCustomEndDate("");
        setStatusFilter("all");
        fetchOrders({ search: "", dateFilter: "all", startDate: "", endDate: "", statusFilter: "all" });
    };

    const handleViewDetails = (order) => {
        setSelectedOrder(order);
        setShowDetailsModal(true);
    };

    const handleUpdateStatus = (order) => {
        setSelectedOrder(order);
        setNewStatus(order.status);
        setDispatchDate(order.dispatchDate ? order.dispatchDate.split("T")[0] : "");
        setExpectedCompletionDate(order.expectedCompletionDate ? order.expectedCompletionDate.split("T")[0] : "");
        setShowStatusModal(true);
    };

    const handleOpenAcceptModal = (order) => {
        setAcceptingOrder(order);
        setExpectedCompletionDate(order.expectedCompletionDate ? order.expectedCompletionDate.split("T")[0] : "");
        setAcceptanceRemarks(order.acceptanceRemarks || "");
        setShowAcceptModal(true);
    };

    const submitAcceptOrder = async () => {
        if (!expectedCompletionDate) {
            Swal.fire("Error", "Please select an expected completion date (order kab tak complete hoga)", "error");
            return;
        }

        try {
            setIsSubmittingAccept(true);
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/orders", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    id: acceptingOrder._id,
                    action: 'accept',
                    expectedCompletionDate,
                    acceptanceRemarks
                }),
            });

            const data = await response.json();
            if (response.ok && data.success) {
                Swal.fire("Accepted!", "Order has been accepted with expected completion date.", "success");
                setShowAcceptModal(false);
                setAcceptingOrder(null);
                fetchOrders();
            } else {
                Swal.fire("Error", data.message || "Failed to accept order", "error");
            }
        } catch (error) {
            console.error("Error accepting order:", error);
            Swal.fire("Error", "Something went wrong", "error");
        } finally {
            setIsSubmittingAccept(false);
        }
    };

    const handleEditOrder = (order) => {
        router.push(`/manufacturing/edit-order/${order._id}`);
    };

    const handleCancelOrder = async (order) => {
        const result = await Swal.fire({
            title: "Cancel Order?",
            text: `Are you sure you want to cancel this order (${order.salesPersonName || order.agentName})?`,
            icon: "warning",
            input: "text",
            inputPlaceholder: "Reason for cancellation (optional)",
            showCancelButton: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
            confirmButtonText: "Yes, Cancel Order",
            cancelButtonText: "No, Keep Order",
        });

        if (!result.isConfirmed) return;

        try {
            const token = localStorage.getItem("adminToken");
            const response = await fetch("/api/manufacturing/orders", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    id: order._id,
                    action: "cancel",
                    cancelReason: result.value || "",
                }),
            });

            const data = await response.json();
            if (response.ok && data.success) {
                Swal.fire("Cancelled!", "Order has been cancelled.", "success");
                fetchOrders();
            } else {
                Swal.fire("Error", data.error || data.message || "Failed to cancel order", "error");
            }
        } catch (error) {
            console.error("Error cancelling order:", error);
            Swal.fire("Error", "Something went wrong", "error");
        }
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
                    expectedCompletionDate: expectedCompletionDate || undefined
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
            case "Cancelled":
                return "bg-red-100 text-red-800 border border-red-200";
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

    const canCreate = userRole === 'admin' || userPermissions.includes("Manufacturing.CreateOrder");
    const isManager =
        userRole === 'manager' ||
        userRole === 'subadmin' ||
        (userRoleName && userRoleName.toLowerCase().includes('manager'));

    // Manufacturing User (Plant / Manager / Admin)
    const isManufacturingUser =
        userRole === 'admin' ||
        userRole === 'manufacturing_plant' ||
        userRole === 'manager' ||
        userRole === 'subadmin' ||
        (userRoleName && (
            userRoleName.toLowerCase().includes('manufacturing') ||
            userRoleName.toLowerCase().includes('plant')
        )) ||
        userPermissions.includes("Manufacturing.AcceptOrder") ||
        userPermissions.includes("Manufacturing.Settings");

    const totalItems = orders.length;
    const totalPages = Math.ceil(
        totalItems / (itemsPerPage === "all" ? totalItems || 1 : Number(itemsPerPage))
    );
    const paginatedOrders =
        itemsPerPage === "all"
            ? orders
            : orders.slice(
                (currentPage - 1) * Number(itemsPerPage),
                currentPage * Number(itemsPerPage)
            );

    const exportToExcel = () => {
        if (!orders || orders.length === 0) {
            Swal.fire("Info", "No manufacturing orders available to export", "info");
            return;
        }

        const exportData = orders.map((order, index) => {
            const groupedMachines = getGroupedMachines(order);
            let machinesStr = "";
            if (order.machines && order.machines.length > 0) {
                machinesStr = order.machines.map((m) => {
                    const accStr = m.accessories && m.accessories.length > 0
                        ? ` | Accessories: ${m.accessories.map(a => `${a.name}(x${a.quantity})`).join(", ")}`
                        : "";
                    const custStr = m.customization ? ` | Customization: ${m.customization}` : "";
                    const driveStr = m.driveType ? ` | Drive: ${m.driveType}` : "";
                    const powerStr = m.powerHP ? ` | Power: ${m.powerHP} HP` : "";
                    return `${m.machineName || 'Machine'} (Qty: ${m.quantity || 1}${driveStr}${powerStr}${custStr}${accStr})`;
                }).join("; ");
            } else if (groupedMachines.length > 0) {
                machinesStr = groupedMachines.map(m => `${m.machineName || 'Machine'} (Qty: ${m.quantity || 1})`).join("; ");
            } else {
                machinesStr = order.machineName ? `${order.machineName} (Qty: ${order.quantity || 1})` : "-";
            }

            return {
                "S.No": index + 1,
                "Order Date": order.date ? new Date(order.date).toLocaleDateString('en-IN') : "-",
                "Agent Name": order.agentName || "-",
                "Sales Person": order.salesPersonName || "-",
                "Contact Number": order.contactNumber || "-",
                "Customer Detail": order.customerDetail || "-",
                "Machines": machinesStr,
                "Total Quantity": getTotalQuantity(order),
                "Status": order.status || "Pending",
                "Target Completion Date": order.expectedCompletionDate ? new Date(order.expectedCompletionDate).toLocaleDateString('en-IN') : "-",
                "Accepted On": order.acceptedAt ? new Date(order.acceptedAt).toLocaleDateString('en-IN') : "-",
                "Acceptance Remarks": order.acceptanceRemarks || "-",
                "Dispatch Date": order.dispatchDate ? new Date(order.dispatchDate).toLocaleDateString('en-IN') : "-",
                "Cancelled On": order.cancelledAt ? new Date(order.cancelledAt).toLocaleDateString('en-IN') : "-",
                "Cancel Reason": order.cancelReason || "-",
            };
        });

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Manufacturing Orders");

        // Auto column widths
        if (exportData.length > 0) {
            const headers = Object.keys(exportData[0]);
            const max_widths = headers.map((header) => {
                let maxLen = header.length;
                exportData.forEach(row => {
                    const val = row[header] ? String(row[header]) : "";
                    if (val.length > maxLen) {
                        maxLen = val.length;
                    }
                });
                return { wch: Math.min(Math.max(maxLen + 3, 10), 60) };
            });
            worksheet["!cols"] = max_widths;
        }

        XLSX.writeFile(workbook, `Manufacturing_Orders_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Manufacturing Orders</h1>
                            <p className="text-gray-600 mt-2">View, accept, and manage all manufacturing orders</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                onClick={exportToExcel}
                                className="px-5 py-3 bg-emerald-600 text-white rounded-lg shadow-lg hover:bg-emerald-700 transition flex items-center gap-2 font-semibold"
                                title="Export to Excel"
                            >
                                <FaFileExcel className="text-lg" /> Download Excel
                            </button>
                            {canCreate && (
                                <button
                                    onClick={() => router.push("/manufacturing/create-order")}
                                    className="px-6 py-3 bg-purple-600 text-white rounded-lg shadow-lg hover:bg-purple-700 transition flex items-center gap-2 font-semibold"
                                >
                                    <FaPlus /> Create New Order
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Search & Filters Section */}
                    <div className="mt-6 pt-4 border-t border-gray-200">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {/* Search Input */}
                            <div className="md:col-span-2">
                                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                                    <FaSearch className="text-purple-600" /> Search Orders
                                </label>
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyPress={(e) => e.key === "Enter" && fetchOrders()}
                                    placeholder="Search by agent, sales person, or machine name..."
                                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm"
                                />
                            </div>

                            {/* Date Filter (Preset Days & Custom) */}
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                                    <FaCalendarAlt className="text-purple-600" /> Date Filter (Days)
                                </label>
                                <select
                                    value={dateFilter}
                                    onChange={(e) => handleDateFilterChange(e.target.value)}
                                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm font-semibold text-gray-800 bg-white"
                                >
                                    <option value="all">All Time</option>
                                    <option value="today">Today</option>
                                    <option value="yesterday">Yesterday</option>
                                    <option value="last_7_days">Last 7 Days</option>
                                    <option value="this_week">This Week </option>
                                    <option value="this_month">This Month</option>
                                    <option value="last_30_days">Last 30 Days</option>
                                    <option value="custom">Custom Date Range</option>
                                </select>
                            </div>

                            {/* Status Filter */}
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                                    <FaFilter className="text-purple-600" /> Status Filter
                                </label>
                                <select
                                    value={statusFilter}
                                    onChange={(e) => handleStatusFilterChange(e.target.value)}
                                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm font-semibold text-gray-800 bg-white"
                                >
                                    <option value="all">All Status</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Accepted">Accepted</option>
                                    <option value="Processing">Processing</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Dispatched">Dispatched</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>
                            </div>
                        </div>

                        {/* Custom Date Pickers */}
                        {dateFilter === "custom" && (
                            <div className="mt-3 p-3 bg-purple-50 rounded-lg border border-purple-200 grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-purple-900 mb-1">
                                        From Date (Start Date)
                                    </label>
                                    <input
                                        type="date"
                                        value={customStartDate}
                                        onChange={(e) => setCustomStartDate(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm font-medium bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-purple-900 mb-1">
                                        To Date (End Date)
                                    </label>
                                    <input
                                        type="date"
                                        value={customEndDate}
                                        onChange={(e) => setCustomEndDate(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none text-sm font-medium bg-white"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Actions Row */}
                        <div className="mt-4 flex items-center justify-end gap-3">
                            <button
                                onClick={handleResetFilters}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold text-xs flex items-center gap-1.5"
                            >
                                <FaUndo className="text-xs" /> Reset Filters
                            </button>
                            <button
                                onClick={() => fetchOrders()}
                                className="px-5 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-bold text-xs flex items-center gap-1.5 shadow"
                            >
                                <FaFilter className="text-xs" /> Apply Filters
                            </button>
                        </div>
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
                    <>
                        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gradient-to-r from-purple-100 to-blue-100">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Order Date</th>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Agent/Sales Person</th>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Machines</th>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Total Qty</th>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Target Completion</th>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Status</th>
                                            <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {paginatedOrders.map((order) => (
                                            <tr key={order._id} className="hover:bg-gray-50 transition">
                                                <td className="px-4 py-4 text-sm text-gray-800 font-medium">
                                                    {new Date(order.date).toLocaleDateString('en-IN')}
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
                                                <td className="px-4 py-4 text-sm text-gray-800 font-bold">
                                                    {getTotalQuantity(order)}
                                                </td>
                                                <td className="px-4 py-4 text-sm">
                                                    {order.expectedCompletionDate ? (
                                                        <div>
                                                            <span className="text-xs font-bold text-green-700 flex items-center gap-1">
                                                                <FaCalendarAlt className="text-green-600" />
                                                                {new Date(order.expectedCompletionDate).toLocaleDateString('en-IN')}
                                                            </span>
                                                            <span className="text-[10px] text-gray-500 font-medium block">
                                                                Target Completion
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-400 text-xs italic">Not Set (Pending)</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)}`}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex flex-wrap gap-2">
                                                        {/* View Details - Always visible */}
                                                        <button
                                                            onClick={() => handleViewDetails(order)}
                                                            className="px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition font-semibold flex items-center gap-1"
                                                        >
                                                            <FaEye /> View
                                                        </button>

                                                        {/* Accept Order & Update Status - ONLY for Manufacturing Users & Admin (if not Cancelled) */}
                                                        {isManufacturingUser && order.status !== "Cancelled" && (
                                                            <>
                                                                {!order.isOrderAccepted ? (
                                                                    <button
                                                                        onClick={() => handleOpenAcceptModal(order)}
                                                                        className="px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-1 shadow"
                                                                    >
                                                                        <FaCheck /> Accept Order
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => handleUpdateStatus(order)}
                                                                        className="px-3 py-1.5 bg-purple-600 text-white text-xs rounded-lg hover:bg-purple-700 transition font-semibold"
                                                                    >
                                                                        Update Status
                                                                    </button>
                                                                )}
                                                            </>
                                                        )}

                                                        {/* Edit Button - ONLY for Pending / Not Yet Accepted Orders. Accessible to Admin, Manager, and Order Creators/Sales */}
                                                        {(canCreate || userRole === 'admin' || isManager) && !order.isOrderAccepted && (!order.status || order.status === "Pending") && (
                                                            <button
                                                                onClick={() => handleEditOrder(order)}
                                                                className="px-3 py-1.5 bg-orange-500 text-white text-xs rounded-lg hover:bg-orange-600 transition font-semibold flex items-center gap-1"
                                                            >
                                                                <FaEdit /> Edit
                                                            </button>
                                                        )}

                                                        {/* Cancel Order Button */}
                                                        {(userRole === 'admin' || isManager || (canCreate && (!order.status || order.status === 'Pending'))) && order.status !== "Cancelled" && order.status !== "Dispatched" && (
                                                            <button
                                                                onClick={() => handleCancelOrder(order)}
                                                                className="px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 transition font-semibold flex items-center gap-1 shadow-sm"
                                                                title="Cancel Order"
                                                            >
                                                                <FaBan /> Cancel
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

                        {/* Pagination Bar */}
                        {totalItems > 0 && (
                            <div className="mt-4 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-lg border border-gray-200">
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-semibold text-gray-600">Items per page:</span>
                                    <select
                                        value={itemsPerPage}
                                        onChange={(e) => {
                                            setItemsPerPage(e.target.value === "all" ? "all" : Number(e.target.value));
                                            setCurrentPage(1);
                                        }}
                                        className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-purple-500 outline-none"
                                    >
                                        <option value="10">10</option>
                                        <option value="25">25</option>
                                        <option value="50">50</option>
                                        <option value="100">100</option>
                                    </select>
                                    <span className="text-sm font-medium text-gray-600">
                                        Showing {itemsPerPage === "all" ? (totalItems > 0 ? 1 : 0) : Math.min((currentPage - 1) * Number(itemsPerPage) + 1, totalItems)} - {itemsPerPage === "all" ? totalItems : Math.min(currentPage * Number(itemsPerPage), totalItems)} of {totalItems} orders
                                    </span>
                                </div>

                                {itemsPerPage !== "all" && (
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                            disabled={currentPage === 1}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentPage === 1
                                                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                                : "bg-purple-600 text-white hover:bg-purple-700 shadow"
                                                }`}
                                        >
                                            Previous
                                        </button>

                                        <div className="flex gap-1">
                                            {[...Array(Math.max(1, totalPages))].map((_, i) => {
                                                const page = i + 1;
                                                if (
                                                    page === 1 ||
                                                    page === totalPages ||
                                                    (page >= currentPage - 1 && page <= currentPage + 1)
                                                ) {
                                                    return (
                                                        <button
                                                            key={page}
                                                            onClick={() => setCurrentPage(page)}
                                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentPage === page
                                                                ? "bg-purple-600 text-white shadow"
                                                                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                                                                }`}
                                                        >
                                                            {page}
                                                        </button>
                                                    );
                                                } else if (page === currentPage - 2 || page === currentPage + 2) {
                                                    return <span key={page} className="px-1 text-gray-400">...</span>;
                                                }
                                                return null;
                                            })}
                                        </div>

                                        <button
                                            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages || 1))}
                                            disabled={currentPage >= totalPages || totalPages <= 1}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentPage >= totalPages || totalPages <= 1
                                                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                                : "bg-purple-600 text-white hover:bg-purple-700 shadow"
                                                }`}
                                        >
                                            Next
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Accept Order Modal */}
            {showAcceptModal && acceptingOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
                        <div className="flex justify-between items-center pb-3 border-b mb-4">
                            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                <FaCheck className="text-green-600" /> Accept Manufacturing Order
                            </h2>
                            <button
                                onClick={() => setShowAcceptModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition"
                            >
                                <FaTimes size={20} />
                            </button>
                        </div>

                        <div className="bg-green-50 p-3 rounded-lg mb-4 border border-green-200">
                            <p className="text-xs font-semibold text-green-900">
                                Sales Executive / Agent: <span className="font-bold text-slate-900">{acceptingOrder.salesPersonName || acceptingOrder.agentName}</span>
                            </p>
                            <p className="text-xs font-semibold text-green-900 mt-1">
                                Machines: <span className="font-bold text-slate-900">{getGroupedMachines(acceptingOrder).map(m => `${m.machineName} (x${m.quantity})`).join(", ")}</span>
                            </p>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-bold text-gray-800 mb-1">
                                Expected Completion Date <span className="text-red-500">*</span>
                            </label>
                            <p className="text-xs text-gray-500 mb-2">Order kab tak complete karke ready kar diya jayega?</p>
                            <input
                                type="date"
                                value={expectedCompletionDate}
                                onChange={(e) => setExpectedCompletionDate(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-semibold text-gray-900"
                                required
                            />
                        </div>

                        <div className="mb-5">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">
                                Acceptance Remarks / Notes (Optional)
                            </label>
                            <textarea
                                value={acceptanceRemarks}
                                onChange={(e) => setAcceptanceRemarks(e.target.value)}
                                placeholder="Enter production target notes..."
                                rows={3}
                                className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm"
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-3 border-t">
                            <button
                                onClick={() => setShowAcceptModal(false)}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={submitAcceptOrder}
                                disabled={isSubmittingAccept}
                                className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition font-bold text-sm shadow disabled:opacity-50"
                            >
                                {isSubmittingAccept ? "Accepting..." : "Confirm & Accept Order"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Details Modal */}
            {showDetailsModal && selectedOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-t-xl flex justify-between items-center z-10">
                            <div>
                                <h2 className="text-2xl font-bold">Order Details</h2>
                                <p className="text-purple-100 text-sm mt-1">
                                    Order Date: {new Date(selectedOrder.date).toLocaleDateString('en-IN')}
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
                                    {selectedOrder.expectedCompletionDate && (
                                        <div>
                                            <p className="text-xs text-gray-600 font-semibold">Expected Completion</p>
                                            <p className="text-sm font-bold text-green-700">
                                                {new Date(selectedOrder.expectedCompletionDate).toLocaleDateString('en-IN')}
                                            </p>
                                        </div>
                                    )}
                                    {selectedOrder.dispatchDate && (
                                        <div>
                                            <p className="text-xs text-gray-600 font-semibold">Dispatch Date</p>
                                            <p className="text-sm font-bold text-gray-800">
                                                {new Date(selectedOrder.dispatchDate).toLocaleDateString('en-IN')}
                                            </p>
                                        </div>
                                    )}
                                    {selectedOrder.acceptedAt && (
                                        <div>
                                            <p className="text-xs text-gray-600 font-semibold">Accepted On</p>
                                            <p className="text-sm font-bold text-indigo-700">
                                                {new Date(selectedOrder.acceptedAt).toLocaleDateString('en-IN')}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {selectedOrder.acceptanceRemarks && (
                                    <div className="mt-3 pt-2 border-t border-purple-200">
                                        <p className="text-xs text-gray-600 font-semibold">Acceptance Remarks</p>
                                        <p className="text-xs text-gray-800 italic bg-white p-2 rounded border border-purple-100 mt-0.5">
                                            {selectedOrder.acceptanceRemarks}
                                        </p>
                                    </div>
                                )}

                                {selectedOrder.status === "Cancelled" && (
                                    <div className="mt-3 pt-2 border-t border-red-200 bg-red-50 p-3 rounded-lg border">
                                        <p className="text-xs text-red-600 font-bold uppercase tracking-wider">Order Cancelled</p>
                                        {selectedOrder.cancelledAt && (
                                            <p className="text-xs text-gray-600 mt-1">
                                                Cancelled On: <span className="font-semibold text-gray-800">{new Date(selectedOrder.cancelledAt).toLocaleString('en-IN')}</span>
                                            </p>
                                        )}
                                        {selectedOrder.cancelReason && (
                                            <p className="text-xs text-red-700 italic mt-1 font-medium">
                                                Reason: {selectedOrder.cancelReason}
                                            </p>
                                        )}
                                    </div>
                                )}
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

                                                    {/* Machine Details & Specific Specs */}
                                                    {(() => {
                                                        const dynamicFields = getProductFieldsConfig(machine.machineName);
                                                        return (
                                                            <div className="bg-green-50 p-3 rounded-lg mb-3">
                                                                <p className="text-xs font-bold text-green-700 mb-2">Machine Specifications</p>
                                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                                                    <div>
                                                                        <p className="text-xs text-gray-600">Name</p>
                                                                        <p className="font-semibold">{machine.machineName}</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-xs text-gray-600">Quantity</p>
                                                                        <p className="font-semibold">{machine.quantity}</p>
                                                                    </div>
                                                                    {dynamicFields.map((field) => (
                                                                        <div key={field.key}>
                                                                            <p className="text-xs text-gray-600">{field.label}</p>
                                                                            <p className="font-semibold">{machine[field.key] || "-"}</p>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })()}

                                                    {/* Technical Specs & Common Power */}
                                                    <div className="bg-orange-50 p-3 rounded-lg mb-3">
                                                        <p className="text-xs font-bold text-orange-700 mb-2">Technical Specs & Drive</p>
                                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                                                            <div>
                                                                <p className="text-gray-600">Drive Type</p>
                                                                <p className="font-semibold">{machine.driveType || "-"}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-gray-600">Power (HP)</p>
                                                                <p className="font-semibold">{machine.powerHP || "-"}</p>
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
                                <option value="Pending">Pending</option>
                                <option value="Accepted">Accepted</option>
                                <option value="Processing">Processing</option>
                                <option value="Completed">Completed</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Expected Completion Date</label>
                            <input
                                type="date"
                                value={expectedCompletionDate}
                                onChange={(e) => setExpectedCompletionDate(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            />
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
                                Update Status
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
