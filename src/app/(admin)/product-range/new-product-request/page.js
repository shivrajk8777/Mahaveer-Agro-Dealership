"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";

export default function NewProductRequestPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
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

  // Check authentication and admin role
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
          router.replace('/login');
          return;
        }

        const response = await fetch('/api/auth', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();

        if (!data.success) {
          localStorage.removeItem('adminToken');
          router.replace('/login');
          return;
        }

        setUser(data.user);

        // Check if user is admin
        if (data.user.role !== 'admin') {
          Swal.fire({
            icon: 'error',
            title: 'Access Denied',
            text: 'This page is only accessible to administrators.',
            confirmButtonColor: '#ef4444'
          }).then(() => {
            router.replace('/dashboard');
          });
          return;
        }

        // Fetch pending applications
        await fetchApplications(token);
      } catch (error) {
        console.error('Auth check error:', error);
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  const fetchApplications = async (token) => {
    try {
      const response = await fetch('/api/product-applications?status=pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success) {
        setApplications(data.applications);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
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
        
        // Refresh applications
        await fetchApplications(token);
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

  const calculatePricing = (basePrice, discountPercentage) => {
    const discountAmount = (basePrice * discountPercentage) / 100;
    const discountedPrice = basePrice - discountAmount;
    return {
      discountAmount: discountAmount.toFixed(2),
      discountedPrice: discountedPrice.toFixed(2)
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading user information...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-white max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-orange-700 mb-2">
          Product Applications
        </h2>
        <p className="text-gray-600">
          Review and approve/reject product applications from dealers and distributors.
        </p>
        <div className="mt-2 text-sm text-gray-500">
          Total Pending Applications: {applications.length}
        </div>
      </div>

      {/* Applications List */}
      <div className="bg-white shadow-md rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-orange-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Dealer Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Applied Date
                </th>
                <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {applications.length > 0 ? (
                applications.map((application) => (
                  <tr key={application._id} className="hover:bg-orange-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 relative">
                          <Image
                            src={application.productId.image || "/images/placeholder.jpg"}
                            alt={application.productId.name}
                            fill
                            className="object-cover rounded-md"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {application.productId.name}
                          </p>
                          <p className="text-xs text-gray-600">
                            Product application
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p className="font-semibold text-gray-800">
                          {application.dealerId.name}
                        </p>
                        <p className="text-gray-600">
                          {application.dealerId.company}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                          {application.dealerId.roleApplied}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(application.appliedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex gap-2 justify-center">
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
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-400">
                    No pending applications found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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

              {/* Dealer Info */}
              <div className="bg-gray-50 p-4 rounded-lg border mb-6">
                <h4 className="font-semibold text-gray-800 mb-2">Dealer Information</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p><span className="font-medium">Name:</span> {selectedApplication.dealerId.name}</p>
                  <p><span className="font-medium">Company:</span> {selectedApplication.dealerId.company}</p>
                  <p><span className="font-medium">Role:</span> <span className="capitalize">{selectedApplication.dealerId.roleApplied}</span></p>
                  <p><span className="font-medium">Email:</span> {selectedApplication.dealerId.email}</p>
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