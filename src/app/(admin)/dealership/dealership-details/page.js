"use client";
import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { jsPDF } from "jspdf";
import Image from 'next/image';
import { FaSpinner } from "react-icons/fa";

// Product Applications Section Component
function ProductApplicationsSection({ dealerId, showApproved = true, onApplicationApproved }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [pricing, setPricing] = useState({
    dealerPrice: '',
    customerPrice: '',
    dealerDiscountedPrice: '',
    customerDiscountedPrice: '',
    dealerDiscountPercentage: '',
    customerDiscountPercentage: ''
  });

  useEffect(() => {
    fetchApplications();
  }, [dealerId]);

  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/product-applications?dealerId=${dealerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success) {
        setApplications(data.applications);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplicationAction = async (applicationId, action) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const requestBody = { action };
      
      // If approving, include pricing information
      if (action === 'approve') {
        requestBody.pricing = {
          dealerPrice: parseFloat(pricing.dealerPrice) || 0,
          dealerDiscountedPrice: parseFloat(pricing.dealerDiscountedPrice) || 0,
          dealerDiscountPercentage: parseFloat(pricing.dealerDiscountPercentage) || 0
        };
      }
      
      const response = await fetch(`/api/product-applications/${applicationId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.success) {
        await Swal.fire({
          icon: 'success',
          title: 'Success!',
          text: `Application ${action}d successfully`,
          confirmButtonColor: '#10b981'
        });
        
        // Refresh applications and approved products
        await fetchApplications();
        if (onApplicationApproved) {
          onApplicationApproved();
        }
        setSelectedApplication(null);
        setPricing({
          dealerPrice: '',
          customerPrice: '',
          dealerDiscountedPrice: '',
          customerDiscountedPrice: '',
          dealerDiscountPercentage: '',
          customerDiscountPercentage: ''
        });
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: error.message || `Failed to ${action} application`,
        confirmButtonColor: '#ef4444'
      });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-4">
        <FaSpinner className="text-xl text-orange-600 animate-spin mx-auto mb-2" />
        <p className="text-sm text-gray-600">Loading applications...</p>
      </div>
    );
  }

  // Group applications by status
  const pendingApplications = applications.filter(app => app.status === 'pending');
  const approvedApplications = showApproved ? applications.filter(app => app.status === 'approved') : [];
  const rejectedApplications = applications.filter(app => app.status === 'rejected');

  return (
    <div className="space-y-6">
      {/* Pending Applications */}
      {pendingApplications.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-yellow-800 mb-4">Pending Applications</h3>
          <div className="space-y-3">
            {pendingApplications.map((application) => (
              <div key={application._id} className="bg-white border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 relative">
                      <Image
                        src={application.productId.image || "/images/placeholder.jpg"}
                        alt={application.productId.name}
                        fill
                        className="object-cover rounded-md"
                      />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-800">{application.productId.name}</h4>
                      <p className="text-xs text-gray-500">Applied: {new Date(application.appliedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedApplication(application);
                        // Auto-populate pricing fields based on product pricing
                        const product = application.productId;
                        const dealershipPrice = product.dealershipPrice || 0;
                        const dealershipDiscount = product.dealershipDiscount || 0;
                        
                        // Calculate default dealer price (dealership price - discount)
                        const defaultDealerPrice = dealershipPrice - (dealershipPrice * dealershipDiscount / 100);
                        
                        setPricing({
                          dealerPrice: defaultDealerPrice.toFixed(2),
                          customerPrice: '',
                          dealerDiscountedPrice: (dealershipPrice * dealershipDiscount / 100).toFixed(2),
                          customerDiscountedPrice: '',
                          dealerDiscountPercentage: dealershipDiscount.toFixed(1),
                          customerDiscountPercentage: ''
                        });
                      }}
                      className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Review
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approved Applications */}
      {approvedApplications.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-green-800 mb-4">Approved Products</h3>
          <div className="space-y-3">
            {approvedApplications.map((application) => (
              <div key={application._id} className="bg-white border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 relative">
                    <Image
                      src={application.productId.image || "/images/placeholder.jpg"}
                      alt={application.productId.name}
                      fill
                      className="object-cover rounded-md"
                    />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800">{application.productId.name}</h4>
                    <p className="text-xs text-green-600">Approved: {new Date(application.reviewedAt).toLocaleDateString()}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                    Approved
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rejected Applications */}
      {rejectedApplications.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <h3 className="text-lg font-semibold text-red-800 mb-4">Rejected Applications</h3>
          <div className="space-y-3">
            {rejectedApplications.map((application) => (
              <div key={application._id} className="bg-white border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 relative">
                    <Image
                      src={application.productId.image || "/images/placeholder.jpg"}
                      alt={application.productId.name}
                      fill
                      className="object-cover rounded-md"
                    />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-800">{application.productId.name}</h4>
                    <p className="text-xs text-red-600">Rejected: {new Date(application.reviewedAt).toLocaleDateString()}</p>
                    {application.reviewNotes && (
                      <p className="text-xs text-gray-500 mt-1">Note: {application.reviewNotes}</p>
                    )}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                    Rejected
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Applications */}
      {applications.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>No product applications found for this dealership</p>
        </div>
      )}

      {/* Review Modal */}
      {selectedApplication && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden relative">
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4 text-white flex justify-between items-center">
              <h3 className="text-lg font-semibold">Review Application</h3>
              <button
                onClick={() => {
                  setSelectedApplication(null);
                  setPricing({
                    dealerPrice: '',
                    customerPrice: '',
                    dealerDiscountedPrice: '',
                    customerDiscountedPrice: '',
                    dealerDiscountPercentage: '',
                    customerDiscountPercentage: ''
                  });
                }}
                className="text-white text-lg hover:scale-110 transition"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-6 max-h-[80vh] overflow-y-auto">
              {/* Product Info */}
              <div className="flex items-center gap-6 mb-6">
                <div className="w-28 h-28 relative rounded-xl overflow-hidden shadow-lg">
                  <Image
                    src={selectedApplication.productId.image || "/images/placeholder.jpg"}
                    alt={selectedApplication.productId.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-800">
                    {selectedApplication.productId.name}
                  </p>
                  <div className="mt-2">
                    <p className="text-gray-600 font-medium">
                      Dealership Price: ₹{selectedApplication.productId.dealershipPrice?.toLocaleString() || 'N/A'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Base Discount: {selectedApplication.productId.dealershipDiscount || 0}%
                    </p>
                    <p className="text-sm text-gray-500">
                      Final Price: ₹{selectedApplication.productId.dealershipDiscountPrice?.toLocaleString() || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Application Details */}
              <div className="bg-blue-50 p-4 rounded-lg border mb-6">
                <h4 className="font-semibold text-gray-800 mb-2">Application Details</h4>
                <div className="text-sm">
                  <p><span className="font-medium">Applied Date:</span> {new Date(selectedApplication.appliedAt).toLocaleString()}</p>
                  <p><span className="font-medium">Application Type:</span> {selectedApplication.isAdditionalApplication ? 'Additional Product' : 'Initial Registration'}</p>
                </div>
              </div>

              {/* Pricing Section - Only Dealership Pricing */}
              <div className="bg-orange-50 p-4 rounded-lg border mb-6">
                <h4 className="font-semibold text-gray-800 mb-4">Set Custom Pricing (Required for Approval)</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Set custom pricing for this {selectedApplication.dealerId.roleApplied}. 
                  The dealer price should not exceed the dealership price (₹{selectedApplication.productId.dealershipPrice?.toLocaleString() || 'N/A'}).
                </p>
                
                <div className="max-w-2xl">
                  {/* Dealer Price Section */}
                  <div className="bg-white p-4 rounded-lg border border-orange-200">
                    <h5 className="font-semibold text-orange-800 mb-3">
                      {selectedApplication.dealerId.roleApplied === 'dealer' ? 'Dealer' : 'Distributor'} Pricing
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Custom {selectedApplication.dealerId.roleApplied === 'dealer' ? 'Dealer' : 'Distributor'} Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={selectedApplication.productId.dealershipPrice}
                          step="0.01"
                          value={pricing.dealerPrice}
                          onChange={(e) => {
                            const dealerPrice = parseFloat(e.target.value) || 0;
                            const dealershipPrice = selectedApplication.productId.dealershipPrice || 0;
                            const discountPrice = dealershipPrice - dealerPrice;
                            const discountPercentage = dealershipPrice > 0 ? (discountPrice / dealershipPrice) * 100 : 0;
                            
                            setPricing({
                              ...pricing,
                              dealerPrice: e.target.value,
                              dealerDiscountedPrice: discountPrice.toFixed(2),
                              dealerDiscountPercentage: discountPercentage.toFixed(1)
                            });
                          }}
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder={`Custom ${selectedApplication.dealerId.roleApplied} price`}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Max: ₹{selectedApplication.productId.dealershipPrice?.toLocaleString() || 'N/A'}
                        </p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Discount Amount (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={selectedApplication.productId.dealershipPrice}
                          step="0.01"
                          value={pricing.dealerDiscountedPrice}
                          onChange={(e) => {
                            const discountPrice = parseFloat(e.target.value) || 0;
                            const dealershipPrice = selectedApplication.productId.dealershipPrice || 0;
                            const dealerPrice = dealershipPrice - discountPrice;
                            const discountPercentage = dealershipPrice > 0 ? (discountPrice / dealershipPrice) * 100 : 0;
                            
                            setPricing({
                              ...pricing,
                              dealerDiscountedPrice: e.target.value,
                              dealerPrice: dealerPrice.toFixed(2),
                              dealerDiscountPercentage: discountPercentage.toFixed(1)
                            });
                          }}
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder="Discount amount"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Discount Percentage (%)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={pricing.dealerDiscountPercentage}
                          onChange={(e) => {
                            const discountPercentage = parseFloat(e.target.value) || 0;
                            const dealershipPrice = selectedApplication.productId.dealershipPrice || 0;
                            const discountPrice = (discountPercentage / 100) * dealershipPrice;
                            const dealerPrice = dealershipPrice - discountPrice;
                            
                            setPricing({
                              ...pricing,
                              dealerDiscountPercentage: e.target.value,
                              dealerDiscountedPrice: discountPrice.toFixed(2),
                              dealerPrice: dealerPrice.toFixed(2)
                            });
                          }}
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                          placeholder="Discount %"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Base Dealership Price Display */}
                <div className="mt-4 max-w-2xl">
                  <div className="bg-orange-100 p-3 rounded-lg border border-orange-300">
                    <h6 className="font-semibold text-orange-800 text-sm">Base Dealership Price</h6>
                    <p className="text-lg font-bold text-orange-700">
                      ₹{selectedApplication.productId.dealershipPrice?.toLocaleString() || 'N/A'}
                    </p>
                    <p className="text-xs text-orange-600">
                      Base Discount: {selectedApplication.productId.dealershipDiscount || 0}%
                    </p>
                    <p className="text-xs text-orange-600">
                      Final Price: ₹{selectedApplication.productId.dealershipDiscountPrice?.toLocaleString() || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => handleApplicationAction(selectedApplication._id, 'reject')}
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-lg bg-red-600 text-white font-semibold shadow-md hover:bg-red-700 disabled:opacity-50 transition"
                >
                  {actionLoading ? 'Processing...' : 'Reject'}
                </button>
                <button
                  onClick={() => handleApplicationAction(selectedApplication._id, 'approve')}
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold shadow-md hover:scale-105 disabled:opacity-50 transition"
                >
                  {actionLoading ? 'Processing...' : 'Approve'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DealershipDetailsView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const dealerId = searchParams.get('id');
  
  const [dealership, setDealership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [certificateURL, setCertificateURL] = useState(null);
  const [pricingData, setPricingData] = useState([]);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [approvedProducts, setApprovedProducts] = useState([]);

  useEffect(() => {
    if (dealerId) {
      fetchDealershipDetails();
      fetchPricingData();
      fetchApprovedProducts();
    } else {
      setError('No dealer ID provided');
      setLoading(false);
    }
  }, [dealerId]);

  const fetchDealershipDetails = async () => {
    try {
      setLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        setError('Authorization token not found');
        return;
      }

      const response = await fetch(`/api/dealers/${dealerId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setDealership(data.dealer);
      } else {
        setError(data.message || 'Failed to fetch dealership details');
      }
    } catch (err) {
      console.error('Error fetching dealership details:', err);
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDealerAction = async (action) => {
    const actionText = action === 'approve' ? 'approve' : action === 'reject' ? 'reject' : 'suspend';
    const confirmResult = await Swal.fire({
      title: `${actionText.charAt(0).toUpperCase() + actionText.slice(1)} Dealership?`,
      text: `Are you sure you want to ${actionText} this dealership application?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: action === 'approve' ? '#10b981' : action === 'reject' ? '#ef4444' : '#f59e0b',
      cancelButtonColor: '#6b7280',
      confirmButtonText: `Yes, ${actionText}!`,
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setActionLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      const response = await fetch(`/api/dealers/${dealerId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action }),
      });

      const data = await response.json();

      if (data.success) {
        await Swal.fire({
          title: 'Success!',
          text: data.message,
          icon: 'success',
          confirmButtonColor: '#10b981',
        });
        
        // Refresh the dealership details
        await fetchDealershipDetails();
      } else {
        throw new Error(data.message || `Failed to ${actionText} dealership`);
      }
    } catch (err) {
      console.error(`Error ${actionText}ing dealership:`, err);
      await Swal.fire({
        title: 'Error!',
        text: err.message || `Failed to ${actionText} dealership`,
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePreview = (file) => setPreviewFile(file);
  const closePreview = () => setPreviewFile(null);
  const closeCertificate = () => setCertificateURL(null);

  const fetchPricingData = async () => {
    try {
      setLoadingPricing(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        console.error('Authorization token not found');
        return;
      }

      const response = await fetch(`/api/dealer-pricing?dealerId=${dealerId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setPricingData(data.data);
      } else {
        console.error('Failed to fetch pricing data:', data.message);
      }
    } catch (err) {
      console.error('Error fetching pricing data:', err);
    } finally {
      setLoadingPricing(false);
    }
  };

  const fetchApprovedProducts = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        console.error('Authorization token not found');
        return;
      }

      const response = await fetch(`/api/product-applications?dealerId=${dealerId}&status=approved`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setApprovedProducts(data.applications || []);
      } else {
        console.error('Failed to fetch approved products');
      }
    } catch (error) {
      console.error('Error fetching approved products:', error);
    }
  };

  const handlePricingUpdate = async (productId, pricingData) => {
    try {
      setSavingPricing(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        Swal.fire({
          icon: 'error',
          title: 'Authorization Error',
          text: 'Authorization token not found',
          confirmButtonColor: '#ef4444',
        });
        return;
      }

      const response = await fetch('/api/dealer-pricing', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dealerId: dealerId,
          productId: productId,
          dealerPrice: pricingData.dealerPrice,
          dealerDiscountedPrice: pricingData.dealerDiscountedPrice,
          dealerDiscountPercentage: pricingData.dealerDiscountPercentage
        }),
      });

      const data = await response.json();

      if (data.success) {
        await Swal.fire({
          title: 'Success!',
          text: data.message,
          icon: 'success',
          confirmButtonColor: '#10b981',
        });
        
        // Refresh pricing data
        await fetchPricingData();
      } else {
        throw new Error(data.message || 'Failed to update pricing');
      }
    } catch (err) {
      console.error('Error updating pricing:', err);
      await Swal.fire({
        title: 'Error!',
        text: err.message || 'Failed to update pricing',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
    } finally {
      setSavingPricing(false);
    }
  };

  const handleGenerateCertificate = () => {
    if (!dealership) return;
    
    // Navigate to letterhead page with dealer ID as query parameter
    router.push(`/dealership/letterhead?id=${dealerId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dealership details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => router.back()}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!dealership) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Dealership not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto bg-white shadow-xl rounded-2xl p-8 space-y-12">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-extrabold text-orange-700">Dealership Details</h1>
            <p className="text-sm text-gray-500 mt-1">Registration ID: {dealership.regNo}</p>
          </div>
          <div className={`px-4 py-2 rounded-full text-sm font-semibold ${
            dealership.status === 'approved' ? 'bg-green-100 text-green-700' :
            dealership.status === 'rejected' ? 'bg-red-100 text-red-700' :
            dealership.status === 'suspended' ? 'bg-orange-100 text-orange-700' :
            'bg-yellow-100 text-yellow-700'
          }`}>
            {dealership.status.charAt(0).toUpperCase() + dealership.status.slice(1)}
          </div>
        </div>

        <section className="bg-white border border-orange-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-orange-100 text-orange-700 p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 15c2.137 0 4.15.498 5.879 1.379M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h2 className="text-1xl font-bold text-orange-700 tracking-wide">Personal Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              { label: "Full Name", value: dealership.fullName },
              { label: "Email", value: dealership.email },
              { label: "Mobile Number", value: dealership.mobile },
              { label: "Apply As", value: dealership.roleApplied.charAt(0).toUpperCase() + dealership.roleApplied.slice(1) },
              { label: "Country", value: dealership.country },
              { label: "State", value: dealership.state },
              { label: "City", value: dealership.city },
              { label: "Pincode", value: dealership.pincode },
              { label: "Address", value: dealership.address, span: true },
            ].map((detail, idx) => (
              <div key={idx} className={`${detail.span ? "sm:col-span-2" : ""}`}>
                <div className="p-4 rounded-xl bg-orange-50 hover:bg-orange-100 transition border border-orange-200">
                  <label className="block text-sm font-semibold text-orange-600 mb-1">{detail.label}</label>
                  <p className="text-gray-800 text-base font-medium">{detail.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>


        <section className="bg-white border border-orange-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-orange-100 text-orange-700 p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h18M3 12h18M3 17h18" />
              </svg>
            </div>
            <h2 className="text-1xl font-bold text-orange-700 tracking-wide">Business Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {[
              { label: "Company / Shop Name", value: dealership.company },
              { label: "GST Number", value: dealership.gstNumber },
              { label: "PAN Card Number", value: dealership.panNumber },
              { label: "Aadhar Card Number", value: dealership.aadharNumber },
            ].map((detail, idx) => (
              <div key={idx} className="col-span-1">
                <div className="p-4 rounded-xl bg-orange-50 hover:bg-orange-100 transition border border-orange-200">
                  <label className="block text-sm font-semibold text-orange-600 mb-1">{detail.label}</label>
                  <p className="text-gray-800 text-base font-medium">{detail.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-orange-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-orange-100 text-orange-700 p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4a1 1 0 011-1h8a1 1 0 011 1v12M7 16l-2 2m0 0l2 2m-2-2h12" />
              </svg>
            </div>
            <h2 className="text-1xl font-bold text-orange-700 tracking-wide">Uploaded Documents</h2>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            {dealership.documents && Object.entries(dealership.documents).filter(([key, url]) => url).map(([key, url], idx) => {
              const isImage = /\.(jpg|jpeg|png|gif)$/i.test(url);
              const documentLabels = {
                aadharUrl: "Aadhar Card",
                panUrl: "PAN Card",
                gstUrl: "GST Certificate"
              };

              return (
                <div
                  key={idx}
                  onClick={() => handlePreview({ label: documentLabels[key] || key, url })}
                  className="cursor-pointer bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-xl p-4 shadow-md transition flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-orange-700">{documentLabels[key] || key}</h3>
                    <span className="text-xs text-gray-500">{isImage ? "Image" : "PDF"}</span>
                  </div>

                  <div className="relative w-full h-40 overflow-hidden rounded-md border bg-white">
                    {isImage ? (
                      <Image
                        fill
                        src={url}
                        alt={documentLabels[key] || key}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100 text-sm font-medium">
                        PDF Preview
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 mt-1 truncate text-center">View Document</p>
                </div>
              );
            })}
            
            {(!dealership.documents || Object.values(dealership.documents).filter(Boolean).length === 0) && (
              <div className="col-span-full text-center text-gray-400 py-8">
                No documents uploaded
              </div>
            )}
          </div>
        </section>

        {/* Product Applications Section - Only Pending and Rejected */}
        {dealership.status === 'approved' && (
          <section className="bg-white border border-orange-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
            <div className="flex items-center gap-4 mb-8">
              <div className="bg-orange-100 text-orange-700 p-3 rounded-full">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <h2 className="text-1xl font-bold text-orange-700 tracking-wide">Product Applications</h2>
            </div>

            {/* Fetch and display product applications (excluding approved ones) */}
            <ProductApplicationsSection 
              dealerId={dealerId} 
              showApproved={false} 
              onApplicationApproved={fetchApprovedProducts}
            />
          </section>
        )}

        {/* Product Pricing Management Section */}
        {dealership.status === 'approved' && (
          <section className="bg-white border border-orange-100 p-4 rounded-2xl shadow-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-orange-100 text-orange-700 p-2 rounded-full">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-orange-700">Product Pricing Management</h2>
                <p className="text-xs text-gray-600">Set custom {dealership.roleApplied} pricing. Max: dealership price.</p>
              </div>
            </div>

            {loadingPricing ? (
              <div className="text-center py-4">
                <FaSpinner className="text-xl text-orange-600 animate-spin mx-auto mb-2" />
                <p className="text-sm text-gray-600">Loading pricing...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {approvedProducts && approvedProducts.length > 0 ? (
                  <div className="grid gap-3">
                    {approvedProducts.map((application, index) => {
                      const product = application.productId;
                      const existingPricing = pricingData.find(p => p.product._id === product._id);
                      const basePrice = product.dealershipPrice || 0;
                      const baseDiscount = product.dealershipDiscount || 0;
                      
                      // Calculate default values based on new logic: dealer price = base price - discount price
                      const defaultDiscountPrice = existingPricing?.dealerDiscountedPrice 
                        ? (basePrice - (existingPricing?.dealerPrice || basePrice))
                        : (basePrice * baseDiscount / 100); // Default discount amount
                      
                      const defaultDealerPrice = existingPricing?.dealerPrice || (basePrice - defaultDiscountPrice);
                      // Removed distributorPrice as we only handle dealer pricing now
                      
                      return (
                        <div key={product._id || index} className="border border-orange-200 rounded-lg p-3 bg-orange-50">
                          {/* Product Header - Compact */}
                          <div className="flex items-center gap-3 mb-3">
                            {product.image && (
                              <img 
                                src={product.image} 
                                alt={product.name}
                                className="w-12 h-12 object-cover rounded-md border"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-semibold text-gray-800 truncate">{product.name}</h3>
                              <div className="text-xs text-gray-600 flex gap-4">
                                <span>Dealership Price: ₹{basePrice.toLocaleString()}</span>
                                <span>Base Discount: {baseDiscount}%</span>
                               
                              </div>
                            </div>
                            <div className="text-xs text-gray-500 text-right">
                              <div>Applied for:</div>
                              <div className={`font-semibold capitalize ${
                                dealership.roleApplied === 'dealer' ? 'text-orange-600' : 'text-blue-600'
                              }`}>
                                {dealership.roleApplied}
                              </div>
                            </div>
                          </div>
                          
                          {/* Enhanced Pricing Form with Discounted Prices */}
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                            {/* Base Price Input */}
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">
                                {dealership.roleApplied === 'dealer' ? 'Dealer' : 'Distributor'} Price (₹)
                              </label>
                              <input
                                type="number"
                                min="0"
                                max={basePrice}
                                step="0.01"
                                defaultValue={defaultDealerPrice.toFixed(2)}
                                className={`w-full border border-gray-300 px-2 py-1 text-sm rounded focus:ring-1 focus:outline-none ${
                                  dealership.roleApplied === 'dealer' 
                                    ? 'focus:ring-orange-500' 
                                    : 'focus:ring-blue-500'
                                }`}
                                placeholder={`${dealership.roleApplied} price`}
                                id={`price-${product._id}`}
                                onChange={(e) => {
                                  const dealerPrice = parseFloat(e.target.value) || 0;
                                  const discountPriceInput = document.getElementById(`discount-price-${product._id}`);
                                  const discountPercentageInput = document.getElementById(`discount-percentage-${product._id}`);
                                  
                                  // Validate that dealer price cannot exceed base price
                                  if (dealerPrice > basePrice) {
                                    e.target.value = basePrice.toFixed(2);
                                    Swal.fire({
                                      icon: 'warning',
                                      title: 'Price Limit Exceeded',
                                      text: `Dealer price cannot exceed dealership price of ₹${basePrice.toLocaleString()}`,
                                      confirmButtonColor: '#f59e0b',
                                      timer: 3000,
                                      timerProgressBar: true
                                    });
                                    return;
                                  }
                                  
                                  // Calculate discount price: base price - dealer price
                                  const discountPrice = basePrice - dealerPrice;
                                  
                                  // Calculate discount percentage: (discount price / base price) * 100
                                  const discountPercentage = basePrice > 0 ? (discountPrice / basePrice) * 100 : 0;
                                  
                                  // Update discount price and percentage fields
                                  if (discountPriceInput) {
                                    discountPriceInput.value = Math.max(0, discountPrice).toFixed(2);
                                  }
                                  if (discountPercentageInput) {
                                    discountPercentageInput.value = Math.max(0, discountPercentage).toFixed(1);
                                  }
                                }}
                              />
                            </div>
                            
                            {/* Discount Price Input */}
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">
                                Discount Price (₹)
                              </label>
                              <input
                                type="number"
                                min="0"
                                max={basePrice}
                                step="0.01"
                                defaultValue={defaultDiscountPrice.toFixed(2)}
                                className={`w-full border border-gray-300 px-2 py-1 text-sm rounded focus:ring-1 focus:outline-none ${
                                  dealership.roleApplied === 'dealer' 
                                    ? 'focus:ring-orange-500' 
                                    : 'focus:ring-blue-500'
                                }`}
                                placeholder="Discount amount"
                                id={`discount-price-${product._id}`}
                                onChange={(e) => {
                                  const discountPrice = parseFloat(e.target.value) || 0;
                                  const dealerPriceInput = document.getElementById(`price-${product._id}`);
                                  const discountPercentageInput = document.getElementById(`discount-percentage-${product._id}`);
                                  
                                  // Validate that discount price cannot exceed base price
                                  if (discountPrice > basePrice) {
                                    e.target.value = basePrice.toFixed(2);
                                    Swal.fire({
                                      icon: 'warning',
                                      title: 'Invalid Discount Price',
                                      text: `Discount price cannot exceed dealership price of ₹${basePrice.toLocaleString()}`,
                                      confirmButtonColor: '#f59e0b',
                                      timer: 3000,
                                      timerProgressBar: true
                                    });
                                    return;
                                  }
                                  
                                  // Calculate dealer price: base price - discount price
                                  const dealerPrice = basePrice - discountPrice;
                                  
                                  // Calculate discount percentage: (discount price / base price) * 100
                                  const discountPercentage = basePrice > 0 ? (discountPrice / basePrice) * 100 : 0;
                                  
                                  // Update dealer price and discount percentage fields
                                  if (dealerPriceInput) {
                                    dealerPriceInput.value = Math.max(0, dealerPrice).toFixed(2);
                                  }
                                  if (discountPercentageInput) {
                                    discountPercentageInput.value = Math.max(0, discountPercentage).toFixed(1);
                                  }
                                }}
                              />
                            </div>
                            
                            {/* Discount Percentage Input */}
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">
                                Discount (%)
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.1"
                                defaultValue={dealership.roleApplied === 'dealer' 
                                  ? (existingPricing?.dealerDiscountPercentage || baseDiscount).toFixed(1)
                                  : (existingPricing?.distributorDiscountPercentage || baseDiscount).toFixed(1)
                                }
                                className={`w-full border border-gray-300 px-2 py-1 text-sm rounded focus:ring-1 focus:outline-none ${
                                  dealership.roleApplied === 'dealer' 
                                    ? 'focus:ring-orange-500' 
                                    : 'focus:ring-blue-500'
                                }`}
                                placeholder="Discount %"
                                id={`discount-percentage-${product._id}`}
                                onChange={(e) => {
                                  const discountPercentage = parseFloat(e.target.value) || 0;
                                  const dealerPriceInput = document.getElementById(`price-${product._id}`);
                                  const discountPriceInput = document.getElementById(`discount-price-${product._id}`);
                                  
                                  // Validate discount percentage range
                                  if (discountPercentage > 100) {
                                    e.target.value = "100";
                                    Swal.fire({
                                      icon: 'warning',
                                      title: 'Invalid Discount',
                                      text: 'Discount percentage cannot exceed 100%',
                                      confirmButtonColor: '#f59e0b',
                                      timer: 3000,
                                      timerProgressBar: true
                                    });
                                    return;
                                  }
                                  
                                  // Calculate discount price: (discount percentage / 100) * base price
                                  const discountPrice = (discountPercentage / 100) * basePrice;
                                  
                                  // Calculate dealer price: base price - discount price
                                  const dealerPrice = basePrice - discountPrice;
                                  
                                  // Update discount price and dealer price fields
                                  if (discountPriceInput) {
                                    discountPriceInput.value = Math.max(0, discountPrice).toFixed(2);
                                  }
                                  if (dealerPriceInput) {
                                    dealerPriceInput.value = Math.max(0, dealerPrice).toFixed(2);
                                  }
                                }}
                              />
                            </div>
                            
                            {/* Update Button */}
                            <button
                              onClick={() => {
                                const dealerPrice = document.getElementById(`price-${product._id}`).value;
                                const discountPrice = document.getElementById(`discount-price-${product._id}`).value;
                                const discountPercentage = document.getElementById(`discount-percentage-${product._id}`).value;
                                
                                if (!dealerPrice || !discountPrice) {
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Missing Values',
                                    text: 'Please enter both dealer price and discount price',
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                if (parseFloat(dealerPrice) > basePrice) {
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Invalid Dealer Price',
                                    text: `Dealer price cannot exceed dealership price of ₹${basePrice.toLocaleString()}`,
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                if (parseFloat(discountPrice) > basePrice) {
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Invalid Discount Price',
                                    text: `Discount price cannot exceed dealership price of ₹${basePrice.toLocaleString()}`,
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                if (parseFloat(discountPercentage) > 100) {
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Invalid Discount',
                                    text: 'Discount percentage cannot exceed 100%',
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                // Verify calculation consistency: dealer price + discount price should equal base price
                                const calculatedTotal = parseFloat(dealerPrice) + parseFloat(discountPrice);
                                if (Math.abs(calculatedTotal - basePrice) > 0.01) {
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Calculation Error',
                                    text: `Dealer price (₹${parseFloat(dealerPrice).toLocaleString()}) + Discount price (₹${parseFloat(discountPrice).toLocaleString()}) should equal dealership price (₹${basePrice.toLocaleString()})`,
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                // Calculate the final discounted price (dealer price after discount)
                                const finalDiscountedPrice = parseFloat(dealerPrice);
                                
                                // Prepare pricing data
                                const pricingData = {
                                  dealerPrice: parseFloat(dealerPrice),
                                  dealerDiscountedPrice: finalDiscountedPrice,
                                  dealerDiscountPercentage: parseFloat(discountPercentage)
                                };
                                
                                handlePricingUpdate(product._id, pricingData);
                              }}
                              disabled={savingPricing}
                              className={`w-full px-3 py-1 text-sm rounded transition font-medium flex items-center justify-center gap-1 ${
                                dealership.roleApplied === 'dealer' 
                                  ? 'bg-orange-600 hover:bg-orange-700' 
                                  : 'bg-blue-600 hover:bg-blue-700'
                              } text-white disabled:opacity-50`}
                            >
                              {savingPricing ? <FaSpinner className="animate-spin text-xs" /> : null}
                              {existingPricing ? 'Update' : 'Set Price'}
                            </button>
                          </div>
                          
                          {/* Current Pricing Display - Enhanced */}
                          {existingPricing && (
                            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded text-xs">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                <div>
                                  <span className="text-green-700 font-medium">Dealer Price:</span>
                                  <div className="font-semibold">₹{existingPricing.dealerPrice?.toLocaleString()}</div>
                                </div>
                                <div>
                                  <span className="text-green-700 font-medium">Discount Price:</span>
                                  <div className="font-semibold text-orange-600">₹{(basePrice - existingPricing.dealerPrice)?.toLocaleString()}</div>
                                </div>
                                <div>
                                  <span className="text-green-700 font-medium">Discount %:</span>
                                  <div className="font-semibold text-orange-600">{existingPricing.dealerDiscountPercentage?.toFixed(1)}%</div>
                                </div>
                                <div>
                                  <span className="text-green-700 font-medium">Base Price:</span>
                                  <div className="font-semibold text-blue-600">₹{basePrice.toLocaleString()}</div>
                                </div>
                              </div>
                              
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-500 text-sm">
                    No products selected for this dealership
                  </div>
                )}
              </div>
            )}
          </section>
        )}


        {/* Action Buttons */}
        <div className="flex flex-wrap justify-between items-center gap-4 pt-2 border-t">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Application Date: {new Date(dealership.createdAt).toLocaleDateString()}</span>
            {dealership.updatedAt !== dealership.createdAt && (
              <span>• Last Updated: {new Date(dealership.updatedAt).toLocaleDateString()}</span>
            )}
          </div>
          
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => router.back()}
              className="px-4 py-2 rounded-lg bg-gray-500 text-white hover:bg-gray-600 transition font-medium"
            >
              Back to List
            </button>
            
            {dealership.status === 'approved' && (
              <button 
                onClick={handleGenerateCertificate}
                className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition font-medium"
              >
                Generate Certificate
              </button>
            )}
            
            {dealership.status !== 'approved' && (
              <button 
                onClick={() => handleDealerAction('approve')}
                disabled={actionLoading}
                className="px-6 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 transition font-medium flex items-center gap-2"
              >
                {actionLoading ? <FaSpinner className="animate-spin" /> : null}
                Approve
              </button>
            )}
            
            {dealership.status !== 'suspended' && (
              <button 
                onClick={() => handleDealerAction('suspend')}
                disabled={actionLoading}
                className="px-6 py-2 rounded-lg bg-yellow-600 text-white hover:bg-yellow-700 disabled:opacity-50 transition font-medium flex items-center gap-2"
              >
                {actionLoading ? <FaSpinner className="animate-spin" /> : null}
                Suspend
              </button>
            )}
            
            {dealership.status !== 'rejected' && (
              <button 
                onClick={() => handleDealerAction('reject')}
                disabled={actionLoading}
                className="px-6 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition font-medium flex items-center gap-2"
              >
                {actionLoading ? <FaSpinner className="animate-spin" /> : null}
                Reject
              </button>
            )}
          </div>
        </div>
      </div>

      {previewFile && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-xl p-6 max-w-3xl w-full relative shadow-lg">
            <button onClick={closePreview} className="absolute top-2 right-2 text-gray-600 hover:text-red-500 text-xl">&times;</button>
            <h2 className="text-xl font-semibold mb-4 text-orange-700">{previewFile.label}</h2>
            {previewFile.url.match(/\.(jpg|jpeg|png|gif)$/i) ? (
              <img src={previewFile.url} alt={previewFile.label} className="w-full max-h-[70vh] object-contain rounded" />
            ) : (
              <iframe src={previewFile.url} className="w-full h-[70vh] border rounded" />
            )}
          </div>
        </div>
      )}

      {certificateURL && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-xl p-6 max-w-4xl w-full relative shadow-lg">
            <button onClick={closeCertificate} className="absolute top-2 right-2 text-gray-600 hover:text-red-500 text-xl">&times;</button>
            <h2 className="text-xl font-semibold mb-4 text-orange-700">Generated Letterhead</h2>
            <iframe src={certificateURL} className="w-full h-[70vh] border rounded mb-4" />
            <div className="flex justify-end">
              <button className="px-6 py-2 bg-orange-600 text-white rounded hover:bg-orange-700" onClick={() => {
                Swal.fire("Submitted!", "Dealership has been verified.", "success");
                closeCertificate();
              }}>
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const Detail = ({ label, value, span }) => (
  <div className={span ? "md:col-span-2" : ""}>
    <label className="text-gray-600 font-medium">{label}</label>
    <p className="text-lg">{value}</p>
  </div>
);
