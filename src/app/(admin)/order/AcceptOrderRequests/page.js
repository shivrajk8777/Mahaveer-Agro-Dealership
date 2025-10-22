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
  const [approvedApplications, setApprovedApplications] = useState({});
  const [products, setProducts] = useState({});
  const [pagination, setPagination] = useState({
    current: 1,
    total: 1,
    totalRecords: 0
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentInfo, setSelectedPaymentInfo] = useState(null);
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
        console.log('Orders received:', data.orders);
        console.log('First order paymentInfo:', data.orders[0]?.paymentInfo);
        setOrders(data.orders);
        setPagination(data.pagination);
        
        // Fetch approved applications for each unique dealer
        const uniqueDealerIds = [...new Set(data.orders.map(order => {
          // Extract dealer ID properly, handling both string and object cases
          if (typeof order.dealerId === 'object' && order.dealerId?._id) {
            return order.dealerId._id;
          }
          return typeof order.dealerId === 'string' ? order.dealerId : null;
        }).filter(id => id && id !== 'null'))];
        
        if (uniqueDealerIds.length > 0) {
          await fetchApprovedApplicationsForOrders(uniqueDealerIds);
        }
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

  const fetchApprovedApplicationsForOrders = async (dealerIds) => {
    try {
      const token = localStorage.getItem('adminToken');
      const applicationsPromises = dealerIds.map(async (dealerId) => {
        const response = await fetch(`/api/product-applications?dealerId=${dealerId}&status=approved`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          return { dealerId, applications: data.applications || [] };
        }
        return { dealerId, applications: [] };
      });
      
      const results = await Promise.all(applicationsPromises);
      const applicationsMap = {};
      results.forEach(({ dealerId, applications }) => {
        applicationsMap[dealerId] = applications;
      });
      
      setApprovedApplications(applicationsMap);
    } catch (error) {
      console.error('Error fetching approved applications:', error);
    }
  };

  // Helper function to get correct price for an item
  const getCorrectPrice = (item, dealerId, dealerRole) => {
    const product = products[item.productId];
    
    // Extract proper dealer ID
    const properDealerId = typeof dealerId === 'object' && dealerId?._id ? dealerId._id : dealerId;
    const dealerApplicationsList = approvedApplications[properDealerId] || [];
    
    // Find approved application for this product
    const application = dealerApplicationsList.find(app => {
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

  const handleShowPaymentDetails = (order) => {
    setSelectedPaymentInfo({
      orderId: order.orderId,
      dealerName: order.dealerName,
      totalAmount: order.totalAmount,
      paymentInfo: order.paymentInfo
    });
    setShowPaymentModal(true);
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

                {/* Payment Details Button */}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => {
                      console.log('Order clicked:', order);
                      console.log('Order paymentInfo:', order.paymentInfo);
                      handleShowPaymentDetails(order);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors text-sm font-medium"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    View Payment Details {order.paymentInfo ? '✓' : '✗'}
                  </button>
                </div>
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
                <div className="flex justify-end gap-4">
                  <button
                    onClick={() => router.push(`/order/dispatch-now?orderId=${order._id}`)}
                    className="px-5 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
                  >
                    🚚 Dispatch Now
                  </button>
                  <button
                    onClick={() => handleForwardToManufacturing(order)}
                    className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Start Production
                  </button>
                </div>
              )}

              {/* Invoice Download Button for dispatched and delivered orders */}
              {(order.status === 'dispatched' || order.status === 'delivered') && (
                <div className="flex justify-end gap-4">
                  <button
                    onClick={() => handleDownloadInvoice(order)}
                    className="px-5 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    📄 Download Invoice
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

      {/* Payment Details Modal */}
      {showPaymentModal && selectedPaymentInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-orange-700">Payment Details</h2>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Order Info */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-bold text-orange-800 mb-2">Order Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Order ID:</span>
                  <div className="font-semibold text-orange-600">{selectedPaymentInfo.orderId}</div>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Dealer:</span>
                  <div className="font-semibold text-gray-900">{selectedPaymentInfo.dealerName}</div>
                </div>
                <div className="md:col-span-2">
                  <span className="font-medium text-gray-700">Total Amount:</span>
                  <div className="text-2xl font-bold text-green-600">₹{selectedPaymentInfo.totalAmount?.toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Payment Information */}
            {selectedPaymentInfo.paymentInfo ? (
              <div className="space-y-6">
                {/* Transaction Details */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-lg font-bold text-blue-800 mb-4">Transaction Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {selectedPaymentInfo.paymentInfo.transactionId && (
                      <div>
                        <span className="font-medium text-gray-700">Transaction ID:</span>
                        <div className="font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded mt-1">
                          {selectedPaymentInfo.paymentInfo.transactionId}
                        </div>
                      </div>
                    )}
                    
                    {selectedPaymentInfo.paymentInfo.paymentMethod && (
                      <div>
                        <span className="font-medium text-gray-700">Payment Method:</span>
                        <div className="font-semibold text-gray-900 capitalize">
                          {selectedPaymentInfo.paymentInfo.paymentMethod === 'upi' ? 'UPI Payment' : 'Bank Transfer'}
                        </div>
                      </div>
                    )}

                    {selectedPaymentInfo.paymentInfo.paidAmount && (
                      <div className="md:col-span-2">
                        <span className="font-medium text-gray-700">Paid Amount:</span>
                        <div className="text-xl font-bold text-green-600">₹{selectedPaymentInfo.paymentInfo.paidAmount.toLocaleString()}</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* UPI Details */}
                {selectedPaymentInfo.paymentInfo.paymentMethod === 'upi' && selectedPaymentInfo.paymentInfo.upiId && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h3 className="text-lg font-bold text-green-800 mb-3">UPI Details</h3>
                    <div>
                      <span className="font-medium text-gray-700">UPI ID:</span>
                      <div className="font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded mt-1">
                        {selectedPaymentInfo.paymentInfo.upiId}
                      </div>
                    </div>
                  </div>
                )}

                {/* Bank Details */}
                {selectedPaymentInfo.paymentInfo.paymentMethod === 'bank' && (
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h3 className="text-lg font-bold text-purple-800 mb-3">Bank Transfer Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      {selectedPaymentInfo.paymentInfo.accountName && (
                        <div>
                          <span className="font-medium text-gray-700">Account Name:</span>
                          <div className="font-semibold text-gray-900">{selectedPaymentInfo.paymentInfo.accountName}</div>
                        </div>
                      )}
                      
                      {selectedPaymentInfo.paymentInfo.accountNumber && (
                        <div>
                          <span className="font-medium text-gray-700">Account Number:</span>
                          <div className="font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded mt-1">
                            {selectedPaymentInfo.paymentInfo.accountNumber}
                          </div>
                        </div>
                      )}
                      
                      {selectedPaymentInfo.paymentInfo.bankName && (
                        <div>
                          <span className="font-medium text-gray-700">Bank Name:</span>
                          <div className="font-semibold text-gray-900">{selectedPaymentInfo.paymentInfo.bankName}</div>
                        </div>
                      )}
                      
                      {selectedPaymentInfo.paymentInfo.ifscCode && (
                        <div>
                          <span className="font-medium text-gray-700">IFSC Code:</span>
                          <div className="font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded mt-1">
                            {selectedPaymentInfo.paymentInfo.ifscCode}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Payment Screenshot */}
                {selectedPaymentInfo.paymentInfo.screenshot && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="text-lg font-bold text-gray-800 mb-3">Payment Screenshot</h3>
                    <div className="text-center">
                      <img
                        src={selectedPaymentInfo.paymentInfo.screenshot}
                        alt="Payment Screenshot"
                        className="max-w-full h-auto max-h-96 mx-auto rounded-lg shadow-lg border"
                      />
                      <div className="mt-3">
                        <a
                          href={selectedPaymentInfo.paymentInfo.screenshot}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          View Full Size
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-lg">No payment information available for this order.</p>
              </div>
            )}

            {/* Close Button */}
            <div className="flex justify-end mt-6 pt-4 border-t">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
