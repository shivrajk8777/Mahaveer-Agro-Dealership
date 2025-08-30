"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function DealershipOrderRequest() {
  const [orderItems, setOrderItems] = useState([{ productId: "", quantity: "" }]);
  const [remarks, setRemarks] = useState("");
  const [products, setProducts] = useState([]);
  const [dealerInfo, setDealerInfo] = useState(null);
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

        {orderItems.map((item, index) => (
          <div key={index} className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Select Product</label>
              <select
                value={item.productId}
                onChange={(e) => handleChange(index, "productId", e.target.value)}
                className="w-full border rounded px-3 py-2"
                required
              >
                <option value="">Select Product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} - ₹{product.basePrice}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">Quantity</label>
              <input
                type="number"
                value={item.quantity}
                onChange={(e) => handleChange(index, "quantity", parseInt(e.target.value) || "")}
                className="w-full border rounded px-3 py-2"
                placeholder="e.g. 5"
                min="1"
                required
              />
            </div>

            <div className="flex items-end gap-2">
              {index === 0 ? (
                <button
                  type="button"
                  onClick={addNewItem}
                  className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 text-sm"
                >
                  + Add Item
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}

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
