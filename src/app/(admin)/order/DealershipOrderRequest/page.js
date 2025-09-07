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

    setLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          items: validItems,
          remarks
        })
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
                          {product.name}
                        </option>
                      );
                    })}
                  </select>
                  
                  {/* Price Information Display */}
                  {priceInfo && selectedProduct && (
                    <div className="mt-3 p-3 bg-white border border-gray-200 rounded-lg">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600">Base Price:</span>
                          <div className="font-semibold text-gray-800">₹{selectedProduct.basePrice?.toLocaleString()}</div>
                        </div>
                        <div>
                          <span className="text-gray-600">{priceInfo.label}:</span>
                          <div className={`font-semibold ${priceInfo.isCustomPrice ? 'text-green-600' : 'text-blue-600'}`}>
                            ₹{priceInfo.price.toLocaleString()}
                            {priceInfo.isCustomPrice && (
                              <span className="ml-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Custom</span>
                            )}
                          </div>
                        </div>
                        {priceInfo.isCustomPrice && selectedProduct.basePrice && (
                          <div className="col-span-2">
                            <span className="text-gray-600">You Save:</span>
                            <div className="font-semibold text-red-600">
                              ₹{(selectedProduct.basePrice - priceInfo.price).toLocaleString()} 
                              <span className="text-xs ml-1">
                                ({(((selectedProduct.basePrice - priceInfo.price) / selectedProduct.basePrice) * 100).toFixed(1)}% off)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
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
    </div>
  );
}
