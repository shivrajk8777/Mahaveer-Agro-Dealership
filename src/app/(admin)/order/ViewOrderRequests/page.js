"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function ViewOrderRequests() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [approvedApplications, setApprovedApplications] = useState([]);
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
      fetchApprovedApplications();
    }
  }, [authLoading, pagination.current, search, statusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const params = new URLSearchParams({
        page: pagination.current,
        limit: 10,
        role: 'dealer'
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

  const fetchApprovedApplications = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      // Fetch dealer info to get dealer ID
      const dealerResponse = await fetch('/api/dealers/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (dealerResponse.ok) {
        const dealerData = await dealerResponse.json();
        const dealerId = dealerData.dealer._id || dealerData.dealer.id;
        
        // Fetch approved applications for this dealer
        const applicationsResponse = await fetch(`/api/product-applications?dealerId=${dealerId}&status=approved`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (applicationsResponse.ok) {
          const applicationsData = await applicationsResponse.json();
          setApprovedApplications(applicationsData.applications || []);
        }
      }
    } catch (error) {
      console.error('Error fetching approved applications:', error);
    }
  };

  // Helper function to get correct price for an item
  const getCorrectPrice = (item) => {
    const product = products[item.productId];
    
    // Find approved application for this product
    const application = approvedApplications.find(app => {
      const appProductId = app.productId?._id || app.productId?.id || app.productId;
      return appProductId && item.productId && (String(appProductId) === String(item.productId));
    });
    
    if (application && application.approvedPricing && application.approvedPricing.dealerPrice) {
      // Use dealer-specific pricing from approved application
      const unitPrice = application.approvedPricing.dealerPrice;
      return unitPrice * item.quantity;
    } else if (product) {
      // Use base dealership price with discount
      const unitPrice = product.dealershipDiscountPrice || product.dealershipPrice || 0;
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
        fetchOrders(); // Refresh orders
      } else {
        Swal.fire("Error", data.message || "Failed to update order", "error");
      }
    } catch (error) {
      console.error('Error updating order:', error);
      Swal.fire("Error", "Failed to update order", "error");
    }
  };

  const handleAcceptDelivery = (order) => {
    Swal.fire({
      title: "Accept Delivery?",
      text: `Do you want to accept delivery for order ${order.orderId}?`,
      icon: "question",
      input: "textarea",
      inputLabel: "Delivery Notes (optional)",
      inputPlaceholder: "Enter any delivery notes...",
      showCancelButton: true,
      confirmButtonText: "Accept Delivery",
      cancelButtonText: "Cancel"
    }).then((result) => {
      if (result.isConfirmed) {
        handleStatusUpdate(order._id, 'deliver', result.value);
      }
    });
  };


  const handleViewDetails = (order) => {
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

    const totalAmount = order.items.reduce((total, item) => total + getCorrectPrice(item), 0);
    
    Swal.fire({
      title: `Order Details - ${order.orderId}`,
      html: `
        <div class="text-left">
          <p><strong>Dealer:</strong> ${order.dealerName}</p>
          <p><strong>Location:</strong> ${order.dealerLocation}</p>
          <p><strong>Order Date:</strong> ${new Date(order.orderDate).toLocaleDateString()}</p>
          <p><strong>Status:</strong> <span class="px-2 py-1 rounded text-sm ${statusColors[order.status]}">${statusLabels[order.status]}</span></p>
          <p><strong>Total Amount:</strong> ₹${totalAmount.toLocaleString()}</p>
          ${order.remarks ? `<p><strong>Remarks:</strong> ${order.remarks}</p>` : ''}
          <p><strong>Items:</strong></p>
          <ul class="list-disc list-inside">
            ${order.items.map(item => `<li>${item.productName} - Qty: ${item.quantity} - ₹${getCorrectPrice(item).toLocaleString()}</li>`).join('')}
          </ul>
          ${order.dispatchDetails ? `
            <p><strong>Dispatch Details:</strong></p>
            <ul class="list-disc list-inside">
              <li>Transport: ${order.dispatchDetails.transportName}</li>
              <li>Driver: ${order.dispatchDetails.driverName} (${order.dispatchDetails.driverMobile})</li>
              <li>Vehicle: ${order.dispatchDetails.vehicleNumber}</li>
              ${order.dispatchDetails.ewayBillNumber ? `<li>E-Way Bill: ${order.dispatchDetails.ewayBillNumber}</li>` : ''}
            </ul>
          ` : ''}
        </div>
      `,
      width: '600px',
      confirmButtonText: 'Close'
    });
  };

  const handleDownloadInvoice = (order) => {
    // Navigate to invoice page with order ID
    window.open(`/order/product-invoice?orderId=${order._id}`, '_blank');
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
      <h1 className="text-2xl font-bold text-orange-700 mb-6">My Order Requests</h1>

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
            <option value="">All Status</option>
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
            <div key={order._id} className="border border-orange-100 rounded-xl p-6 mb-6 bg-orange-50">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-orange-800">
                    Order ID: <span className="text-orange-600">{order.orderId}</span>
                  </h2>
                  <p className="text-sm text-gray-600">Dealer: {order.dealerName} | {order.dealerLocation}</p>
                  <p className="text-sm text-gray-600">Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-600">Total: ₹{order.items.reduce((total, item) => total + getCorrectPrice(item), 0).toLocaleString()}</p>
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
                      <strong>{item.productName}</strong> — Qty: {item.quantity} — ₹{getCorrectPrice(item).toLocaleString()}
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

              <div className="flex justify-between items-center">
                <button 
                  onClick={() => handleViewDetails(order)}
                  className="text-orange-600 hover:underline text-sm font-medium"
                >
                  View Details →
                </button>
                
                <div className="flex gap-2">
                  {/* Download Invoice Button - Available for dispatched and delivered orders */}
                  {(order.status === 'dispatched' || order.status === 'delivered') && (
                    <button
                      onClick={() => handleDownloadInvoice(order)}
                      className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                    >
                      📄 Invoice
                    </button>
                  )}
                  
                  {/* Accept Delivery Button - Only for dispatched orders */}
                  {order.status === 'dispatched' && (
                    <button
                      onClick={() => handleAcceptDelivery(order)}
                      className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600"
                    >
                      ✅ Accept
                    </button>
                  )}
                </div>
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
