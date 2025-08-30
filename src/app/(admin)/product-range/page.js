"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import Swal from "sweetalert2";
import { FaSpinner } from "react-icons/fa";

export default function Page() {
  // 🔹 State Management
  const [products, setProducts] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // 🔹 New Product State
  const [newProduct, setNewProduct] = useState({
    id: "",
    name: "",
    basePrice: "",
    baseDiscount: 0,
    status: "pending",
    image: "",
  });

  const [showForm, setShowForm] = useState(false);

  // 🔹 Fetch Products on Component Mount
  useEffect(() => {
    fetchProducts();
  }, []);

  // 🔹 Fetch Available Products from API
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        setError('Authorization token not found');
        return;
      }

      const response = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setAvailableProducts(data.products || []);
        // Filter to show only active products as current range
        setProducts(data.products?.filter(p => p.isActive) || []);
      } else {
        setError(data.message || 'Failed to fetch products');
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Status Colors
  const getStatusColor = (isActive) => {
    return isActive 
      ? "bg-green-100 text-green-700"
      : "bg-red-100 text-red-700";
  };

  const formatStatus = (isActive) => isActive ? "Active" : "Inactive";

  // 🔹 Handle Product Select
  const handleProductSelect = (e) => {
    const selectedId = e.target.value;
    const selectedProduct = availableProducts.find((p) => p._id === selectedId);
    if (selectedProduct) {
      setNewProduct({
        ...newProduct,
        id: selectedProduct._id,
        name: selectedProduct.name,
        basePrice: selectedProduct.basePrice,
        baseDiscount: selectedProduct.baseDiscount,
        image: selectedProduct.image,
      });
    }
  };

  // 🔹 Toggle Product Status
  const handleToggleStatus = async (productId, currentStatus) => {
    try {
      setSubmitting(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      const response = await fetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          isActive: !currentStatus 
        }),
      });

      const data = await response.json();

      if (data.success) {
        await Swal.fire({
          title: 'Success!',
          text: `Product ${!currentStatus ? 'activated' : 'deactivated'} successfully`,
          icon: 'success',
          confirmButtonColor: '#10b981',
        });
        
        // Refresh the products list
        await fetchProducts();
      } else {
        throw new Error(data.message || 'Failed to update product status');
      }
    } catch (err) {
      console.error('Error updating product status:', err);
      await Swal.fire({
        title: 'Error!',
        text: err.message || 'Failed to update product status',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="text-center">
          <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchProducts}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-white max-w-6xl mx-auto shadow-xl rounded-2xl space-y-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h4 className="text-3xl font-extrabold text-orange-700">
            Product Range Management
          </h4>
          <p className="text-gray-500 mt-2">
            Manage product availability and status.
          </p>
          <span className="text-sm text-gray-600">
            Total: {products.length} active products
          </span>
        </div>

        {/* Refresh Button */}
        <button
          onClick={fetchProducts}
          disabled={loading}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg shadow hover:bg-orange-700 transition disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <FaSpinner className="animate-spin" /> : null}
          Refresh Products
        </button>
      </div>

      {/* Product List View */}
      <div className="bg-white shadow-md rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-orange-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Image
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Product Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Base Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Base Discount
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {products.map((product) => (
                <tr key={product._id} className="hover:bg-orange-50 transition">
                  {/* Image */}
                  <td className="px-6 py-4 text-sm font-medium text-orange-700">
                    <div className="w-16 h-16 relative">
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-cover rounded-lg"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div 
                        className="w-full h-full bg-gray-200 rounded-lg flex items-center justify-center text-gray-400 text-xs"
                        style={{ display: product.image ? 'none' : 'flex' }}
                      >
                        No Image
                      </div>
                    </div>
                  </td>

                  {/* Name */}
                  <td className="px-6 py-4 text-sm text-gray-800 font-semibold">
                    {product.name}
                  </td>

                  {/* Base Price */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    ₹{product.basePrice?.toLocaleString() || 'N/A'}
                  </td>

                  {/* Base Discount */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {product.baseDiscount || 0}%
                  </td>

                  {/* Status */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                        product.isActive
                      )}`}
                    >
                      {formatStatus(product.isActive)}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleToggleStatus(product._id, product.isActive)}
                      disabled={submitting}
                      className={`text-sm px-4 py-2 rounded-lg transition font-medium flex items-center gap-2 mx-auto ${
                        product.isActive
                          ? 'bg-red-600 hover:bg-red-700 text-white'
                          : 'bg-green-600 hover:bg-green-700 text-white'
                      } disabled:opacity-50`}
                    >
                      {submitting ? <FaSpinner className="animate-spin" /> : null}
                      {product.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Empty State */}
      {products.length === 0 && !loading && (
        <div className="text-center text-gray-400 py-8">
          <p className="text-lg">No active products found.</p>
          <p className="text-sm mt-2">Add products from the Product Management section.</p>
        </div>
      )}
    </div>
  );
}
