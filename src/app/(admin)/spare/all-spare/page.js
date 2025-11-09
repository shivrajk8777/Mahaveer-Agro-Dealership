"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FaEdit, FaTrash, FaFileExcel, FaFilePdf, FaImage, FaTimes, FaUpload, FaPlus } from "react-icons/fa";
import { CiSearch } from "react-icons/ci";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";

export default function AllSparesPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);
  
  const [spares, setSpares] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingSpare, setEditingSpare] = useState(null);
  const [editFormData, setEditFormData] = useState({
    product: "",
    spareCode: "",
    name: "",
    dealerPrice: "",
    dealerDiscount: "0",
    dealerDiscountPrice: "0",
    customerPrice: "",
    customerDiscount: "0",
    customerDiscountPrice: "0",
    gst: "",
  });
  const [newImage, setNewImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Add Spare Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [addFormData, setAddFormData] = useState({
    product: "",
    spareCode: "",
    name: "",
    dealerPrice: "",
    dealerDiscount: "0",
    dealerDiscountPrice: "0",
    customerPrice: "",
    customerDiscount: "0",
    customerDiscountPrice: "0",
    gst: "",
  });
  const [addImage, setAddImage] = useState(null);
  const [addImagePreview, setAddImagePreview] = useState(null);
  const addFileInputRef = useRef(null);

  useEffect(() => {
    fetchSpares();
    fetchProducts();
  }, []);

  const fetchSpares = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/spares', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        console.log('Received spares data:', result.spares);
        console.log('First spare createdBy:', result.spares[0]?.createdBy);
        console.log('First spare updatedBy:', result.spares[0]?.updatedBy);
        setSpares(result.spares || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch spares!", "error");
      }
    } catch (error) {
      console.error('Error fetching spares:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        setProducts(result.products || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const filteredSpares = spares.filter((s) => {
    const matchesSearch = 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.spareCode?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProduct = !productFilter || s.product?._id === productFilter;
    return matchesSearch && matchesProduct;
  });

  // Calculate discounted price based on base price and discount
  const calculateDiscountedPrice = (basePrice, baseDiscount) => {
    const price = parseFloat(basePrice) || 0;
    const discount = parseFloat(baseDiscount) || 0;
    return price * (1 - discount / 100);
  };

  const handleEdit = (spare) => {
    setEditingSpare(spare);
    setEditFormData({
      product: spare.product?._id || "",
      spareCode: spare.spareCode || "",
      name: spare.name || "",
      dealerPrice: spare.dealerPrice?.toString() || "",
      dealerDiscount: spare.dealerDiscount?.toString() || "0",
      dealerDiscountPrice: spare.dealerDiscountPrice?.toString() || "0",
      customerPrice: spare.customerPrice?.toString() || "",
      customerDiscount: spare.customerDiscount?.toString() || "0",
      customerDiscountPrice: spare.customerDiscountPrice?.toString() || "0",
      gst: spare.gst?.toString() || "",
    });
    setImagePreview(spare.image);
    setNewImage(null);
  };

  const handleCancelEdit = () => {
    setEditingSpare(null);
    setEditFormData({ product: "", spareCode: "", name: "", dealerPrice: "", dealerDiscount: "0", dealerDiscountPrice: "0", customerPrice: "", customerDiscount: "0", customerDiscountPrice: "0", gst: "" });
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
    
    if (!editFormData.product || !editFormData.spareCode || !editFormData.name || !editFormData.customerPrice || !editFormData.dealerPrice || !editFormData.gst) {
      Swal.fire("Error", "Please fill all required fields!", "error");
      return;
    }

    if (parseFloat(editFormData.customerPrice) <= 0) {
      Swal.fire("Error", "Customer price must be greater than 0!", "error");
      return;
    }

    if (parseFloat(editFormData.dealerPrice) <= 0) {
      Swal.fire("Error", "Dealer price must be greater than 0!", "error");
      return;
    }

    if (parseFloat(editFormData.gst) < 0 || parseFloat(editFormData.gst) > 100) {
      Swal.fire("Error", "GST must be between 0 and 100%!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      const formData = new FormData();
      formData.append('product', editFormData.product);
      formData.append('spareCode', editFormData.spareCode.trim());
      formData.append('name', editFormData.name.trim());
      formData.append('dealerPrice', editFormData.dealerPrice);
      formData.append('dealerDiscount', editFormData.dealerDiscount || '0');
      formData.append('dealerDiscountPrice', editFormData.dealerDiscountPrice);
      formData.append('customerPrice', editFormData.customerPrice);
      formData.append('customerDiscount', editFormData.customerDiscount || '0');
      formData.append('customerDiscountPrice', editFormData.customerDiscountPrice);
      formData.append('gst', editFormData.gst);
      
      if (newImage) {
        formData.append('image', newImage);
      }

      const response = await fetch(`/api/spares/${editingSpare._id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Spare updated successfully!", "success");
        handleCancelEdit();
        fetchSpares();
      } else {
        Swal.fire("Error", result.message || "Failed to update spare!", "error");
      }
    } catch (error) {
      console.error('Error updating spare:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (spare) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Do you want to delete "${spare.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch(`/api/spares/${spare._id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Spare has been deleted.", "success");
          fetchSpares();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete spare!", "error");
        }
      } catch (error) {
        console.error('Error deleting spare:', error);
        Swal.fire("Error", "Something went wrong!", "error");
      }
    }
  };

  // Add Spare Modal Handlers
  const handleOpenAddModal = () => {
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setAddFormData({
      product: "",
      spareCode: "",
      name: "",
      dealerPrice: "",
      dealerDiscount: "0",
      dealerDiscountPrice: "0",
      customerPrice: "",
      customerDiscount: "0",
      customerDiscountPrice: "0",
      gst: "",
    });
    setAddImage(null);
    setAddImagePreview(null);
    if (addFileInputRef.current) {
      addFileInputRef.current.value = '';
    }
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

  const handleAddInputChange = (e) => {
    const { name, value } = e.target;
    
    setAddFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      // Auto-calculate dealer discount price
      if (name === 'dealerPrice' || name === 'dealerDiscount') {
        const price = parseFloat(name === 'dealerPrice' ? value : prev.dealerPrice) || 0;
        const discount = parseFloat(name === 'dealerDiscount' ? value : prev.dealerDiscount) || 0;
        newData.dealerDiscountPrice = (price * (1 - discount / 100)).toFixed(2);
      }
      
      // Auto-calculate customer discount price
      if (name === 'customerPrice' || name === 'customerDiscount') {
        const price = parseFloat(name === 'customerPrice' ? value : prev.customerPrice) || 0;
        const discount = parseFloat(name === 'customerDiscount' ? value : prev.customerDiscount) || 0;
        newData.customerDiscountPrice = (price * (1 - discount / 100)).toFixed(2);
      }
      
      return newData;
    });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!addFormData.product || !addFormData.spareCode || !addFormData.name || !addFormData.customerPrice || !addFormData.dealerPrice || !addFormData.gst) {
      Swal.fire("Error", "Please fill all required fields!", "error");
      return;
    }

    if (parseFloat(addFormData.customerPrice) <= 0) {
      Swal.fire("Error", "Customer price must be greater than 0!", "error");
      return;
    }

    if (parseFloat(addFormData.dealerPrice) <= 0) {
      Swal.fire("Error", "Dealer price must be greater than 0!", "error");
      return;
    }

    if (parseFloat(addFormData.gst) < 0 || parseFloat(addFormData.gst) > 100) {
      Swal.fire("Error", "GST must be between 0 and 100%!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      // Create FormData for file upload
      const submitData = new FormData();
      submitData.append('product', addFormData.product);
      submitData.append('spareCode', addFormData.spareCode.trim());
      submitData.append('name', addFormData.name.trim());
      submitData.append('dealerPrice', addFormData.dealerPrice);
      submitData.append('dealerDiscount', addFormData.dealerDiscount || '0');
      submitData.append('dealerDiscountPrice', addFormData.dealerDiscountPrice);
      submitData.append('customerPrice', addFormData.customerPrice);
      submitData.append('customerDiscount', addFormData.customerDiscount || '0');
      submitData.append('customerDiscountPrice', addFormData.customerDiscountPrice);
      submitData.append('gst', addFormData.gst);
      if (addImage) {
        submitData.append('image', addImage);
      }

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
        handleCloseAddModal();
        fetchSpares();
      } else {
        Swal.fire("Error", result.message || "Failed to add spare!", "error");
      }
    } catch (error) {
      console.error('Error adding spare:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const exportToExcel = () => {
    const exportData = filteredSpares.map(s => {
      return {
        'Spare Code': s.spareCode || 'N/A',
        'Spare Name': s.name || 'N/A',
        'Product': s.product?.name || 'N/A',
        'Customer Price (₹)': s.customerPrice || 0,
        'Dealer Price (₹)': s.dealerPrice || 0,
        'GST (%)': s.gst || 0,
        'Created By': (typeof s.createdBy === 'object' && s.createdBy?.name) ? s.createdBy.name : 'Unknown',
        'Created At': new Date(s.createdAt).toLocaleDateString(),
        'Updated By': (typeof s.updatedBy === 'object' && s.updatedBy?.name) ? s.updatedBy.name : 'Not Updated',
        'Updated At': s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : 'Never',
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Spares");
    XLSX.writeFile(wb, "spares.xlsx");
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF('landscape');
      doc.text("All Spares", 14, 10);
      
      autoTable(doc, {
        head: [["Code", "Name", "Product", "Customer Price", "Dealer Price", "GST", "Created By"]],
        body: filteredSpares.map((s) => {
          return [
            s.spareCode || 'N/A',
            s.name || 'N/A',
            s.product?.name || 'N/A',
            `₹${(s.customerPrice || 0).toLocaleString()}`,
            `₹${(s.dealerPrice || 0).toLocaleString()}`,
            `${s.gst || 0}%`,
            (typeof s.createdBy === 'object' && s.createdBy?.name) ? s.createdBy.name : 'Unknown',
          ];
        }),
        startY: 20,
        styles: {
          fontSize: 8,
          cellPadding: 2,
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
      
      doc.save("spares.pdf");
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
          <p className="mt-4 text-gray-600">Loading spares...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white min-h-screen rounded-2xl shadow-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <h1 className="text-2xl font-bold text-orange-700">All Spares ({filteredSpares.length})</h1>

        <div className="flex items-center gap-4">
          <div className="flex items-center border-2 border-orange-300 rounded-lg px-3 py-2 bg-white shadow-md hover:shadow-lg transition">
            <CiSearch className="text-orange-500 text-xl" />
            <input
              type="text"
              placeholder="Search spares..."
              className="ml-2 outline-none text-gray-700 bg-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
          >
            <option value="">All Products</option>
            {products.map((prod) => (
              <option key={prod._id} value={prod._id}>
                {prod.name}
              </option>
            ))}
          </select>
          
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg shadow-lg transition"
          >
            <FaPlus /> Add Spare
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

      {/* Add Spare Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-orange-700">Add New Spare</h2>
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
                <label className="block text-sm font-medium text-gray-600 mb-2">Spare Image *</label>
                <div className="space-y-3">
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-orange-400 transition-colors cursor-pointer"
                    onClick={() => addFileInputRef.current?.click()}
                  >
                    <input
                      ref={addFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAddImageSelect}
                      className="hidden"
                    />
                    <FaUpload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Click to upload spare image</p>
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
                        onClick={() => {
                          setAddImage(null);
                          setAddImagePreview(null);
                          if (addFileInputRef.current) addFileInputRef.current.value = '';
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <FaTimes size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Spare Name */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Spare Name *</label>
                <input
                  type="text"
                  name="name"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={addFormData.name}
                  onChange={handleAddInputChange}
                  placeholder="Enter spare name"
                  required
                  disabled={isSubmitting}
                />
              </div>

              {/* Product Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Product *</label>
                <select
                  name="product"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={addFormData.product}
                  onChange={handleAddInputChange}
                  disabled={isSubmitting}
                  required
                >
                  <option value="">-- Select Product --</option>
                  {products.map((prod) => (
                    <option key={prod._id} value={prod._id}>
                      {prod.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Spare Code */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Spare Code *</label>
                <input
                  type="text"
                  name="spareCode"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={addFormData.spareCode}
                  onChange={handleAddInputChange}
                  placeholder="Enter spare code"
                  required
                  disabled={isSubmitting}
                />
              </div>

              {/* Dealership Pricing Section */}
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-orange-800 mb-3">Dealership Pricing (For Dealers/Distributors)</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Price (₹) *</label>
                    <input
                      type="number"
                      name="dealerPrice"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      value={addFormData.dealerPrice}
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
                      name="dealerDiscount"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      value={addFormData.dealerDiscount || '0'}
                      onChange={handleAddInputChange}
                      placeholder="Enter discount percentage"
                      min="0"
                      max="100"
                      step="0.01"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount Price (₹) *</label>
                    <input
                      type="number"
                      name="dealerDiscountPrice"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-gray-50"
                      value={addFormData.dealerDiscountPrice || '0'}
                      placeholder="Auto-calculated"
                      readOnly
                      disabled
                    />
                    <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
                  </div>
                </div>
              </div>

              {/* Customer Pricing Section */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-blue-800 mb-3">Customer Pricing (For Company Direct Sales)</h3>
                <div className="grid grid-cols-3 gap-4">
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
                      value={addFormData.customerDiscount || '0'}
                      onChange={handleAddInputChange}
                      placeholder="Enter discount percentage"
                      min="0"
                      max="100"
                      step="0.01"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount Price (₹) *</label>
                    <input
                      type="number"
                      name="customerDiscountPrice"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
                      value={addFormData.customerDiscountPrice || '0'}
                      placeholder="Auto-calculated"
                      readOnly
                      disabled
                    />
                    <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
                  </div>
                </div>
              </div>

              {/* GST */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">GST (%) *</label>
                <input
                  type="number"
                  name="gst"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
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

              {/* Submit Buttons */}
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
                      Add Spare
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingSpare && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-orange-700 mb-4">Edit Spare</h2>
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Spare Image</label>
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
                            setImagePreview(editingSpare.image);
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
              <div className="grid gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Product *</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.product}
                    onChange={(e) => setEditFormData({ ...editFormData, product: e.target.value })}
                    required
                    disabled={isSubmitting}
                  >
                    <option value="">-- Select Product --</option>
                    {products.map((prod) => (
                      <option key={prod._id} value={prod._id}>
                        {prod.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Spare Code *</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.spareCode}
                    onChange={(e) => setEditFormData({ ...editFormData, spareCode: e.target.value })}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Spare Name *</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                {/* Dealership Pricing Section */}
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-orange-800 mb-3">Dealership Pricing (For Dealers/Distributors)</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={editFormData.dealerPrice}
                        onChange={(e) => {
                          const price = e.target.value;
                          const discount = parseFloat(editFormData.dealerDiscount) || 0;
                          const discountPrice = (parseFloat(price) * (1 - discount / 100)).toFixed(2);
                          setEditFormData({ ...editFormData, dealerPrice: price, dealerDiscountPrice: discountPrice });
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
                        value={editFormData.dealerDiscount}
                        onChange={(e) => {
                          const discount = e.target.value;
                          const price = parseFloat(editFormData.dealerPrice) || 0;
                          const discountPrice = (price * (1 - parseFloat(discount) / 100)).toFixed(2);
                          setEditFormData({ ...editFormData, dealerDiscount: discount, dealerDiscountPrice: discountPrice });
                        }}
                        min="0"
                        max="100"
                        step="0.01"
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Dealership Discount Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-gray-50"
                        value={editFormData.dealerDiscountPrice}
                        readOnly
                        disabled
                      />
                      <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
                    </div>
                  </div>
                </div>

                {/* Customer Pricing Section */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-blue-800 mb-3">Customer Pricing (For Company Direct Sales)</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Customer Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={editFormData.customerPrice}
                        onChange={(e) => {
                          const price = e.target.value;
                          const discount = parseFloat(editFormData.customerDiscount) || 0;
                          const discountPrice = (parseFloat(price) * (1 - discount / 100)).toFixed(2);
                          setEditFormData({ ...editFormData, customerPrice: price, customerDiscountPrice: discountPrice });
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
                          const discount = e.target.value;
                          const price = parseFloat(editFormData.customerPrice) || 0;
                          const discountPrice = (price * (1 - parseFloat(discount) / 100)).toFixed(2);
                          setEditFormData({ ...editFormData, customerDiscount: discount, customerDiscountPrice: discountPrice });
                        }}
                        min="0"
                        max="100"
                        step="0.01"
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">Customer Discount Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
                        value={editFormData.customerDiscountPrice}
                        readOnly
                        disabled
                      />
                      <p className="text-xs text-gray-500 mt-1">Auto-calculated from price and discount</p>
                    </div>
                  </div>
                </div>

                {/* GST */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">GST (%) *</label>
                  <input
                    type="number"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.gst}
                    onChange={(e) => setEditFormData({ ...editFormData, gst: e.target.value })}
                    min="0"
                    max="100"
                    step="0.01"
                    required
                    disabled={isSubmitting}
                  />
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
                    'Update Spare'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Spares Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
            <tr>
              {["Image", "Spare Code", "Spare Name", "Product", "Customer Price", "Dealer Price", "GST", "Created/Updated By", "Actions"].map((head) => (
                <th key={head} className="px-6 py-4">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredSpares.length > 0 ? (
              filteredSpares.map((spare, index) => (
                <tr
                  key={spare._id}
                  className={`${
                    index % 2 === 0 ? "bg-orange-50" : "bg-white"
                  } border-b hover:bg-orange-100 transition`}
                >
                  <td className="px-6 py-4">
                    {spare.image ? (
                      <img
                        src={spare.image}
                        alt={spare.name}
                        className="w-16 h-16 object-cover rounded-lg border"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                        <FaImage className="text-gray-400" />
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-xs font-bold">
                      {spare.spareCode || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium">{spare.name}</td>
                  <td className="px-6 py-4">
                    <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium">
                      {spare.product?.name || 'No Product'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-green-600">₹{(spare.customerPrice || 0).toLocaleString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-blue-600">₹{(spare.dealerPrice || 0).toLocaleString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium">
                      {(spare.gst || 0)}%
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <div className="font-medium text-blue-600">
                        Created: {
                          typeof spare.createdBy === 'object' && spare.createdBy?.name 
                            ? spare.createdBy.name 
                            : typeof spare.createdBy === 'string' 
                            ? 'Loading...' 
                            : 'Unknown'
                        }
                      </div>
                      <div className="text-xs text-gray-500">
                        {spare.createdAt ? new Date(spare.createdAt).toLocaleDateString() : 'Unknown date'}
                      </div>
                      {spare.updatedBy && (
                        <>
                          <div className="font-medium text-green-600 mt-1">
                            Updated: {
                              typeof spare.updatedBy === 'object' && spare.updatedBy?.name 
                                ? spare.updatedBy.name 
                                : typeof spare.updatedBy === 'string' 
                                ? 'Loading...' 
                                : 'Unknown'
                            }
                          </div>
                          <div className="text-xs text-gray-500">
                            {spare.updatedAt ? new Date(spare.updatedAt).toLocaleDateString() : 'Unknown date'}
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                        onClick={() => handleEdit(spare)}
                        title="Edit spare"
                      >
                        <FaEdit size={18} />
                      </button>
                      <button
                        className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                        onClick={() => handleDelete(spare)}
                        title="Delete spare"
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
                    <p className="text-lg">No spares found</p>
                    <p className="text-sm">Add your first spare to get started</p>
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
