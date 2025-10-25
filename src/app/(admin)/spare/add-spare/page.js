"use client";
import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaUpload, FaTimes, FaImage } from "react-icons/fa";

export default function AddSparePage() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    basePrice: "",
    baseDiscount: "",
    discountedPrice: "",
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setIsLoadingCategories(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/spare-categories', {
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
    } finally {
      setIsLoadingCategories(false);
    }
  };

  // Calculate discounted price based on base price and discount
  const calculateDiscountedPrice = (basePrice, baseDiscount) => {
    const price = parseFloat(basePrice) || 0;
    const discount = parseFloat(baseDiscount) || 0;
    return price * (1 - discount / 100);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      // Auto-calculate discounted price when base price or discount changes
      if (name === 'basePrice' || name === 'baseDiscount') {
        newData.discountedPrice = calculateDiscountedPrice(
          name === 'basePrice' ? value : prev.basePrice,
          name === 'baseDiscount' ? value : prev.baseDiscount
        ).toFixed(2);
      }
      
      return newData;
    });
  };

  // Handle discounted price change to auto-calculate discount percentage
  const handleDiscountedPriceChange = (e) => {
    const { value } = e.target;
    const discountedPrice = parseFloat(value) || 0;
    const basePrice = parseFloat(formData.basePrice) || 0;
    
    if (basePrice > 0) {
      const calculatedDiscount = ((basePrice - discountedPrice) / basePrice) * 100;
      setFormData(prev => ({
        ...prev,
        discountedPrice: value,
        baseDiscount: Math.max(0, Math.min(100, calculatedDiscount)).toFixed(2)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        discountedPrice: value
      }));
    }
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
    if (!formData.name || !formData.category || !formData.basePrice || !formData.discountedPrice || !selectedImage) {
      Swal.fire("Error", "Please fill all fields, select a category and an image!", "error");
      return;
    }

    if (parseFloat(formData.basePrice) <= 0) {
      Swal.fire("Error", "Base price must be greater than 0!", "error");
      return;
    }

    if (parseFloat(formData.baseDiscount) < 0 || parseFloat(formData.baseDiscount) > 100) {
      Swal.fire("Error", "Base discount must be between 0 and 100%!", "error");
      return;
    }

    if (parseFloat(formData.discountedPrice) < 0) {
      Swal.fire("Error", "Discounted price cannot be negative!", "error");
      return;
    }

    if (parseFloat(formData.discountedPrice) > parseFloat(formData.basePrice)) {
      Swal.fire("Error", "Discounted price cannot be greater than base price!", "error");
      return;
    }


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
      submitData.append('basePrice', formData.basePrice);
      submitData.append('baseDiscount', formData.baseDiscount || '0');
      submitData.append('discountedPrice', formData.discountedPrice);
      submitData.append('image', selectedImage);

      console.log('Submitting category:', formData.category);
      console.log('FormData entries:', Array.from(submitData.entries()));

      const response = await fetch('/api/spares', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: submitData,
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Spare added successfully!", "success");
        
        // Reset form
        setFormData({ name: "", category: "", basePrice: "", baseDiscount: "", discountedPrice: "" });
        removeImage();
      } else {
        Swal.fire("Error", result.message || "Failed to add spare!", "error");
      }
    } catch (error) {
      console.error('Error adding spare:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Add New Spare</h1>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Spare Image Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-3">Spare Image *</label>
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
                Click to upload spare image or drag and drop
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

        {/* Spare Details */}
        <div className="grid gap-6">
          {/* Spare Name */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Spare Name *</label>
            <input
              type="text"
              name="name"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter spare name"
              required
              disabled={isLoading}
            />
          </div>

          {/* Spare Category */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Spare Category *</label>
            <select
              name="category"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              value={formData.category}
              onChange={handleInputChange}
              disabled={isLoading || isLoadingCategories}
              required
            >
              <option value="">-- Select Category --</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {isLoadingCategories && (
              <p className="text-xs text-gray-500 mt-1">Loading categories...</p>
            )}
            {categories.length === 0 && !isLoadingCategories && (
              <p className="text-xs text-orange-600 mt-1">No categories available. Please create a category first.</p>
            )}
          </div>

          {/* Pricing Details */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Base Price (₹) *</label>
              <input
                type="number"
                name="basePrice"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                value={formData.basePrice}
                onChange={handleInputChange}
                placeholder="Enter base price"
                min="0"
                step="0.01"
                required
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Base Discount (%) *</label>
              <input
                type="number"
                name="baseDiscount"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                value={formData.baseDiscount}
                onChange={handleInputChange}
                placeholder="Enter discount percentage"
                min="0"
                max="100"
                step="0.01"
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Discounted Price (₹) *</label>
              <input
                type="number"
                name="discountedPrice"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                value={formData.discountedPrice}
                onChange={handleDiscountedPriceChange}
                placeholder="Auto-calculated"
                min="0"
                step="0.01"
                required
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Price Summary */}
          {formData.basePrice && formData.discountedPrice && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-orange-800 mb-2">Price Summary</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Base Price:</span>
                  <span className="ml-2 font-medium text-gray-900">₹{parseFloat(formData.basePrice || 0).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-gray-600">Discount:</span>
                  <span className="ml-2 font-medium text-orange-600">{parseFloat(formData.baseDiscount || 0).toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-gray-600">Final Price:</span>
                  <span className="ml-2 font-medium text-green-600">₹{parseFloat(formData.discountedPrice || 0).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-gray-600">Discount Amount:</span>
                  <span className="ml-2 font-medium text-red-600">₹{((parseFloat(formData.basePrice || 0)) - (parseFloat(formData.discountedPrice || 0))).toLocaleString()}</span>
                </div>
              </div>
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
                Adding Spare...
              </>
            ) : (
              <>
                <FaImage />
                Add Spare
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
