"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FaEdit, FaTrash, FaFileExcel, FaFilePdf, FaImage, FaTimes, FaUpload, FaPlus } from "react-icons/fa";
import { CiSearch } from "react-icons/ci";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";

export default function AllProductsPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editFormData, setEditFormData] = useState({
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
    description: "",
  });
  const [newImage, setNewImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Add Product Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [addFormData, setAddFormData] = useState({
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
    description: "",
  });
  const [addImage, setAddImage] = useState(null);
  const [addImagePreview, setAddImagePreview] = useState(null);

  useEffect(() => {
    fetchProducts();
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

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        console.log('Received products data:', result.products);
        console.log('First product createdBy:', result.products[0]?.createdBy);
        console.log('First product updatedBy:', result.products[0]?.updatedBy);
        setProducts(result.products || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch products!", "error");
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = (products || []).filter((p) => {
    if (!p || p.isActive === false) return false;
    const matchesSearch = p?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || p?.category?._id === selectedCategory || p?.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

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

  const handleEdit = (product) => {
    setEditingProduct(product);
    
    setEditFormData({
      name: product.name || "",
      category: product.category?._id || product.category || "",
      // Dealership pricing
      dealershipPrice: (product.dealershipPrice || 0).toString(),
      dealershipDiscount: (product.dealershipDiscount || 0).toString(),
      dealershipDiscountPrice: (product.dealershipDiscountPrice || 0).toString(),
      // Customer pricing
      customerPrice: (product.customerPrice || 0).toString(),
      customerDiscount: (product.customerDiscount || 0).toString(),
      customerDiscountPrice: (product.customerDiscountPrice || 0).toString(),
      // Tax information
      gst: (product.gst || 0).toString(),
      hsnCode: product.hsnCode || "",
      description: product.description || "",
    });
    setImagePreview(product.image);
    setNewImage(null);
  };

  const handleCancelEdit = () => {
    setEditingProduct(null);
    setEditFormData({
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
      description: "",
    });
    setNewImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        Swal.fire("Error", "Please select a valid image file!", "error");
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        Swal.fire("Error", "Image size should be less than 5MB!", "error");
        return;
      }

      setNewImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!editFormData.name?.trim() || !editFormData.category || !editFormData.dealershipPrice || 
        !editFormData.customerPrice || !editFormData.hsnCode?.trim()) {
      Swal.fire("Error", "Please fill all required fields: Name, Category, Prices, and HSN Code!", "error");
      return;
    }

    const dPrice = parseFloat(editFormData.dealershipPrice);
    if (isNaN(dPrice) || dPrice <= 0) {
      Swal.fire("Error", "Dealership price must be greater than 0!", "error");
      return;
    }

    const cPrice = parseFloat(editFormData.customerPrice);
    if (isNaN(cPrice) || cPrice <= 0) {
      Swal.fire("Error", "Customer price must be greater than 0!", "error");
      return;
    }

    const dDiscount = parseFloat(editFormData.dealershipDiscount !== "" && editFormData.dealershipDiscount !== undefined ? editFormData.dealershipDiscount : 0);
    if (isNaN(dDiscount) || dDiscount < 0 || dDiscount > 100) {
      Swal.fire("Error", "Dealership discount must be between 0 and 100!", "error");
      return;
    }

    const cDiscount = parseFloat(editFormData.customerDiscount !== "" && editFormData.customerDiscount !== undefined ? editFormData.customerDiscount : 0);
    if (isNaN(cDiscount) || cDiscount < 0 || cDiscount > 100) {
      Swal.fire("Error", "Customer discount must be between 0 and 100!", "error");
      return;
    }

    const gst = parseFloat(editFormData.gst !== "" && editFormData.gst !== undefined ? editFormData.gst : 0);
    if (isNaN(gst) || gst < 0 || gst > 100) {
      Swal.fire("Error", "GST must be between 0 and 100!", "error");
      return;
    }

    const dDiscountPrice = editFormData.dealershipDiscountPrice || calculateDiscountedPrice(dPrice, dDiscount);
    const cDiscountPrice = editFormData.customerDiscountPrice || calculateDiscountedPrice(cPrice, cDiscount);

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      const formData = new FormData();
      formData.append('name', editFormData.name.trim());
      formData.append('category', editFormData.category);
      formData.append('dealershipPrice', editFormData.dealershipPrice);
      formData.append('dealershipDiscount', dDiscount.toString());
      formData.append('dealershipDiscountPrice', dDiscountPrice.toString());
      formData.append('customerPrice', editFormData.customerPrice);
      formData.append('customerDiscount', cDiscount.toString());
      formData.append('customerDiscountPrice', cDiscountPrice.toString());
      formData.append('gst', gst.toString());
      formData.append('hsnCode', editFormData.hsnCode.trim());
      formData.append('description', (editFormData.description || '').trim());
      
      if (newImage) {
        formData.append('image', newImage);
      }

      const response = await fetch(`/api/products/${editingProduct._id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Product updated successfully!", "success");
        handleCancelEdit();
        fetchProducts();
      } else {
        Swal.fire("Error", result.message || "Failed to update product!", "error");
      }
    } catch (error) {
      console.error('Error updating product:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (product) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Do you want to delete "${product.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch(`/api/products/${product._id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          // Optimistically remove from state immediately
          setProducts(prev => prev.filter(p => p._id !== product._id));
          Swal.fire("Deleted!", "Product has been deleted.", "success");
          fetchProducts();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete product!", "error");
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        Swal.fire("Error", "Something went wrong!", "error");
      }
    }
  };

  // Add Product Modal Handlers
  const handleOpenAddModal = () => {
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setAddFormData({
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
      description: "",
    });
    setAddImage(null);
    setAddImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddInputChange = (e) => {
    const { name, value } = e.target;
    
    setAddFormData(prev => {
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

  const handleAddDiscountPriceChange = (e, type) => {
    const { value } = e.target;
    const discountPrice = parseFloat(value) || 0;
    const price = parseFloat(addFormData[`${type}Price`]) || 0;
    
    setAddFormData(prev => {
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

  const handleAddImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        Swal.fire("Error", "Please select a valid image file!", "error");
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        Swal.fire("Error", "Image size should be less than 5MB!", "error");
        return;
      }

      setAddImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setAddImagePreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const removeAddImage = () => {
    setAddImage(null);
    setAddImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!addFormData.name?.trim() || !addFormData.category || !addFormData.dealershipPrice || 
        !addFormData.customerPrice || !addFormData.hsnCode?.trim() || !addImage) {
      Swal.fire("Error", "Please fill all required fields: Name, Category, Prices, HSN Code, and select an image!", "error");
      return;
    }

    const dPrice = parseFloat(addFormData.dealershipPrice);
    if (isNaN(dPrice) || dPrice <= 0) {
      Swal.fire("Error", "Dealership price must be greater than 0!", "error");
      return;
    }

    const cPrice = parseFloat(addFormData.customerPrice);
    if (isNaN(cPrice) || cPrice <= 0) {
      Swal.fire("Error", "Customer price must be greater than 0!", "error");
      return;
    }

    const dDiscount = parseFloat(addFormData.dealershipDiscount !== "" && addFormData.dealershipDiscount !== undefined ? addFormData.dealershipDiscount : 0);
    if (isNaN(dDiscount) || dDiscount < 0 || dDiscount > 100) {
      Swal.fire("Error", "Dealership discount must be between 0 and 100!", "error");
      return;
    }

    const cDiscount = parseFloat(addFormData.customerDiscount !== "" && addFormData.customerDiscount !== undefined ? addFormData.customerDiscount : 0);
    if (isNaN(cDiscount) || cDiscount < 0 || cDiscount > 100) {
      Swal.fire("Error", "Customer discount must be between 0 and 100!", "error");
      return;
    }

    const gst = parseFloat(addFormData.gst !== "" && addFormData.gst !== undefined ? addFormData.gst : 0);
    if (isNaN(gst) || gst < 0 || gst > 100) {
      Swal.fire("Error", "GST must be between 0 and 100!", "error");
      return;
    }

    const dDiscountPrice = addFormData.dealershipDiscountPrice || calculateDiscountedPrice(dPrice, dDiscount);
    const cDiscountPrice = addFormData.customerDiscountPrice || calculateDiscountedPrice(cPrice, cDiscount);

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      const submitData = new FormData();
      submitData.append('name', addFormData.name.trim());
      submitData.append('category', addFormData.category);
      submitData.append('dealershipPrice', addFormData.dealershipPrice);
      submitData.append('dealershipDiscount', dDiscount.toString());
      submitData.append('dealershipDiscountPrice', dDiscountPrice.toString());
      submitData.append('customerPrice', addFormData.customerPrice);
      submitData.append('customerDiscount', cDiscount.toString());
      submitData.append('customerDiscountPrice', cDiscountPrice.toString());
      submitData.append('gst', gst.toString());
      submitData.append('hsnCode', addFormData.hsnCode.trim());
      submitData.append('description', (addFormData.description || '').trim());
      submitData.append('image', addImage);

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
        handleCloseAddModal();
        fetchProducts();
      } else {
        Swal.fire("Error", result.message || "Failed to add product!", "error");
      }
    } catch (error) {
      console.error('Error adding product:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const exportToExcel = () => {
    const exportData = filteredProducts.map(p => {
      return {
        'Product Name': p.name || 'N/A',
        'Category': p.category?.name || 'N/A',
        'Dealership Price (₹)': p.dealershipPrice || 0,
        'Dealership Discount (%)': p.dealershipDiscount || 0,
        'Dealership Final Price (₹)': p.dealershipDiscountPrice || 0,
        'Customer Price (₹)': p.customerPrice || 0,
        'Customer Discount (%)': p.customerDiscount || 0,
        'Customer Final Price (₹)': p.customerDiscountPrice || 0,
        'GST (%)': p.gst || 0,
        'HSN Code': p.hsnCode || 'N/A',
        'Created By': (typeof p.createdBy === 'object' && p.createdBy?.name) ? p.createdBy.name : 'Unknown',
        'Created At': new Date(p.createdAt).toLocaleDateString(),
        'Updated By': (typeof p.updatedBy === 'object' && p.updatedBy?.name) ? p.updatedBy.name : 'Not Updated',
        'Updated At': p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : 'Never',
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "products.xlsx");
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation for more columns
      doc.text("All Products", 14, 10);
      
      autoTable(doc, {
        head: [["Product Name", "Category", "Dealer Price", "Dealer Discount", "Dealer Final", "Customer Price", "Customer Discount", "Customer Final", "GST", "HSN"]],
        body: filteredProducts.map((p) => {
          return [
            p.name || 'N/A',
            p.category?.name || 'N/A',
            `₹${(p.dealershipPrice || 0).toLocaleString()}`,
            `${p.dealershipDiscount || 0}%`,
            `₹${(p.dealershipDiscountPrice || 0).toLocaleString()}`,
            `₹${(p.customerPrice || 0).toLocaleString()}`,
            `${p.customerDiscount || 0}%`,
            `₹${(p.customerDiscountPrice || 0).toLocaleString()}`,
            `${p.gst || 0}%`,
            p.hsnCode || 'N/A',
          ];
        }),
        startY: 20,
        styles: {
          fontSize: 8,
          cellPadding: 1,
        },
        headStyles: {
          fillColor: [255, 140, 0],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
      });
      
      doc.save("products.pdf");
    } catch (error) {
      console.error('PDF export error:', error);
      Swal.fire("Error", "Failed to generate PDF. Please try again.", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 bg-white min-h-screen rounded-2xl shadow-md flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white min-h-screen rounded-2xl shadow-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <h1 className="text-2xl font-bold text-orange-700">All Products ({filteredProducts.length})</h1>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center border-2 border-orange-300 rounded-lg px-3 py-2 bg-white shadow-md hover:shadow-lg transition">
            <CiSearch className="text-orange-500 text-xl" />
            <input
              type="text"
              placeholder="Search products..."
              className="ml-2 outline-none text-gray-700 bg-transparent w-48"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border-2 border-orange-300 rounded-lg px-3 py-2 bg-white shadow-md hover:shadow-lg transition outline-none text-gray-700"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg shadow-lg transition"
          >
            <FaPlus /> Add Product
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-5">
        <button
          onClick={exportToExcel}
          className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-5 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
        >
          <FaFileExcel /> Export Excel
        </button>
        <button
          onClick={exportToPDF}
          className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-5 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
        >
          <FaFilePdf /> Export PDF
        </button>
      </div>

      {/* Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-orange-700 mb-4">Edit Product</h2>
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Product Image</label>
                <div className="space-y-3">
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-orange-400 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                    <FaUpload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Click to update image</p>
                  </div>

                  {imagePreview && (
                    <div className="relative inline-block">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-24 h-24 object-cover rounded-lg border"
                      />
                      {newImage && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewImage(null);
                            setImagePreview(editingProduct.image);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <FaTimes size={10} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid gap-6">
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product Name *</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                {/* Product Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product Category *</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    required
                    disabled={isSubmitting}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product Description</label>
                  <textarea
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent min-h-[90px]"
                    value={editFormData.description}
                    onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                    placeholder="Write a short description about the product"
                    disabled={isSubmitting}
                  />
                </div>

                {/* Dealership Pricing Section */}
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <h3 className="text-lg font-semibold text-orange-800 mb-4">Dealership Pricing (For Dealers/Distributors)</h3>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={editFormData.dealershipPrice}
                        onChange={(e) => {
                          const price = parseFloat(e.target.value) || 0;
                          const discount = parseFloat(editFormData.dealershipDiscount) || 0;
                          const discountedPrice = calculateDiscountedPrice(price, discount);
                          setEditFormData({ 
                            ...editFormData, 
                            dealershipPrice: e.target.value,
                            dealershipDiscountPrice: discountedPrice
                          });
                        }}
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount (%) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={editFormData.dealershipDiscount}
                        onChange={(e) => {
                          const price = parseFloat(editFormData.dealershipPrice) || 0;
                          const discount = parseFloat(e.target.value) || 0;
                          const discountedPrice = calculateDiscountedPrice(price, discount);
                          setEditFormData({ 
                            ...editFormData, 
                            dealershipDiscount: e.target.value,
                            dealershipDiscountPrice: discountedPrice
                          });
                        }}
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={editFormData.dealershipDiscountPrice}
                        onChange={(e) => {
                          const discountPrice = parseFloat(e.target.value) || 0;
                          const price = parseFloat(editFormData.dealershipPrice) || 0;
                          const discountPercentage = price > 0 ? ((price - discountPrice) / price * 100) : 0;
                          setEditFormData({ 
                            ...editFormData, 
                            dealershipDiscountPrice: e.target.value,
                            dealershipDiscount: Math.max(0, discountPercentage).toFixed(2)
                          });
                        }}
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                      <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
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
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={editFormData.customerPrice}
                        onChange={(e) => {
                          const price = parseFloat(e.target.value) || 0;
                          const discount = parseFloat(editFormData.customerDiscount) || 0;
                          const discountedPrice = calculateDiscountedPrice(price, discount);
                          setEditFormData({ 
                            ...editFormData, 
                            customerPrice: e.target.value,
                            customerDiscountPrice: discountedPrice
                          });
                        }}
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount (%) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={editFormData.customerDiscount}
                        onChange={(e) => {
                          const price = parseFloat(editFormData.customerPrice) || 0;
                          const discount = parseFloat(e.target.value) || 0;
                          const discountedPrice = calculateDiscountedPrice(price, discount);
                          setEditFormData({ 
                            ...editFormData, 
                            customerDiscount: e.target.value,
                            customerDiscountPrice: discountedPrice
                          });
                        }}
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={editFormData.customerDiscountPrice}
                        onChange={(e) => {
                          const discountPrice = parseFloat(e.target.value) || 0;
                          const price = parseFloat(editFormData.customerPrice) || 0;
                          const discountPercentage = price > 0 ? ((price - discountPrice) / price * 100) : 0;
                          setEditFormData({ 
                            ...editFormData, 
                            customerDiscountPrice: e.target.value,
                            customerDiscount: Math.max(0, discountPercentage).toFixed(2)
                          });
                        }}
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                      <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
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
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        value={editFormData.gst}
                        onChange={(e) => setEditFormData({ ...editFormData, gst: e.target.value })}
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">HSN Code *</label>
                      <input
                        type="text"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        value={editFormData.hsnCode}
                        onChange={(e) => setEditFormData({ ...editFormData, hsnCode: e.target.value })}
                        required
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-6 py-2 rounded-lg text-white transition flex items-center gap-2 ${
                    isSubmitting
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-orange-600 hover:bg-orange-700'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Updating...
                    </>
                  ) : (
                    'Update Product'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-orange-700">Add New Product</h2>
              <button
                onClick={handleCloseAddModal}
                className="text-gray-500 hover:text-gray-700"
                disabled={isSubmitting}
              >
                <FaTimes size={24} />
              </button>
            </div>
            
            <form onSubmit={handleAddSubmit} className="space-y-4">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Product Image *</label>
                <div className="space-y-3">
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-orange-400 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAddImageSelect}
                      className="hidden"
                    />
                    <FaUpload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Click to upload product image</p>
                    <p className="text-xs text-gray-500 mt-1">PNG, JPG, GIF up to 5MB</p>
                  </div>

                  {addImagePreview && (
                    <div className="relative inline-block">
                      <img
                        src={addImagePreview}
                        alt="Preview"
                        className="w-24 h-24 object-cover rounded-lg border"
                      />
                      <button
                        type="button"
                        onClick={removeAddImage}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <FaTimes size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid gap-6">
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product Name *</label>
                  <input
                    type="text"
                    name="name"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={addFormData.name}
                    onChange={handleAddInputChange}
                    placeholder="Enter product name"
                    required
                    disabled={isSubmitting}
                  />
                </div>

                {/* Product Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product Category *</label>
                  <select
                    name="category"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={addFormData.category}
                    onChange={handleAddInputChange}
                    required
                    disabled={isSubmitting}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Product Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product Description</label>
                  <textarea
                    name="description"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent min-h-[90px]"
                    value={addFormData.description}
                    onChange={handleAddInputChange}
                    placeholder="Write a short description about the product"
                    disabled={isSubmitting}
                  />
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
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={addFormData.dealershipPrice}
                        onChange={handleAddInputChange}
                        placeholder="Enter dealership price"
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount (%) *</label>
                      <input
                        type="number"
                        name="dealershipDiscount"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={addFormData.dealershipDiscount}
                        onChange={handleAddInputChange}
                        placeholder="Enter discount percentage"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount Price (₹) *</label>
                      <input
                        type="number"
                        name="dealershipDiscountPrice"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={addFormData.dealershipDiscountPrice}
                        onChange={(e) => handleAddDiscountPriceChange(e, 'dealership')}
                        placeholder="Auto-calculated"
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                      <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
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
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={addFormData.customerPrice}
                        onChange={handleAddInputChange}
                        placeholder="Enter customer price"
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount (%) *</label>
                      <input
                        type="number"
                        name="customerDiscount"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={addFormData.customerDiscount}
                        onChange={handleAddInputChange}
                        placeholder="Enter discount percentage"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount Price (₹) *</label>
                      <input
                        type="number"
                        name="customerDiscountPrice"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={addFormData.customerDiscountPrice}
                        onChange={(e) => handleAddDiscountPriceChange(e, 'customer')}
                        placeholder="Auto-calculated"
                        min="0"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                      <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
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
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        value={addFormData.gst}
                        onChange={handleAddInputChange}
                        placeholder="Enter GST percentage"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">HSN Code *</label>
                      <input
                        type="text"
                        name="hsnCode"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        value={addFormData.hsnCode}
                        onChange={handleAddInputChange}
                        placeholder="Enter HSN Code"
                        required
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-6 py-2 rounded-lg text-white transition flex items-center gap-2 ${
                    isSubmitting
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-orange-600 hover:bg-orange-700'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Adding...
                    </>
                  ) : (
                    <>
                      <FaPlus />
                      Add Product
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
            <tr>
              {["Image", "Product Name", "Category", "Dealership Pricing", "Customer Pricing", "Tax Info", "Created/Updated By", "Actions"].map((head) => (
                <th key={head} className="px-6 py-4">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product, index) => (
                <tr
                  key={product._id}
                  className={`${
                    index % 2 === 0 ? "bg-orange-50" : "bg-white"
                  } border-b hover:bg-orange-100 transition`}
                >
                  <td className="px-6 py-4">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded-lg border"
                    />
                  </td>
                  <td className="px-6 py-4 font-medium">{product.name}</td>
                  <td className="px-6 py-4">
                    <span className="inline-block bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-xs font-semibold">
                      {product.category?.name || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="bg-orange-50 p-2 rounded-lg border border-orange-200">
                      <div className="text-xs text-gray-600 mb-1">Price: <span className="font-semibold">₹{(product.dealershipPrice || 0).toLocaleString()}</span></div>
                      <div className="text-xs text-gray-600 mb-1">Discount: <span className="font-semibold text-orange-600">{product.dealershipDiscount || 0}%</span></div>
                      <div className="text-xs text-gray-600">Final: <span className="font-semibold text-green-600">₹{(product.dealershipDiscountPrice || 0).toLocaleString()}</span></div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="bg-blue-50 p-2 rounded-lg border border-blue-200">
                      <div className="text-xs text-gray-600 mb-1">Price: <span className="font-semibold">₹{(product.customerPrice || 0).toLocaleString()}</span></div>
                      <div className="text-xs text-gray-600 mb-1">Discount: <span className="font-semibold text-blue-600">{product.customerDiscount || 0}%</span></div>
                      <div className="text-xs text-gray-600">Final: <span className="font-semibold text-green-600">₹{(product.customerDiscountPrice || 0).toLocaleString()}</span></div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="bg-green-50 p-2 rounded-lg border border-green-200">
                      <div className="text-xs text-gray-600 mb-1">GST: <span className="font-semibold text-green-600">{product.gst || 0}%</span></div>
                      <div className="text-xs text-gray-600">HSN: <span className="font-semibold text-green-600">{product.hsnCode || 'N/A'}</span></div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <div className="font-medium text-blue-600">
                        Created: {
                          typeof product.createdBy === 'object' && product.createdBy?.name 
                            ? product.createdBy.name 
                            : typeof product.createdBy === 'string' 
                            ? 'Loading...' 
                            : 'Unknown'
                        }
                      </div>
                      <div className="text-xs text-gray-500">
                        {product.createdAt ? new Date(product.createdAt).toLocaleDateString() : 'Unknown date'}
                      </div>
                      {product.updatedBy && (
                        <>
                          <div className="font-medium text-green-600 mt-1">
                            Updated: {
                              typeof product.updatedBy === 'object' && product.updatedBy?.name 
                                ? product.updatedBy.name 
                                : typeof product.updatedBy === 'string' 
                                ? 'Loading...' 
                                : 'Unknown'
                            }
                          </div>
                          <div className="text-xs text-gray-500">
                            {product.updatedAt ? new Date(product.updatedAt).toLocaleDateString() : 'Unknown date'}
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                        onClick={() => handleEdit(product)}
                        title="Edit product"
                      >
                        <FaEdit size={18} />
                      </button>
                      <button
                        className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                        onClick={() => handleDelete(product)}
                        title="Delete product"
                      >
                        <FaTrash size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="text-center py-12 text-gray-500">
                  <div className="flex flex-col items-center">
                    <FaImage className="text-6xl text-gray-300 mb-4" />
                    <p className="text-lg">No products found</p>
                    <p className="text-sm">Add your first product to get started</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
