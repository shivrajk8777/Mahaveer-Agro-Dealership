"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function DealershipOrderRequest() {
  const [orderItems, setOrderItems] = useState([{ productId: "", quantity: "" }]);
  const [remarks, setRemarks] = useState("");
  const [products, setProducts] = useState([]);
  const [dealerInfo, setDealerInfo] = useState(null);
  const [dealerPricing, setDealerPricing] = useState([]);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState({
    screenshot: null,
    transactionId: "",
    paymentMethod: "",
    accountName: "",
    accountNumber: "",
    bankName: "",
    ifscCode: "",
    upiId: ""
  });
  const [orderTotal, setOrderTotal] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }
      setAuthLoading(false);
      fetchDealerInfo();
      fetchProducts();
      fetchDealerPricing();
    };

    checkAuth();
  }, [router]);

  const fetchDealerInfo = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/dealers/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setDealerInfo(data.dealer);
      }
    } catch (error) {
      console.error('Error fetching dealer info:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/dealers/products', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchDealerPricing = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      
      // First, get dealer info to get the dealer ID
      const dealerResponse = await fetch('/api/dealers/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (dealerResponse.ok) {
        const dealerData = await dealerResponse.json();
        const dealerId = dealerData.dealer._id || dealerData.dealer.id;
        
        // Now fetch pricing data for this specific dealer
        const pricingResponse = await fetch(`/api/dealer-pricing?dealerId=${dealerId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (pricingResponse.ok) {
          const pricingData = await pricingResponse.json();
          setDealerPricing(pricingData.data || []);
        }
      }
    } catch (error) {
      console.error('Error fetching dealer pricing:', error);
    }
  };

  // Helper function to get the correct price for a product
  const getProductPrice = (product) => {
    // Find dealer-specific pricing for this product
    const dealerPrice = dealerPricing.find(pricing => {
      // Try different ways to match the product ID
      const productId = product.id || product._id;
      const pricingProductId = pricing.product?._id || pricing.product?.id || pricing.productId;
      
      return productId && pricingProductId && (productId === pricingProductId);
    });
    
    if (dealerPrice) {
      // Return dealer-specific price
      const roleApplied = dealerInfo?.roleApplied || 'dealer';
      const price = roleApplied === 'dealer' ? dealerPrice.dealerPrice : dealerPrice.distributorPrice;
      
      // Make sure price is a valid number
      const finalPrice = typeof price === 'number' && price > 0 ? price : product.basePrice || 0;
      
      return {
        price: finalPrice,
        isCustomPrice: true,
        label: roleApplied === 'dealer' ? 'Dealer Price' : 'Distributor Price'
      };
    } else {
      // Return discounted base price if no dealer-specific pricing
      const basePrice = product.basePrice || 0;
      const baseDiscount = product.baseDiscount || 0;
      const discountedPrice = basePrice * (1 - baseDiscount / 100);
      
      return {
        price: discountedPrice,
        isCustomPrice: false,
        label: baseDiscount > 0 ? 'Discounted Base Price' : 'Base Price'
      };
    }
  };

  const handleChange = (index, field, value) => {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
  };

  const addNewItem = () => setOrderItems([...orderItems, { productId: "", quantity: "" }]);

  const removeItem = (index) => {
    if (orderItems.length > 1) {
      const updated = orderItems.filter((_, i) => i !== index);
      setOrderItems(updated);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    const validItems = orderItems.filter(item => item.productId && item.quantity > 0);
    if (validItems.length === 0) {
      Swal.fire("Error", "Please add at least one product with quantity", "error");
      return;
    }

    // Calculate total
    const total = orderItems.reduce((total, item) => {
      const selectedProduct = products.find(p => p.id === item.productId);
      const priceInfo = selectedProduct ? getProductPrice(selectedProduct) : null;
      const itemTotal = priceInfo && item.quantity ? priceInfo.price * item.quantity : 0;
      return total + itemTotal;
    }, 0);

    setOrderTotal(total);
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async () => {
    // Validate payment data
    if (!paymentData.screenshot || !paymentData.transactionId || !paymentData.paymentMethod) {
      Swal.fire("Error", "Please fill all payment details and upload screenshot", "error");
      return;
    }

    if (paymentData.paymentMethod === 'bank' && (!paymentData.accountName || !paymentData.accountNumber || !paymentData.bankName || !paymentData.ifscCode)) {
      Swal.fire("Error", "Please fill all bank details for bank transfer", "error");
      return;
    }

    if (paymentData.paymentMethod === 'upi' && !paymentData.upiId) {
      Swal.fire("Error", "Please provide UPI ID for UPI payment", "error");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const validItems = orderItems.filter(item => item.productId && item.quantity > 0);
      
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('items', JSON.stringify(validItems));
      formData.append('remarks', remarks);
      formData.append('paymentScreenshot', paymentData.screenshot);
      formData.append('transactionId', paymentData.transactionId);
      formData.append('paymentMethod', paymentData.paymentMethod);
      formData.append('accountName', paymentData.accountName);
      formData.append('accountNumber', paymentData.accountNumber);
      formData.append('bankName', paymentData.bankName);
      formData.append('ifscCode', paymentData.ifscCode);
      formData.append('upiId', paymentData.upiId);
      formData.append('totalAmount', orderTotal);

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        Swal.fire({
          title: "Order Submitted!",
          text: `Order ID: ${data.order.orderId}`,
          icon: "success",
          confirmButtonText: "OK"
        });
        
        // Reset form
        setOrderItems([{ productId: "", quantity: "" }]);
        setRemarks("");
        setPaymentData({
          screenshot: null,
          transactionId: "",
          paymentMethod: "",
          accountName: "",
          accountNumber: "",
          bankName: "",
          ifscCode: "",
          upiId: ""
        });
        setShowPaymentModal(false);
      } else {
        Swal.fire("Error", data.message || "Failed to submit order", "error");
      }
    } catch (error) {
      console.error('Error submitting order:', error);
      Swal.fire("Error", "Failed to submit order", "error");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-4">Dealership Order Request</h1>

      {/* Dealer Info */}
      {dealerInfo && (
        <section className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
          <h2 className="text-lg font-semibold text-orange-600 mb-2">Dealer Information</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-700">
            <div><strong>Name:</strong> {dealerInfo.name}</div>
            <div><strong>Company:</strong> {dealerInfo.company || 'N/A'}</div>
            <div><strong>Location:</strong> {dealerInfo.city}, {dealerInfo.state}</div>
          </div>
        </section>
      )}

      {/* Order Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <h2 className="text-lg font-semibold text-orange-600">Product Order</h2>

        {orderItems.map((item, index) => {
          const selectedProduct = products.find(p => p.id === item.productId);
          const priceInfo = selectedProduct ? getProductPrice(selectedProduct) : null;
          const itemTotal = priceInfo && item.quantity ? priceInfo.price * item.quantity : 0;

          return (
            <div key={index} className="border border-gray-200 rounded-lg p-6 bg-gray-50">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Product Selection - Takes more space */}
                <div className="lg:col-span-5">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Product</label>
                  <select
                    value={item.productId}
                    onChange={(e) => handleChange(index, "productId", e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    required
                  >
                    <option value="">Choose a product...</option>
                    {products.map((product) => {
                      const productPriceInfo = getProductPrice(product);
                      return (
                        <option key={product.id} value={product.id}>
                          {product.name} - ₹{productPriceInfo.price.toLocaleString()}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Quantity */}
                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => handleChange(index, "quantity", parseInt(e.target.value) || "")}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    placeholder="Qty"
                    min="1"
                    required
                  />
                </div>

                {/* Item Total */}
                <div className="lg:col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Item Total</label>
                  <div className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-blue-50 text-blue-800 font-bold text-lg">
                    ₹{itemTotal.toLocaleString()}
                  </div>
                  {priceInfo && item.quantity && (
                    <div className="text-xs text-gray-500 mt-1">
                      ₹{priceInfo.price.toLocaleString()} × {item.quantity}
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <div className="lg:col-span-2 flex items-end">
                  {index === 0 ? (
                    <button
                      type="button"
                      onClick={addNewItem}
                      className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
                    >
                      + Add Item
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Order Summary */}
        {orderItems.some(item => item.productId && item.quantity) && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold text-blue-800 mb-4 flex items-center">
              <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Order Summary
            </h3>
            <div className="space-y-3">
              {orderItems.filter(item => item.productId && item.quantity).map((item, index) => {
                const selectedProduct = products.find(p => p.id === item.productId);
                const priceInfo = selectedProduct ? getProductPrice(selectedProduct) : null;
                const itemTotal = priceInfo ? priceInfo.price * item.quantity : 0;
                const baseTotal = selectedProduct ? selectedProduct.basePrice * item.quantity : 0;
                const savings = baseTotal - itemTotal;
                
                return (
                  <div key={index} className="bg-white rounded-lg p-4 border border-blue-100">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-800">{selectedProduct?.name}</h4>
                        <div className="text-sm text-gray-600 mt-1">
                          <span>Quantity: {item.quantity}</span>
                          {priceInfo && (
                            <span className="ml-4">
                              Unit Price: ₹{priceInfo.price.toLocaleString()}
                              {priceInfo.isCustomPrice && (
                                <span className="ml-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Custom</span>
                              )}
                            </span>
                          )}
                        </div>
                        {savings > 0 && (
                          <div className="text-sm text-green-600 mt-1">
                            You save: ₹{savings.toLocaleString()} vs base price
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg text-blue-800">₹{itemTotal.toLocaleString()}</div>
                        {baseTotal > itemTotal && (
                          <div className="text-sm text-gray-500 line-through">₹{baseTotal.toLocaleString()}</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              
              <div className="border-t-2 border-blue-300 pt-4 mt-4">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xl font-bold text-blue-900">Total Amount:</span>
                    <div className="text-sm text-gray-600">
                      {orderItems.filter(item => item.productId && item.quantity).length} item(s)
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-900">
                      ₹{orderItems.reduce((total, item) => {
                        const selectedProduct = products.find(p => p.id === item.productId);
                        const priceInfo = selectedProduct ? getProductPrice(selectedProduct) : null;
                        const itemTotal = priceInfo && item.quantity ? priceInfo.price * item.quantity : 0;
                        return total + itemTotal;
                      }, 0).toLocaleString()}
                    </div>
                    {(() => {
                      const totalSavings = orderItems.reduce((savings, item) => {
                        const selectedProduct = products.find(p => p.id === item.productId);
                        const priceInfo = selectedProduct ? getProductPrice(selectedProduct) : null;
                        const itemTotal = priceInfo && item.quantity ? priceInfo.price * item.quantity : 0;
                        const baseTotal = selectedProduct ? selectedProduct.basePrice * item.quantity : 0;
                        return savings + (baseTotal - itemTotal);
                      }, 0);
                      
                      return totalSavings > 0 && (
                        <div className="text-sm text-green-600">
                          Total Savings: ₹{totalSavings.toLocaleString()}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm text-gray-600 mb-1">Additional Notes</label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full border rounded px-3 py-2"
            rows={3}
            placeholder="Any special instructions or delivery notes..."
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className={`px-6 py-2 text-white rounded ${
              loading 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            {loading ? "Submitting..." : "Submit Order Request"}
          </button>
        </div>
      </form>

      {/* Payment Modal */}
      {showPaymentModal && (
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

            {/* Total Amount */}
            <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-bold text-green-800 mb-2">Order Total</h3>
              <div className="text-3xl font-bold text-green-900">₹{orderTotal.toLocaleString()}</div>
            </div>

            {/* Company Bank Details & QR Code */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <h3 className="text-lg font-bold text-blue-800 mb-4">Payment Information</h3>
              
              <div className="grid md:grid-cols-2 gap-6">
                {/* QR Code */}
                <div className="text-center">
                  <h4 className="font-semibold text-blue-700 mb-3">Scan QR Code to Pay</h4>
                  <div className="bg-white p-4 rounded-lg border-2 border-blue-300 inline-block">
                    {/* Replace this with your actual QR code */}
                    <div className="w-40 h-40 bg-gray-200 flex items-center justify-center text-gray-500">
                      QR Code
                    </div>
                  </div>
                </div>

                {/* Bank Details */}
                <div>
                  <h4 className="font-semibold text-blue-700 mb-3">Bank Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><strong>Bank Name:</strong> State Bank of India</div>
                    <div><strong>Account Name:</strong> Mahaveer Agro Dealership</div>
                    <div><strong>Account Number:</strong> 1234567890123456</div>
                    <div><strong>IFSC Code:</strong> SBIN0001234</div>
                    <div><strong>UPI ID:</strong> mahaveer@sbi</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Form */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Upload Payment Proof</h3>
              
              {/* Payment Screenshot */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Screenshot *
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPaymentData({...paymentData, screenshot: e.target.files[0]})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                />
              </div>

              {/* Transaction ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transaction ID *
                </label>
                <input
                  type="text"
                  value={paymentData.transactionId}
                  onChange={(e) => setPaymentData({...paymentData, transactionId: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  placeholder="Enter transaction ID"
                  required
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method *
                </label>
                <select
                  value={paymentData.paymentMethod}
                  onChange={(e) => setPaymentData({...paymentData, paymentMethod: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  required
                >
                  <option value="">Select Payment Method</option>
                  <option value="upi">UPI Payment</option>
                  <option value="bank">Bank Transfer</option>
                </select>
              </div>

              {/* UPI ID (conditional) */}
              {paymentData.paymentMethod === 'upi' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your UPI ID *
                  </label>
                  <input
                    type="text"
                    value={paymentData.upiId}
                    onChange={(e) => setPaymentData({...paymentData, upiId: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    placeholder="yourname@paytm"
                    required
                  />
                </div>
              )}

              {/* Bank Details (conditional) */}
              {paymentData.paymentMethod === 'bank' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Your Bank Details *</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Account Name *
                      </label>
                      <input
                        type="text"
                        value={paymentData.accountName}
                        onChange={(e) => setPaymentData({...paymentData, accountName: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder="Account Holder Name"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Account Number *
                      </label>
                      <input
                        type="text"
                        value={paymentData.accountNumber}
                        onChange={(e) => setPaymentData({...paymentData, accountNumber: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder="Account Number"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bank Name *
                      </label>
                      <input
                        type="text"
                        value={paymentData.bankName}
                        onChange={(e) => setPaymentData({...paymentData, bankName: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder="Bank Name"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        IFSC Code *
                      </label>
                      <input
                        type="text"
                        value={paymentData.ifscCode}
                        onChange={(e) => setPaymentData({...paymentData, ifscCode: e.target.value.toUpperCase()})}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder="IFSC Code"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={handlePaymentSubmit}
                disabled={loading}
                className={`px-6 py-2 rounded-lg text-white transition ${
                  loading 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {loading ? "Submitting..." : "Submit Order with Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
