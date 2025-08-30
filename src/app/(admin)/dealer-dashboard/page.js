"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaSpinner } from "react-icons/fa";

export default function DealerDashboard() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const [dealerId, setDealerId] = useState(null);

  useEffect(() => {
    fetchUserInfo();
    fetchProducts();
  }, []);

  const fetchUserInfo = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }

      // Decode token to get user info (simplified)
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUserRole(data.user.role);
        setDealerId(data.user.dealerId);
      }
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/products');
      const data = await response.json();

      if (data.success) {
        setProducts(data.data);
      } else {
        console.error('Failed to fetch products:', data.message);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProductPrice = (product) => {
    if (userRole === 'dealer') {
      return product.dealerPrice || product.basePrice * 0.9;
    } else if (userRole === 'distributor') {
      return product.distributorPrice || product.basePrice * 0.85;
    }
    return product.basePrice; // Default price for other roles
  };

  const getPriceLabel = () => {
    if (userRole === 'dealer') {
      return 'Dealer Price';
    } else if (userRole === 'distributor') {
      return 'Distributor Price';
    }
    return 'Base Price';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dealer Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Welcome! You are viewing products as a <span className="font-semibold text-orange-600">{userRole}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <div key={product._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-w-16 aspect-h-9">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
              </div>
              
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {product.name}
                </h3>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Base Price:</span>
                    <span className="text-sm text-gray-900 font-medium">
                      ₹{product.basePrice?.toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">{getPriceLabel()}:</span>
                    <span className="text-lg font-bold text-orange-600">
                      ₹{getProductPrice(product)?.toLocaleString()}
                    </span>
                  </div>
                  
                  {userRole === 'dealer' && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Distributor Price:</span>
                      <span className="text-sm text-gray-900 font-medium">
                        ₹{(product.distributorPrice || product.basePrice * 0.85)?.toLocaleString()}
                      </span>
                    </div>
                  )}
                  
                  {userRole === 'distributor' && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Dealer Price:</span>
                      <span className="text-sm text-gray-900 font-medium">
                        ₹{(product.dealerPrice || product.basePrice * 0.9)?.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="mt-4">
                  <button
                    onClick={() => {
                      Swal.fire({
                        title: 'Product Details',
                        html: `
                          <div class="text-left">
                            <p><strong>Name:</strong> ${product.name}</p>
                            <p><strong>Base Price:</strong> ₹${product.basePrice?.toLocaleString()}</p>
                            <p><strong>${getPriceLabel()}:</strong> ₹${getProductPrice(product)?.toLocaleString()}</p>
                            <p><strong>Base Discount:</strong> ${product.baseDiscount}%</p>
                          </div>
                        `,
                        confirmButtonColor: '#ea580c',
                      });
                    }}
                    className="w-full bg-orange-600 text-white py-2 px-4 rounded-md hover:bg-orange-700 transition-colors"
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {products.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No products available at the moment.</p>
          </div>
        )}
      </div>
    </div>
  );
}
