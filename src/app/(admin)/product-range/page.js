"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";

export default function Page() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [dealer, setDealer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [pricingData, setPricingData] = useState([]);

  // Check authentication and user role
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

        // Check if user is dealer or distributor
        if (['dealer', 'distributor'].includes(data.user.role)) {
          // Fetch dealer information
          const dealerResponse = await fetch('/api/dealers/me', {
            headers: { Authorization: `Bearer ${token}` }
          });
          const dealerData = await dealerResponse.json();
          
          if (dealerData.success) {
            setDealer(dealerData.dealer);
            await fetchDealerData(dealerData.dealer._id, token);
          }
        } else {
          // Non-dealer/distributor users should not access this page
          Swal.fire({
            icon: 'error',
            title: 'Access Denied',
            text: 'This page is only accessible to dealers and distributors.',
            confirmButtonColor: '#ef4444'
          }).then(() => {
            router.replace('/dashboard');
          });
          return;
        }
      } catch (error) {
        console.error('Auth check error:', error);
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  const fetchDealerData = async (dealerId, token) => {
    try {
      // Fetch all products
      const productsResponse = await fetch('/api/products');
      const productsData = await productsResponse.json();
      
      if (productsData.success) {
        setAvailableProducts(productsData.products);
      }

      // Fetch all applications for this dealer
      const applicationsResponse = await fetch(`/api/product-applications?dealerId=${dealerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const applicationsData = await applicationsResponse.json();
      
      if (applicationsData.success) {
        setApplications(applicationsData.applications);
      }

      // Fetch pricing data for approved products
      const pricingResponse = await fetch(`/api/dealer-pricing?dealerId=${dealerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const pricingData = await pricingResponse.json();
      
      if (pricingData.success) {
        setPricingData(pricingData.data || []);
      }
    } catch (error) {
      console.error('Error fetching dealer data:', error);
    }
  };

  const handleProductApplication = async (productId) => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/product-applications', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ productId })
      });

      const data = await response.json();

      if (data.success) {
        await Swal.fire({
          icon: 'success',
          title: 'Application Submitted',
          text: 'Your product application has been submitted for review.',
          confirmButtonColor: '#10b981'
        });
        
        // Refresh data
        if (dealer) {
          await fetchDealerData(dealer._id, token);
        }
        setShowApplicationForm(false);
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Application Failed',
        text: error.message || 'Failed to submit application',
        confirmButtonColor: '#ef4444'
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-200 text-gray-600";
    }
  };

  const formatStatus = (status) =>
    status.charAt(0).toUpperCase() + status.slice(1);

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

  if (!user || !dealer) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading dealer information...</p>
      </div>
    );
  }

  // Check if dealer is approved
  if (dealer.status !== 'approved') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Your dealership application is still pending approval.</p>
          <p className="text-sm text-gray-500">You can apply for additional products once your dealership is approved.</p>
        </div>
      </div>
    );
  }

  // Filter products that can be applied for
  const appliedProductIds = applications.map(app => String(app.productId._id));
  const availableForApplication = availableProducts.filter(product => 
    !appliedProductIds.includes(String(product._id))
  );

  // Group applications by status
  const approvedApplications = applications.filter(app => app.status === 'approved');
  const pendingApplications = applications.filter(app => app.status === 'pending');
  const rejectedApplications = applications.filter(app => app.status === 'rejected');

  return (
    <div className="min-h-screen p-6 bg-white max-w-6xl mx-auto shadow-xl rounded-2xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h4 className="text-3xl font-extrabold text-orange-700">
            My Product Range
          </h4>
          <p className="text-gray-500 mt-2">
            View your product applications and apply for additional products.
          </p>
          <div className="flex gap-4 text-sm text-gray-600 mt-2">
            <span>Approved: {approvedApplications.length}</span>
            <span>Pending: {pendingApplications.length}</span>
            <span>Rejected: {rejectedApplications.length}</span>
            <span>Available: {availableForApplication.length}</span>
          </div>
        </div>

        {/* Apply for New Product Button */}
        {availableForApplication.length > 0 && (
        <button
            onClick={() => setShowApplicationForm(true)}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg shadow hover:bg-orange-700 transition"
        >
            Apply for New Product
        </button>
        )}
      </div>

      {/* Approved Products Section */}
      {approvedApplications.length > 0 && (
        <div className="bg-white shadow-md rounded-xl overflow-hidden">
          <div className="bg-green-50 px-6 py-3 border-b">
            <h3 className="text-lg font-semibold text-green-800">Approved Products</h3>
            <p className="text-sm text-green-600">Products you can currently sell</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Image
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Product Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Your Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {approvedApplications.map((application) => {
                  // Use the approved pricing from the application itself
                  let displayPrice = application.productId.basePrice; // fallback
                  
                  if (application.approvedPricing) {
                    displayPrice = dealer.roleApplied === 'dealer' ? 
                      application.approvedPricing.dealerPrice : 
                      application.approvedPricing.distributorPrice;
                  }
                  
                  return (
                    <tr key={application._id} className="hover:bg-green-50 transition">
                      <td className="px-6 py-4">
                        <div className="w-16 h-16 relative">
                          <Image
                            src={application.productId.image || "/images/placeholder.jpg"}
                            alt={application.productId.name}
                            fill
                            className="object-cover rounded-lg"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 font-semibold">
                        {application.productId.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        ₹ {displayPrice?.toLocaleString() || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                          Approved
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pending Applications Section */}
      {pendingApplications.length > 0 && (
      <div className="bg-white shadow-md rounded-xl overflow-hidden">
          <div className="bg-yellow-50 px-6 py-3 border-b">
            <h3 className="text-lg font-semibold text-yellow-800">Pending Applications</h3>
            <p className="text-sm text-yellow-600">Applications awaiting admin approval</p>
          </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Image
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Product Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Applied Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
                {pendingApplications.map((application) => (
                  <tr key={application._id} className="hover:bg-yellow-50 transition">
                    <td className="px-6 py-4">
                    <div className="w-16 h-16 relative">
                      <Image
                          src={application.productId.image || "/images/placeholder.jpg"}
                          alt={application.productId.name}
                        fill
                        className="object-cover rounded-lg"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-800 font-semibold">
                      {application.productId.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(application.appliedAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                        Pending
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Rejected Applications Section */}
      {rejectedApplications.length > 0 && (
        <div className="bg-white shadow-md rounded-xl overflow-hidden">
          <div className="bg-red-50 px-6 py-3 border-b">
            <h3 className="text-lg font-semibold text-red-800">Rejected Applications</h3>
            <p className="text-sm text-red-600">Applications that were rejected - you can reapply</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Image
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Product Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Rejected Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {rejectedApplications.map((application) => (
                  <tr key={application._id} className="hover:bg-red-50 transition">
                    <td className="px-6 py-4">
                      <div className="w-16 h-16 relative">
                        <Image
                          src={application.productId.image || "/images/placeholder.jpg"}
                          alt={application.productId.name}
                          fill
                          className="object-cover rounded-lg"
                        />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-800 font-semibold">
                      {application.productId.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(application.reviewedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <button
                        onClick={() => handleProductApplication(application.productId._id)}
                        className="px-3 py-1 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                      >
                        Reapply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Application Form Modal */}
      {showApplicationForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-orange-700">Apply for New Product</h3>
              <button
                onClick={() => setShowApplicationForm(false)}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              {availableForApplication.map((product) => (
                <div key={product._id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 relative">
                      <Image
                        src={product.image || "/images/placeholder.jpg"}
                        alt={product.name}
                        fill
                        className="object-cover rounded-lg"
                      />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-800">{product.name}</h4>
                      <p className="text-sm text-gray-600">Product available for application</p>
                    </div>
                    <button
                      onClick={() => handleProductApplication(product._id)}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            {availableForApplication.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <p>No products available for application</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}