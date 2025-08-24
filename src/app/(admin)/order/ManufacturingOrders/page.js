"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function ManufacturingOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pagination, setPagination] = useState({
    current: 1,
    total: 1,
    totalRecords: 0
  });
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }
      setAuthLoading(false);
    };

    checkAuth();
  }, [router]);

  useEffect(() => {
    if (!authLoading) {
      fetchOrders();
    }
  }, [authLoading, pagination.current, search, statusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const params = new URLSearchParams({
        page: pagination.current,
        limit: 10
      });

      if (search) params.append('search', search);
      
      // For ManufacturingOrders, only show relevant statuses
      if (statusFilter) {
        params.append('status', statusFilter);
      } else {
        // If no specific filter, show only manufacturing-relevant statuses
        params.append('statusIn', 'approved,in_production,manufacturing_completed');
      }

      const response = await fetch(`/api/orders?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders);
        setPagination(data.pagination);
      } else {
        console.error('Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (orderId, action, remarks = '') => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ action, remarks })
      });

      if (response.ok) {
        const data = await response.json();
        Swal.fire({
          icon: "success",
          title: data.message,
          timer: 2000,
          showConfirmButton: false,
        });
        fetchOrders(); // Refresh the orders list
      } else {
        const error = await response.json();
        Swal.fire("Error", error.message || "Failed to update order", "error");
      }
    } catch (error) {
      console.error('Error updating order:', error);
      Swal.fire("Error", "Failed to update order", "error");
    }
  };

  const handleStartProduction = (order) => {
    Swal.fire({
      title: "Start Production?",
      text: `Do you want to start production for order ${order.orderId}?`,
      icon: "question",
      input: "textarea",
      inputLabel: "Production Notes (optional)",
      inputPlaceholder: "Enter any production notes...",
      showCancelButton: true,
      confirmButtonText: "Start Production",
      cancelButtonText: "Cancel"
    }).then((result) => {
      if (result.isConfirmed) {
        handleStatusUpdate(order._id, 'start_production', result.value);
      }
    });
  };

  const handleCompleteManufacturing = (order) => {
    Swal.fire({
      title: "Complete Manufacturing?",
      text: `Do you want to mark manufacturing as completed for order ${order.orderId}?`,
      icon: "question",
      input: "textarea",
      inputLabel: "Completion Notes (optional)",
      inputPlaceholder: "Enter any completion notes...",
      showCancelButton: true,
      confirmButtonText: "Mark Completed",
      cancelButtonText: "Cancel"
    }).then((result) => {
      if (result.isConfirmed) {
        handleStatusUpdate(order._id, 'complete_manufacturing', result.value);
      }
    });
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, current: page }));
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleStatusFilter = (e) => {
    setStatusFilter(e.target.value);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  if (authLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  const statusColors = {
    approved: 'bg-green-100 text-green-700',
    in_production: 'bg-blue-100 text-blue-700',
    manufacturing_completed: 'bg-purple-100 text-purple-700'
  };

  const statusLabels = {
    approved: 'Approved',
    in_production: 'In Production',
    manufacturing_completed: 'Manufacturing Completed'
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 bg-white rounded-2xl shadow mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Manufacturing Orders</h1>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search by Order ID, Dealer Name..."
            value={search}
            onChange={handleSearch}
            className="w-full border rounded px-3 py-2"
          />
        </div>
        <div className="sm:w-48">
          <select
            value={statusFilter}
            onChange={handleStatusFilter}
            className="w-full border rounded px-3 py-2"
          >
            <option value="">All Manufacturing Orders</option>
            <option value="approved">Approved (Ready for Production)</option>
            <option value="in_production">In Production</option>
            <option value="manufacturing_completed">Manufacturing Completed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          <p>No manufacturing orders found</p>
        </div>
      ) : (
        <>
          {orders.map((order) => (
            <div
              key={order._id}
              className="border border-orange-100 rounded-xl p-6 mb-6 bg-orange-50"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-orange-800">
                    Order ID: <span className="text-orange-600">{order.orderId}</span>
                  </h2>
                  <p className="text-sm text-gray-600">Dealer: {order.dealerName} | {order.dealerLocation}</p>
                  <p className="text-sm text-gray-600">Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-600">Total: ₹{order.totalAmount.toLocaleString()}</p>
                </div>
                <span className={`mt-3 md:mt-0 px-4 py-1 text-sm rounded-full font-medium ${statusColors[order.status]}`}>
                  {statusLabels[order.status]}
                </span>
              </div>

              <div className="mb-4">
                <h3 className="font-semibold text-orange-700 mb-2">Ordered Products:</h3>
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {order.items.map((item, idx) => (
                    <li key={idx}>
                      <strong>{item.productName}</strong> — Qty: {item.quantity} — ₹{item.totalPrice.toLocaleString()}
                    </li>
                  ))}
                </ul>
              </div>

              {order.remarks && (
                <div className="mb-4">
                  <h3 className="font-semibold text-orange-700 mb-1">Remarks:</h3>
                  <p className="text-sm text-gray-600 italic">{order.remarks}</p>
                </div>
              )}

              {order.adminRemarks && (
                <div className="mb-4">
                  <h3 className="font-semibold text-orange-700 mb-1">Admin Remarks:</h3>
                  <p className="text-sm text-gray-600 italic">{order.adminRemarks}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-4">
                {order.status === "approved" && (
                  <button
                    className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    onClick={() => handleStartProduction(order)}
                  >
                    Start Production
                  </button>
                )}

                {order.status === "in_production" && (
                  <button
                    className="px-5 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                    onClick={() => handleCompleteManufacturing(order)}
                  >
                    Complete Manufacturing
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Pagination */}
          {pagination.total > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button
                onClick={() => handlePageChange(pagination.current - 1)}
                disabled={pagination.current === 1}
                className={`px-3 py-1 rounded ${
                  pagination.current === 1
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                Previous
              </button>
              
              <span className="px-3 py-1 text-sm">
                Page {pagination.current} of {pagination.total}
              </span>
              
              <button
                onClick={() => handlePageChange(pagination.current + 1)}
                disabled={pagination.current === pagination.total}
                className={`px-3 py-1 rounded ${
                  pagination.current === pagination.total
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
