"use client";
import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { jsPDF } from "jspdf";
import Image from 'next/image';
import { FaSpinner } from "react-icons/fa";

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

  useEffect(() => {
    if (dealerId) {
      fetchDealershipDetails();
      fetchPricingData();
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
          distributorPrice: pricingData.distributorPrice,
          dealerDiscountedPrice: pricingData.dealerDiscountedPrice,
          distributorDiscountedPrice: pricingData.distributorDiscountedPrice,
          dealerDiscountPercentage: pricingData.dealerDiscountPercentage,
          distributorDiscountPercentage: pricingData.distributorDiscountPercentage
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
    
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(30, 30, 120);
    doc.text("Mahaveer Agro Engineers", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text("123 Mahaveer Street, Jaipur, Rajasthan - 302001, India", 105, 27, { align: "center" });
    doc.text("Email: support@mahaveeragro.com | Phone: +91-9876543210", 105, 33, { align: "center" });
    doc.setDrawColor(100);
    doc.setLineWidth(0.5);
    doc.line(15, 37, 195, 37);

    doc.setTextColor(220, 220, 220);
    doc.setFontSize(80);
    doc.setFont("helvetica", "bold");
    doc.text("M R", 105, 150, { align: "center", angle: 45 });

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("times", "normal");

    let y = 50;
    const lines = [
      `Date: ${new Date().toLocaleDateString()}`,
      ``,
      `To,`,
      `${dealership.fullName},`,
      `${dealership.address},`,
      `${dealership.city}, ${dealership.state}, ${dealership.pincode}`,
      ``,
      `Subject: Dealership Verification Confirmation`,
      ``,
      `Dear ${dealership.fullName},`,
      ``,
      `We are pleased to inform you that your application for a dealership with`,
      `Mahaveer Agro Engineers has been successfully verified. Based on your`,
      `submitted details and supporting documents, you are now officially recognized`,
      `as a verified ${dealership.roleApplied} partner.`,
      ``,
      `Company / Shop Name: ${dealership.company}`,
      `GST Number: ${dealership.gstNumber}`,
      `PAN Number: ${dealership.panNumber}`,
      `Aadhar Number: ${dealership.aadharNumber}`,
      ``,
      `Thank you for partnering with us. We look forward to a successful collaboration.`,
      ``,
      `Sincerely,`,
      ``,
      `Authorized Signatory`,
    ];

    lines.forEach((line) => {
      doc.text(line, 20, y);
      y += 7;
    });

    doc.line(130, y - 10, 190, y - 10);
    const pdfBlob = doc.output("blob");
    const blobURL = URL.createObjectURL(pdfBlob);
    setCertificateURL(blobURL);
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
                <p className="text-xs text-gray-600">Set custom {dealership.roleApplied} pricing. Max: base price.</p>
              </div>
            </div>

            {loadingPricing ? (
              <div className="text-center py-4">
                <FaSpinner className="text-xl text-orange-600 animate-spin mx-auto mb-2" />
                <p className="text-sm text-gray-600">Loading pricing...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {dealership.productRange && dealership.productRange.length > 0 ? (
                  <div className="grid gap-3">
                    {dealership.productRange.map((product, index) => {
                      const existingPricing = pricingData.find(p => p.product._id === product._id);
                      const basePrice = product.basePrice || 0;
                      const baseDiscount = product.baseDiscount || 0;
                      
                      // Calculate default values based on new logic: dealer price = base price - discount price
                      const defaultDiscountPrice = existingPricing?.dealerDiscountedPrice 
                        ? (basePrice - (existingPricing?.dealerPrice || basePrice))
                        : (basePrice * baseDiscount / 100); // Default discount amount
                      
                      const defaultDealerPrice = existingPricing?.dealerPrice || (basePrice - defaultDiscountPrice);
                      const defaultDistributorPrice = existingPricing?.distributorPrice || (basePrice - defaultDiscountPrice);
                      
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
                                <span>Base Price: ₹{basePrice.toLocaleString()}</span>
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
                                defaultValue={dealership.roleApplied === 'dealer' 
                                  ? defaultDealerPrice.toFixed(2)
                                  : defaultDistributorPrice.toFixed(2)
                                }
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
                                      text: `Dealer price cannot exceed base price of ₹${basePrice.toLocaleString()}`,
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
                                      text: `Discount price cannot exceed base price of ₹${basePrice.toLocaleString()}`,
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
                                    text: `Dealer price cannot exceed base price of ₹${basePrice.toLocaleString()}`,
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                if (parseFloat(discountPrice) > basePrice) {
                                  Swal.fire({
                                    icon: 'error',
                                    title: 'Invalid Discount Price',
                                    text: `Discount price cannot exceed base price of ₹${basePrice.toLocaleString()}`,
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
                                    text: `Dealer price (₹${parseFloat(dealerPrice).toLocaleString()}) + Discount price (₹${parseFloat(discountPrice).toLocaleString()}) should equal base price (₹${basePrice.toLocaleString()})`,
                                    confirmButtonColor: '#ef4444',
                                  });
                                  return;
                                }
                                
                                // Calculate the final discounted price (dealer price after discount)
                                const finalDiscountedPrice = parseFloat(dealerPrice);
                                
                                // Prepare pricing data
                                const pricingData = {
                                  dealerPrice: dealership.roleApplied === 'dealer' ? parseFloat(dealerPrice) : basePrice,
                                  distributorPrice: dealership.roleApplied === 'distributor' ? parseFloat(dealerPrice) : basePrice,
                                  dealerDiscountedPrice: dealership.roleApplied === 'dealer' ? finalDiscountedPrice : basePrice,
                                  distributorDiscountedPrice: dealership.roleApplied === 'distributor' ? finalDiscountedPrice : basePrice,
                                  dealerDiscountPercentage: dealership.roleApplied === 'dealer' ? parseFloat(discountPercentage) : 0,
                                  distributorDiscountPercentage: dealership.roleApplied === 'distributor' ? parseFloat(discountPercentage) : 0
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
                                  <div className="font-semibold">₹{(dealership.roleApplied === 'dealer' ? existingPricing.dealerPrice : existingPricing.distributorPrice)?.toLocaleString()}</div>
                                </div>
                                <div>
                                  <span className="text-green-700 font-medium">Discount Price:</span>
                                  <div className="font-semibold text-orange-600">₹{(basePrice - (dealership.roleApplied === 'dealer' ? existingPricing.dealerPrice : existingPricing.distributorPrice))?.toLocaleString()}</div>
                                </div>
                                <div>
                                  <span className="text-green-700 font-medium">Discount %:</span>
                                  <div className="font-semibold text-orange-600">{(dealership.roleApplied === 'dealer' ? existingPricing.dealerDiscountPercentage : existingPricing.distributorDiscountPercentage)?.toFixed(1)}%</div>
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
