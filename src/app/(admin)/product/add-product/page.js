"use client";
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaUpload, FaTimes, FaImage } from "react-icons/fa";

export default function AddProductPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    // Dealership pricing
    dealershipPrice: "",
    dealershipDiscount: "",
    dealershipDiscountPrice: "",
    // Customer pricing
    customerPrice: "",
    customerDiscount: "",
    customerDiscountPrice: "",
    // Tax information
    gst: "",
    hsnCode: "",
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/product-categories', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        setCategories(result.categories || []);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Function to calculate discounted price
  const calculateDiscountedPrice = (price, discount) => {
    const priceValue = parseFloat(price) || 0;
    const discountValue = parseFloat(discount) || 0;
    
    if (priceValue > 0 && discountValue >= 0) {
      const discountAmount = (priceValue * discountValue) / 100;
      return (priceValue - discountAmount).toFixed(2);
    }
    return "";
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      // Auto-calculate dealership discount price
      if (name === 'dealershipPrice' || name === 'dealershipDiscount') {
        const price = name === 'dealershipPrice' ? value : prev.dealershipPrice;
        const discount = name === 'dealershipDiscount' ? value : prev.dealershipDiscount;
        newData.dealershipDiscountPrice = calculateDiscountedPrice(price, discount);
      }
      
      // Auto-calculate customer discount price
      if (name === 'customerPrice' || name === 'customerDiscount') {
        const price = name === 'customerPrice' ? value : prev.customerPrice;
        const discount = name === 'customerDiscount' ? value : prev.customerDiscount;
        newData.customerDiscountPrice = calculateDiscountedPrice(price, discount);
      }
      
      return newData;
    });
  };

  // Handle manual discount price change and auto-calculate discount percentage
  const handleDiscountPriceChange = (e, type) => {
    const { value } = e.target;
    const discountPrice = parseFloat(value) || 0;
    const price = parseFloat(formData[`${type}Price`]) || 0;
    
    setFormData(prev => {
      const newData = { ...prev, [`${type}DiscountPrice`]: value };
      
      // Auto-calculate discount percentage when discount price changes
      if (price > 0 && discountPrice >= 0 && discountPrice <= price) {
        const discountAmount = price - discountPrice;
        const discountPercentage = ((discountAmount / price) * 100).toFixed(2);
        newData[`${type}Discount`] = discountPercentage;
      }
      
      return newData;
    });
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        Swal.fire("Error", "Please select a valid image file!", "error");
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        Swal.fire("Error", "Image size should be less than 5MB!", "error");
        return;
      }

      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name?.trim() || !formData.category || !formData.dealershipPrice || 
        !formData.customerPrice || !formData.hsnCode?.trim() || !selectedImage) {
      Swal.fire("Error", "Please fill all required fields: Name, Category, Prices, HSN Code, and select an image!", "error");
      return;
    }

    const dPrice = parseFloat(formData.dealershipPrice);
    if (isNaN(dPrice) || dPrice <= 0) {
      Swal.fire("Error", "Dealership price must be greater than 0!", "error");
      return;
    }

    const cPrice = parseFloat(formData.customerPrice);
    if (isNaN(cPrice) || cPrice <= 0) {
      Swal.fire("Error", "Customer price must be greater than 0!", "error");
      return;
    }

    const dDiscount = parseFloat(formData.dealershipDiscount !== "" && formData.dealershipDiscount !== undefined ? formData.dealershipDiscount : 0);
    if (isNaN(dDiscount) || dDiscount < 0 || dDiscount > 100) {
      Swal.fire("Error", "Dealership discount must be between 0 and 100!", "error");
      return;
    }

    const cDiscount = parseFloat(formData.customerDiscount !== "" && formData.customerDiscount !== undefined ? formData.customerDiscount : 0);
    if (isNaN(cDiscount) || cDiscount < 0 || cDiscount > 100) {
      Swal.fire("Error", "Customer discount must be between 0 and 100!", "error");
      return;
    }

    const gst = parseFloat(formData.gst !== "" && formData.gst !== undefined ? formData.gst : 0);
    if (isNaN(gst) || gst < 0 || gst > 100) {
      Swal.fire("Error", "GST must be between 0 and 100!", "error");
      return;
    }

    const dDiscountPrice = formData.dealershipDiscountPrice || calculateDiscountedPrice(dPrice, dDiscount);
    const cDiscountPrice = formData.customerDiscountPrice || calculateDiscountedPrice(cPrice, cDiscount);

    setIsLoading(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      // Create FormData for file upload
      const submitData = new FormData();
      submitData.append('name', formData.name.trim());
      submitData.append('category', formData.category);
      submitData.append('dealershipPrice', formData.dealershipPrice);
      submitData.append('dealershipDiscount', dDiscount.toString());
      submitData.append('dealershipDiscountPrice', dDiscountPrice.toString());
      submitData.append('customerPrice', formData.customerPrice);
      submitData.append('customerDiscount', cDiscount.toString());
      submitData.append('customerDiscountPrice', cDiscountPrice.toString());
      submitData.append('gst', gst.toString());
      submitData.append('hsnCode', formData.hsnCode.trim());
      submitData.append('image', selectedImage);

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: submitData,
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Product added successfully!", "success");
        
        // Reset form
        setFormData({
          name: "",
          category: "",
          dealershipPrice: "",
          dealershipDiscount: "",
          dealershipDiscountPrice: "",
          customerPrice: "",
          customerDiscount: "",
          customerDiscountPrice: "",
          gst: "",
          hsnCode: "",
        });
        removeImage();
      } else {
        Swal.fire("Error", result.message || "Failed to add product!", "error");
      }
    } catch (error) {
      console.error('Error adding product:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Add New Product</h1>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Product Image Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-3">Product Image *</label>
          <div className="space-y-4">
            {/* Upload Area */}
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-400 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
              <FaUpload className="mx-auto h-12 w-12 text-gray-400 mb-3" />
              <p className="text-sm text-gray-600">
                Click to upload product image or drag and drop
              </p>
              <p className="text-xs text-gray-500 mt-1">
                PNG, JPG, GIF up to 5MB
              </p>
            </div>

            {/* Image Preview */}
            {imagePreview && (
              <div className="relative inline-block">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-32 h-32 object-cover rounded-lg border"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                >
                  <FaTimes size={12} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Product Details */}
        <div className="grid gap-6">
          {/* Product Name */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Product Name *</label>
            <input
              type="text"
              name="name"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter product name"
              required
              disabled={isLoading}
            />
          </div>

          {/* Product Category */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Product Category *</label>
            <select
              name="category"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              value={formData.category}
              onChange={handleInputChange}
              required
              disabled={isLoading}
            >
              <option value="">-- Select Category --</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Dealership Pricing Section */}
          <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
            <h3 className="text-lg font-semibold text-orange-800 mb-4">Dealership Pricing (For Dealers/Distributors)</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Price (₹) *</label>
                <input
                  type="number"
                  name="dealershipPrice"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.dealershipPrice}
                  onChange={handleInputChange}
                  placeholder="Enter dealership price"
                  min="0"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount (%) *</label>
                <input
                  type="number"
                  name="dealershipDiscount"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.dealershipDiscount}
                  onChange={handleInputChange}
                  placeholder="Enter discount percentage"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount Price (₹) *</label>
                <input
                  type="number"
                  name="dealershipDiscountPrice"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.dealershipDiscountPrice}
                  onChange={(e) => handleDiscountPriceChange(e, 'dealership')}
                  placeholder="Auto-calculated or enter manually"
                  min="0"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
                {formData.dealershipPrice && formData.dealershipDiscount && (
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-calculated from dealership price and discount
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Customer Pricing Section */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-800 mb-4">Customer Pricing (For Company Direct Sales)</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Customer Price (₹) *</label>
                <input
                  type="number"
                  name="customerPrice"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.customerPrice}
                  onChange={handleInputChange}
                  placeholder="Enter customer price"
                  min="0"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount (%) *</label>
                <input
                  type="number"
                  name="customerDiscount"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.customerDiscount}
                  onChange={handleInputChange}
                  placeholder="Enter discount percentage"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount Price (₹) *</label>
                <input
                  type="number"
                  name="customerDiscountPrice"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.customerDiscountPrice}
                  onChange={(e) => handleDiscountPriceChange(e, 'customer')}
                  placeholder="Auto-calculated or enter manually"
                  min="0"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
                {formData.customerPrice && formData.customerDiscount && (
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-calculated from customer price and discount
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Tax Information Section */}
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <h3 className="text-lg font-semibold text-green-800 mb-4">Tax Information</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">GST (%) *</label>
                <input
                  type="number"
                  name="gst"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  value={formData.gst}
                  onChange={handleInputChange}
                  placeholder="Enter GST percentage"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">HSN Code *</label>
                <input
                  type="text"
                  name="hsnCode"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  value={formData.hsnCode}
                  onChange={handleInputChange}
                  placeholder="Enter HSN Code"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
          </div>

          {/* Price Summary Display */}
          {(formData.dealershipPrice || formData.customerPrice) && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="font-medium text-gray-800 mb-4">Price Summary</h3>
              <div className="grid sm:grid-cols-2 gap-6">
                {/* Dealership Summary */}
                {formData.dealershipPrice && (
                  <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                    <h4 className="font-semibold text-orange-800 mb-2">Dealership Pricing</h4>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Price:</span>
                        <span className="font-semibold">₹{parseFloat(formData.dealershipPrice).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Discount:</span>
                        <span className="font-semibold text-orange-600">{formData.dealershipDiscount}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Final Price:</span>
                        <span className="font-semibold text-green-600">₹{parseFloat(formData.dealershipDiscountPrice).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Customer Summary */}
                {formData.customerPrice && (
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-800 mb-2">Customer Pricing</h4>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Price:</span>
                        <span className="font-semibold">₹{parseFloat(formData.customerPrice).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Discount:</span>
                        <span className="font-semibold text-blue-600">{formData.customerDiscount}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Final Price:</span>
                        <span className="font-semibold text-green-600">₹{parseFloat(formData.customerDiscountPrice).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Tax Information */}
              {(formData.gst || formData.hsnCode) && (
                <div className="mt-4 bg-green-50 p-3 rounded-lg border border-green-200">
                  <h4 className="font-semibold text-green-800 mb-2">Tax Information</h4>
                  <div className="grid sm:grid-cols-2 gap-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">GST:</span>
                      <span className="font-semibold text-green-600">{formData.gst}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">HSN Code:</span>
                      <span className="font-semibold text-green-600">{formData.hsnCode}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={isLoading}
            className={`px-8 py-3 rounded-lg font-medium transition-colors ${
              isLoading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-orange-600 hover:bg-orange-700'
            } text-white flex items-center gap-2`}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Adding Product...
              </>
            ) : (
              <>
                <FaImage />
                Add Product
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
