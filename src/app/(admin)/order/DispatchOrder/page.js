"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function DispatchOrders() {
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
      
      // For DispatchOrders, only show relevant statuses
      if (statusFilter) {
        params.append('status', statusFilter);
      } else {
        // If no specific filter, show only dispatch-relevant statuses
        params.append('statusIn', 'manufacturing_completed,dispatched,delivered');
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

  const handleDispatch = async (order) => {
    const itemsHTML = order.items
      .map(
        (item, idx) => `
        <div style="margin-bottom:10px; padding:10px; border:1px solid #ddd; border-radius:6px;">
          <label style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
            <span>${item.productName} (Qty: ${item.quantity})</span>
            <input type="checkbox" id="item-${idx}" checked />
          </label>
          <input id="serial-${idx}" class="swal2-input" placeholder="Serial Numbers (comma-separated)" />
        </div>
      `
      )
      .join("");

    const { value: formValues } = await Swal.fire({
      title: "🚚 Dispatch Order",
      html: `
        <div style="text-align:left; max-height:400px; overflow-y:auto;">
          <div style="margin-bottom:15px;">
            <h4>Order: ${order.orderId}</h4>
            <p>Dealer: ${order.dealerName} | ${order.dealerLocation}</p>
            <p>Total Amount: ₹${order.totalAmount.toLocaleString()}</p>
          </div>
          <hr style="margin:15px 0;" />
          <h4>Products to Dispatch:</h4>
          ${itemsHTML}
          <hr style="margin:15px 0;" />
          <h4>Dispatch Information:</h4>
          <input type="datetime-local" id="dispatchDate" class="swal2-input" placeholder="Dispatch Date & Time" />
          <input id="transportName" class="swal2-input" placeholder="Transport Name" />
          <input id="vehicleNumber" class="swal2-input" placeholder="Vehicle Number" />
          <input id="driverContact" class="swal2-input" placeholder="Driver Contact" />
          <textarea id="dispatchRemarks" class="swal2-textarea" placeholder="Dispatch Remarks (optional)"></textarea>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Dispatch Order",
      cancelButtonText: "Cancel",
      preConfirm: () => {
        const dispatchDate = document.getElementById("dispatchDate").value;
        const transportName = document.getElementById("transportName").value;
        const vehicleNumber = document.getElementById("vehicleNumber").value;
        const driverContact = document.getElementById("driverContact").value;
        const dispatchRemarks = document.getElementById("dispatchRemarks").value;

        if (!dispatchDate || !transportName || !vehicleNumber || !driverContact) {
          Swal.showValidationMessage('Please fill all required dispatch fields');
          return false;
        }

        const selectedItems = order.items
          .map((item, i) => {
            const checked = document.getElementById(`item-${i}`).checked;
            const serialInput = document.getElementById(`serial-${i}`).value;
            if (checked) {
              return {
                ...item,
                serialNumbers: serialInput
                  .split(",")
                  .map((s) => s.trim())
                  .filter((s) => s),
              };
            }
            return null;
          })
          .filter(Boolean);

        if (selectedItems.length === 0) {
          Swal.showValidationMessage('Please select at least one product to dispatch');
          return false;
        }

        return {
          dispatchDate,
          transportName,
          vehicleNumber,
          driverContact,
          dispatchRemarks,
          items: selectedItems,
        };
      },
    });

    if (formValues) {
      const remarks = `Dispatched via ${formValues.transportName} (${formValues.vehicleNumber}). Driver: ${formValues.driverContact}. Dispatch Date: ${new Date(formValues.dispatchDate).toLocaleString()}. ${formValues.dispatchRemarks ? 'Notes: ' + formValues.dispatchRemarks : ''}`;
      await handleStatusUpdate(order._id, 'dispatch', remarks);
    }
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
    manufacturing_completed: 'bg-purple-100 text-purple-700',
    dispatched: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-gray-100 text-gray-700'
  };

  const statusLabels = {
    manufacturing_completed: 'Ready to Dispatch',
    dispatched: 'Dispatched',
    delivered: 'Delivered'
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 bg-white rounded-2xl shadow mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Dispatch Orders</h1>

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
            <option value="">All Dispatch Orders</option>
            <option value="manufacturing_completed">Ready to Dispatch</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          <p>No orders found for dispatch</p>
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
                <h3 className="font-semibold text-orange-700 mb-2">Products to Dispatch:</h3>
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
                  <h3 className="font-semibold text-orange-700 mb-1">Order Remarks:</h3>
                  <p className="text-sm text-gray-600 italic">{order.remarks}</p>
                </div>
              )}

              {order.adminRemarks && (
                <div className="mb-4">
                  <h3 className="font-semibold text-orange-700 mb-1">Admin/Dispatch Remarks:</h3>
                  <p className="text-sm text-gray-600 italic">{order.adminRemarks}</p>
                </div>
              )}

              {order.status === 'dispatched' && (
                <div className="mb-4">
                  <h3 className="font-semibold text-orange-700 mb-1">Dispatch Information:</h3>
                  <div className="text-sm text-gray-600 bg-green-50 p-3 rounded border border-green-200">
                    <p><strong>Dispatched Date:</strong> {order.dispatchedDate ? new Date(order.dispatchedDate).toLocaleString() : 'N/A'}</p>
                    {order.adminRemarks && (
                      <p className="mt-2"><strong>Details:</strong> {order.adminRemarks}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-4">
                {order.status === "manufacturing_completed" && (
                  <button
                    className="px-5 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
                    onClick={() => handleDispatch(order)}
                  >
                    🚚 Dispatch Now
                  </button>
                )}
              </div>
              <a href="./DispatchOrder/DispatchNow"  className="px-5 py-2 bg-green-600 text-white rounded hover:bg-orange-700">Dispatch button</a>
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
