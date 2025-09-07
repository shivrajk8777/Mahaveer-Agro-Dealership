"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function AcceptOrderRequests() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dealerPricing, setDealerPricing] = useState({});
  const [products, setProducts] = useState({});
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
      fetchProducts();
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
      if (statusFilter) params.append('status', statusFilter);

      const response = await fetch(`/api/orders?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders);
        setPagination(data.pagination);
        
        // Fetch pricing data for each unique dealer
        const uniqueDealerIds = [...new Set(data.orders.map(order => order.dealerId))];
        await fetchDealerPricingForOrders(uniqueDealerIds);
      } else {
        console.error('Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        const productsMap = {};
        data.products.forEach(product => {
          productsMap[product._id || product.id] = product;
        });
        setProducts(productsMap);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchDealerPricingForOrders = async (dealerIds) => {
    try {
      const token = localStorage.getItem('adminToken');
      const pricingPromises = dealerIds.map(async (dealerId) => {
        const response = await fetch(`/api/dealer-pricing?dealerId=${dealerId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          return { dealerId, pricing: data.data || [] };
        }
        return { dealerId, pricing: [] };
      });
      
      const results = await Promise.all(pricingPromises);
      const pricingMap = {};
      results.forEach(({ dealerId, pricing }) => {
        pricingMap[dealerId] = pricing;
      });
      
      setDealerPricing(pricingMap);
    } catch (error) {
      console.error('Error fetching dealer pricing:', error);
    }
  };

  // Helper function to get correct price for an item
  const getCorrectPrice = (item, dealerId, dealerRole) => {
    const product = products[item.productId];
    const dealerPricingList = dealerPricing[dealerId] || [];
    
    // Find dealer-specific pricing
    const customPricing = dealerPricingList.find(pricing => 
      (pricing.product?._id === item.productId || pricing.product?.id === item.productId)
    );
    
    if (customPricing && product) {
      // Use dealer-specific pricing
      const unitPrice = dealerRole === 'dealer' ? customPricing.dealerPrice : customPricing.distributorPrice;
      return unitPrice * item.quantity;
    } else if (product) {
      // Use base price with discount
      const basePrice = product.basePrice || 0;
      const baseDiscount = product.baseDiscount || 0;
      const unitPrice = basePrice * (1 - baseDiscount / 100);
      return unitPrice * item.quantity;
    }
    
    // Fallback to original order data
    return item.totalPrice;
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

      const data = await response.json();

      if (response.ok) {
        Swal.fire({
          title: "Success!",
          text: data.message,
          icon: "success",
          confirmButtonText: "OK"
        });
        
        // Refresh orders
        fetchOrders();
      } else {
        Swal.fire("Error", data.message || "Failed to update order", "error");
      }
    } catch (error) {
      console.error('Error updating order:', error);
      Swal.fire("Error", "Failed to update order", "error");
    }
  };

  const handleApprove = (order) => {
    Swal.fire({
      title: "Approve Order?",
      text: `Do you want to approve order ${order.orderId}?`,
      icon: "question",
      input: "textarea",
      inputLabel: "Admin Remarks (optional)",
      inputPlaceholder: "Enter any remarks...",
      showCancelButton: true,
      confirmButtonText: "Approve",
      cancelButtonText: "Cancel"
    }).then((result) => {
      if (result.isConfirmed) {
        handleStatusUpdate(order._id, 'approve', result.value);
      }
    });
  };

  const handleReject = (order) => {
    Swal.fire({
      title: "Reject Order?",
      text: `Do you want to reject order ${order.orderId}?`,
      icon: "warning",
      input: "textarea",
      inputLabel: "Rejection Reason (required)",
      inputPlaceholder: "Enter rejection reason...",
      inputValidator: (value) => {
        if (!value) {
          return 'You need to provide a rejection reason!';
        }
      },
      showCancelButton: true,
      confirmButtonText: "Reject",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d33"
    }).then((result) => {
      if (result.isConfirmed) {
        handleStatusUpdate(order._id, 'reject', result.value);
      }
    });
  };

  const handleForwardToManufacturing = (order) => {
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
    pending: 'bg-yellow-100 text-yellow-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
    in_production: 'bg-blue-100 text-blue-700',
    manufacturing_completed: 'bg-purple-100 text-purple-700',
    dispatched: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-gray-100 text-gray-700'
  };

  const statusLabels = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    in_production: 'In Production',
    manufacturing_completed: 'Manufacturing Completed',
    dispatched: 'Dispatched',
    delivered: 'Delivered'
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 bg-white rounded-2xl shadow mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Accept Order Requests</h1>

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
            <option value="">All Orders</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="in_production">In Production</option>
            <option value="manufacturing_completed">Manufacturing Completed</option>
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
          <p>No orders found</p>
        </div>
      ) : (
        <>
          {orders.map((order) => (
            <div
              key={order._id}
              className={`border rounded-xl p-6 mb-6 ${
                order.status === "pending"
                  ? "bg-orange-50 border-orange-100"
                  : order.status === "approved"
                  ? "bg-green-50 border-green-200"
                  : order.status === "in_production"
                  ? "bg-blue-50 border-blue-200"
                  : order.status === "rejected"
                  ? "bg-red-50 border-red-200"
                  : "bg-gray-50 border-gray-200"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-orange-800">
                    Order ID: <span className="text-orange-600">{order.orderId}</span>
                  </h2>
                  <p className="text-sm text-gray-600">
                    Dealer: {order.dealerName} | {order.dealerLocation}
                  </p>
                  <p className="text-sm text-gray-600">Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-600">Total: ₹{order.items.reduce((total, item) => total + getCorrectPrice(item, order.dealerId, order.dealerRole), 0).toLocaleString()}</p>
                </div>
                <span
                  className={`mt-2 md:mt-0 px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status]}`}
                >
                  {statusLabels[order.status]}
                </span>
              </div>

              <div className="text-sm text-gray-700 space-y-1 mb-4">
                <p>
                  <strong>Remarks:</strong>{" "}
                  {order.remarks || <span className="italic text-gray-400">None</span>}
                </p>
                <p>
                  <strong>Products:</strong>
                </p>
                <ul className="list-disc list-inside">
                  {order.items.map((item, i) => (
                    <li key={i}>
                      {item.productName} — Qty: {item.quantity} — ₹{getCorrectPrice(item, order.dealerId, order.dealerRole).toLocaleString()}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action buttons */}
              {order.status === "pending" && (
                <div className="flex justify-end gap-4">
                  <button
                    onClick={() => handleReject(order)}
                    className="px-5 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApprove(order)}
                    className="px-5 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    Approve
                  </button>
                </div>
              )}

              {order.status === "approved" && (
                <div className="flex justify-end">
                  <button
                    onClick={() => handleForwardToManufacturing(order)}
                    className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Start Production
                  </button>
                </div>
              )}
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
