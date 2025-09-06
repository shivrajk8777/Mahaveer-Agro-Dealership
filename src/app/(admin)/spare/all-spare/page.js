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
  const [isLoading, setIsLoading] = useState(true);
  const [editingSpare, setEditingSpare] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: "",
    basePrice: "",
    baseDiscount: "",
    discountedPrice: "",
    stock: "",
  });
  const [newImage, setNewImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchSpares();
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

  const filteredSpares = spares.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate discounted price based on base price and discount
  const calculateDiscountedPrice = (basePrice, baseDiscount) => {
    const price = parseFloat(basePrice) || 0;
    const discount = parseFloat(baseDiscount) || 0;
    return price * (1 - discount / 100);
  };

  const handleEdit = (spare) => {
    setEditingSpare(spare);
    const fallbackDiscountedPrice = spare.discountedPrice || calculateDiscountedPrice(spare.basePrice || spare.price, spare.baseDiscount || 0);
    setEditFormData({
      name: spare.name,
      basePrice: (spare.basePrice || spare.price).toString(),
      baseDiscount: (spare.baseDiscount || 0).toString(),
      discountedPrice: fallbackDiscountedPrice.toString(),
      stock: spare.stock.toString(),
    });
    setImagePreview(spare.image);
    setNewImage(null);
  };

  const handleCancelEdit = () => {
    setEditingSpare(null);
    setEditFormData({ name: "", basePrice: "", baseDiscount: "", discountedPrice: "", stock: "" });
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
    
    if (!editFormData.name || !editFormData.basePrice || !editFormData.discountedPrice || !editFormData.stock) {
      Swal.fire("Error", "Please fill all fields!", "error");
      return;
    }

    if (parseFloat(editFormData.basePrice) <= 0) {
      Swal.fire("Error", "Base price must be greater than 0!", "error");
      return;
    }

    if (parseFloat(editFormData.baseDiscount) < 0 || parseFloat(editFormData.baseDiscount) > 100) {
      Swal.fire("Error", "Base discount must be between 0 and 100%!", "error");
      return;
    }

    if (parseFloat(editFormData.discountedPrice) < 0) {
      Swal.fire("Error", "Discounted price cannot be negative!", "error");
      return;
    }

    if (parseFloat(editFormData.discountedPrice) > parseFloat(editFormData.basePrice)) {
      Swal.fire("Error", "Discounted price cannot be greater than base price!", "error");
      return;
    }

    if (parseInt(editFormData.stock) < 0) {
      Swal.fire("Error", "Stock cannot be negative!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      const formData = new FormData();
      formData.append('name', editFormData.name.trim());
      formData.append('basePrice', editFormData.basePrice);
      formData.append('baseDiscount', editFormData.baseDiscount || '0');
      formData.append('discountedPrice', editFormData.discountedPrice);
      formData.append('stock', editFormData.stock);
      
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

  const exportToExcel = () => {
    const exportData = filteredSpares.map(s => {
      const discountedPrice = s.discountedPrice || calculateDiscountedPrice(s.basePrice || s.price, s.baseDiscount || 0);
      return {
        'Spare Name': s.name || 'N/A',
        'Base Price (₹)': s.basePrice || s.price || 0,
        'Discount (%)': s.baseDiscount || 0,
        'Discounted Price (₹)': discountedPrice,
        'Savings (₹)': ((s.basePrice || s.price || 0) - discountedPrice),
        'Stock': s.stock,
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
        head: [["Name", "Base Price", "Discount", "Final Price", "Savings", "Stock", "Created By", "Updated By"]],
        body: filteredSpares.map((s) => {
          const discountedPrice = s.discountedPrice || calculateDiscountedPrice(s.basePrice || s.price, s.baseDiscount || 0);
          return [
            s.name || 'N/A',
            `₹${(s.basePrice || s.price || 0).toLocaleString()}`,
            `${s.baseDiscount || 0}%`,
            `₹${discountedPrice.toLocaleString()}`,
            `₹${((s.basePrice || s.price || 0) - discountedPrice).toLocaleString()}`,
            s.stock.toString(),
            (typeof s.createdBy === 'object' && s.createdBy?.name) ? s.createdBy.name : 'Unknown',
            (typeof s.updatedBy === 'object' && s.updatedBy?.name) ? s.updatedBy.name : 'Not Updated',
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
          
          <button
            onClick={() => router.push('/spare/add-spare')}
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

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Base Price (₹) *</label>
                    <input
                      type="number"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      value={editFormData.basePrice}
                      onChange={(e) => {
                        const newBasePrice = e.target.value;
                        const newDiscountedPrice = calculateDiscountedPrice(newBasePrice, editFormData.baseDiscount).toFixed(2);
                        setEditFormData({ 
                          ...editFormData, 
                          basePrice: newBasePrice,
                          discountedPrice: newDiscountedPrice
                        });
                      }}
                      min="0"
                      step="0.01"
                      required
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Base Discount (%) *</label>
                    <input
                      type="number"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      value={editFormData.baseDiscount}
                      onChange={(e) => {
                        const newBaseDiscount = e.target.value;
                        const newDiscountedPrice = calculateDiscountedPrice(editFormData.basePrice, newBaseDiscount).toFixed(2);
                        setEditFormData({ 
                          ...editFormData, 
                          baseDiscount: newBaseDiscount,
                          discountedPrice: newDiscountedPrice
                        });
                      }}
                      min="0"
                      max="100"
                      step="0.01"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Discounted Price (₹) *</label>
                    <input
                      type="number"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      value={editFormData.discountedPrice}
                      onChange={(e) => {
                        const discountedPrice = parseFloat(e.target.value) || 0;
                        const basePrice = parseFloat(editFormData.basePrice) || 0;
                        
                        if (basePrice > 0) {
                          const calculatedDiscount = ((basePrice - discountedPrice) / basePrice) * 100;
                          setEditFormData({
                            ...editFormData,
                            discountedPrice: e.target.value,
                            baseDiscount: Math.max(0, Math.min(100, calculatedDiscount)).toFixed(2)
                          });
                        } else {
                          setEditFormData({
                            ...editFormData,
                            discountedPrice: e.target.value
                          });
                        }
                      }}
                      min="0"
                      step="0.01"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Stock *</label>
                  <input
                    type="number"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editFormData.stock}
                    onChange={(e) => setEditFormData({ ...editFormData, stock: e.target.value })}
                    min="0"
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
              {["Image", "Spare Name", "Base Price", "Discount", "Discounted Price", "Stock", "Created/Updated By", "Actions"].map((head) => (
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
                    <img
                      src={spare.image}
                      alt={spare.name}
                      className="w-16 h-16 object-cover rounded-lg border"
                    />
                  </td>
                  <td className="px-6 py-4 font-medium">{spare.name}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">₹{(spare.basePrice || spare.price || 0).toLocaleString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium">
                      {(spare.baseDiscount || 0).toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <div className="font-bold text-green-600">
                        ₹{(spare.discountedPrice || calculateDiscountedPrice(spare.basePrice || spare.price, spare.baseDiscount || 0)).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        Save ₹{((spare.basePrice || spare.price || 0) - (spare.discountedPrice || calculateDiscountedPrice(spare.basePrice || spare.price, spare.baseDiscount || 0))).toLocaleString()}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      spare.stock > 10 
                        ? 'bg-green-100 text-green-800' 
                        : spare.stock > 0 
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {spare.stock} units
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
                <td colSpan="8" className="text-center py-12 text-gray-500">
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
