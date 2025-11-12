"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaEdit, FaTrash, FaFileExcel, FaFilePdf, FaBarcode, FaPlus, FaEye, FaTimes, FaCheck } from "react-icons/fa";
import { CiSearch } from "react-icons/ci";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";

export default function AllProductSerialNumbers() {
  const router = useRouter();

  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [filterProduct, setFilterProduct] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [allProducts, setAllProducts] = useState([]); // All products for dropdown and filter
  const itemsPerPage = 15;

  // Add Serial Number Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [serialNumbers, setSerialNumbers] = useState([""]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchSerialNumbers();
    fetchAllProducts();
  }, [currentPage, search, filterProduct]);

  const fetchSerialNumbers = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
      });

      if (search) params.append('search', search);
      if (filterProduct) params.append('productId', filterProduct);

      const response = await fetch(`/api/product-serials?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        setData(result.data);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch serial numbers!", "error");
      }
    } catch (error) {
      console.error('Error fetching serial numbers:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllProducts = async () => {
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
        setAllProducts(result.products || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleDelete = async (serial) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Do you want to delete serial number "${serial.serialNumber}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch(`/api/product-serials/${serial._id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Serial number has been deleted.", "success");
          fetchSerialNumbers();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete serial number!", "error");
        }
      } catch (error) {
        console.error('Error deleting serial number:', error);
        Swal.fire("Error", "Something went wrong!", "error");
      }
    }
  };

  // Add Serial Number Modal Handlers
  const handleOpenAddModal = () => {
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setSelectedProduct("");
    setSerialNumbers([""]);
  };

  const addSerialNumberField = () => {
    setSerialNumbers([...serialNumbers, ""]);
  };

  const removeSerialNumberField = (index) => {
    if (serialNumbers.length > 1) {
      const newSerials = serialNumbers.filter((_, i) => i !== index);
      setSerialNumbers(newSerials);
    }
  };

  const updateSerialNumber = (index, value) => {
    const newSerials = [...serialNumbers];
    newSerials[index] = value;
    setSerialNumbers(newSerials);
  };

  const parseSerialNumbers = (text) => {
    if (!text.trim()) return [];
    
    return text
      .split(/[,;\n\r]+/)
      .map(sn => sn.trim().toUpperCase())
      .filter(sn => sn.length > 0);
  };

  const handleBulkInput = (text) => {
    const parsed = parseSerialNumbers(text);
    if (parsed.length > 0) {
      setSerialNumbers(parsed);
    }
  };

  const validateSerialNumbers = () => {
    const cleanSerials = serialNumbers
      .map(sn => sn.trim().toUpperCase())
      .filter(sn => sn.length > 0);

    if (cleanSerials.length === 0) {
      return { valid: false, message: "Please enter at least one serial number" };
    }

    const duplicates = cleanSerials.filter((item, index) => 
      cleanSerials.indexOf(item) !== index
    );

    if (duplicates.length > 0) {
      return { 
        valid: false, 
        message: `Duplicate serial numbers found: ${duplicates.join(', ')}` 
      };
    }

    const invalidSerials = cleanSerials.filter(sn => 
      sn.length < 3 || !/^[A-Z0-9]+$/.test(sn)
    );

    if (invalidSerials.length > 0) {
      return {
        valid: false,
        message: `Invalid serial number format: ${invalidSerials.join(', ')}. Serial numbers must be at least 3 characters and contain only letters and numbers.`
      };
    }

    return { valid: true, serials: cleanSerials };
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();

    if (!selectedProduct) {
      Swal.fire("Error", "Please select a product", "error");
      return;
    }

    const validation = validateSerialNumbers();
    if (!validation.valid) {
      Swal.fire("Error", validation.message, "error");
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

      const response = await fetch('/api/product-serials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: selectedProduct,
          serialNumbers: validation.serials,
        }),
      });

      const result = await response.json();

      if (result.success) {
        await Swal.fire({
          title: "Success!",
          html: `
            <div class="text-left">
              <p><strong>Product:</strong> ${result.summary.product}</p>
              <p><strong>Serial Numbers Added:</strong> ${result.summary.total}</p>
              <div class="mt-3">
                <strong>Serial Numbers:</strong>
                <ul class="list-disc list-inside mt-1 text-sm">
                  ${result.summary.serialNumbers.map(sn => `<li>${sn}</li>`).join('')}
                </ul>
              </div>
            </div>
          `,
          icon: "success",
          confirmButtonText: "Continue"
        });
        
        handleCloseAddModal();
        fetchSerialNumbers();
      } else {
        Swal.fire("Error", result.message || "Failed to add serial numbers!", "error");
      }
    } catch (error) {
      console.error('Error adding serial numbers:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter data for local operations (export, etc.)
  const allData = data;

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(allData.map(item => ({
      "Product Name": item.product?.name || "N/A",
      "Serial Number": item.serialNumber,
      "Created By": item.createdBy?.name || "N/A",
      "Date & Time": new Date(item.createdAt).toLocaleString()
    })));
    
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Serial Numbers");
    XLSX.writeFile(workbook, "ProductSerialNumbers.xlsx");
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Product Serial Numbers", 14, 10);

      autoTable(doc, {
        head: [["S.No", "Product Name", "Serial Number", "Created By", "Date & Time"]],
        body: allData.map((item, index) => [
          (index + 1).toString(),
          item.product?.name || "N/A",
          item.serialNumber,
          item.createdBy?.name || "N/A",
          new Date(item.createdAt).toLocaleString(),
        ]),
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
        columnStyles: {
          0: { cellWidth: 15 }, // S.No
          1: { cellWidth: 50 }, // Product Name
          2: { cellWidth: 40 }, // Serial Number
          3: { cellWidth: 35 }, // Created By
          4: { cellWidth: 50 }, // Date & Time
        },
      });

      doc.save("ProductSerialNumbers.pdf");
    } catch (error) {
      console.error('PDF export error:', error);
      Swal.fire("Error", "Failed to generate PDF. Please try again.", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading serial numbers...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div className="flex items-center gap-3">
            <FaBarcode className="text-2xl text-orange-600" />
            <h1 className="text-2xl font-bold text-orange-600">
              All Product Serial Numbers ({data.length})
            </h1>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg shadow-lg transition"
          >
            <FaPlus /> Add Serial Numbers
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex items-center border-2 border-orange-300 rounded-lg px-3 py-2 bg-white shadow-md hover:shadow-lg transition flex-1">
            <CiSearch className="text-orange-500 text-xl" />
            <input
              type="text"
              placeholder="Search by product or serial number..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="ml-2 outline-none text-gray-700 bg-transparent w-full"
            />
          </div>

          <select
            value={filterProduct}
            onChange={(e) => {
              setFilterProduct(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-3 w-full lg:w-64 outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
          >
            <option value="">All Products</option>
            {allProducts.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <button
              onClick={exportToExcel}
              className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
            >
              <FaFileExcel /> Export Excel
            </button>
            <button
              onClick={exportToPDF}
              className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
            >
              <FaFilePdf /> Export PDF
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
          <table className="min-w-full text-left text-sm text-gray-700">
            <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
              <tr>
                <th className="px-6 py-4">S.No</th>
                <th className="px-6 py-4">Product Image</th>
                <th className="px-6 py-4">Product Name</th>
                <th className="px-6 py-4">Serial Number</th>
                <th className="px-6 py-4">Created By</th>
                <th className="px-6 py-4">Date & Time</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.length > 0 ? (
                data.map((item, index) => (
                  <tr
                    key={item._id}
                    className={`${index % 2 === 0 ? "bg-orange-50" : "bg-white"
                      } border-b hover:bg-orange-100 transition`}
                  >
                    <td className="px-6 py-4 font-semibold">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-6 py-4">
                      {item.product ? (
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-12 h-12 object-cover rounded-lg border"
                        />
                      ) : (
                        <span className="text-gray-400 italic">No Product</span>
                      )}
                    </td>

                    <td className="px-6 py-4 font-medium">
                      {item.product?.name || "N/A"}
                    </td>

                    <td className="px-6 py-4">
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-mono font-bold">
                        {item.serialNumber}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium">{item.createdBy?.name || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{item.createdBy?.email || ''}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div>{new Date(item.createdAt).toLocaleDateString()}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(item.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                          onClick={() => {
                            Swal.fire({
                              title: 'Serial Number Details',
                              html: `
                                <div class="text-left">
                                  <p><strong>Product:</strong> ${item.product.name}</p>
                                  <p><strong>Serial Number:</strong> ${item.serialNumber}</p>
                                  <p><strong>Created By:</strong> ${item.createdBy?.name || 'N/A'}</p>
                                  <p><strong>Created At:</strong> ${new Date(item.createdAt).toLocaleString()}</p>
                                </div>
                              `,
                              icon: 'info',
                              confirmButtonText: 'Close'
                            });
                          }}
                          title="View details"
                        >
                          <FaEye size={18} />
                        </button>
                        <button
                          className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                          onClick={() => handleDelete(item)}
                          title="Delete serial number"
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
                      <FaBarcode className="text-6xl text-gray-300 mb-4" />
                      <p className="text-lg">No serial numbers found</p>
                      <p className="text-sm">Add your first serial numbers to get started</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Simple Pagination Info */}
        <div className="flex justify-between items-center mt-6">
          <div className="text-sm text-gray-600">
            Showing {data.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{' '}
            {Math.min(currentPage * itemsPerPage, data.length)} of {data.length} serial numbers
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Previous
            </button>
            <span className="px-4 py-2 bg-orange-100 text-orange-800 rounded-lg font-medium">
              Page {currentPage}
            </span>
            <button
              onClick={() => setCurrentPage(prev => prev + 1)}
              disabled={data.length < itemsPerPage}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Next
            </button>
          </div>
        </div>

        {/* Add Serial Number Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                  <FaBarcode className="text-2xl text-orange-600" />
                  <h2 className="text-xl font-bold text-orange-600">Add Product Serial Numbers</h2>
                </div>
                <button
                  onClick={handleCloseAddModal}
                  className="text-gray-500 hover:text-gray-700"
                  disabled={isSubmitting}
                >
                  <FaTimes size={24} />
                </button>
              </div>
              
              <form onSubmit={handleAddSubmit} className="space-y-6">
                {/* Select Product */}
                <div>
                  <label className="block font-medium text-gray-700 mb-2">
                    Select Product *
                  </label>
                  <select
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                    required
                    disabled={isSubmitting}
                  >
                    <option value="">-- Select Product --</option>
                    {allProducts.map((product) => (
                      <option key={product._id} value={product._id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Serial Numbers - Individual Inputs */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block font-medium text-gray-700">
                      Serial Numbers *
                    </label>
                    <button
                      type="button"
                      onClick={addSerialNumberField}
                      className="flex items-center gap-2 text-orange-600 hover:text-orange-700 text-sm font-medium"
                      disabled={isSubmitting}
                    >
                      <FaPlus /> Add More
                    </button>
                  </div>
                  
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {serialNumbers.map((serial, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <div className="flex-1">
                          <input
                            type="text"
                            value={serial}
                            onChange={(e) => updateSerialNumber(index, e.target.value)}
                            placeholder={`Serial Number ${index + 1}`}
                            className="w-full border border-gray-300 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent uppercase"
                            disabled={isSubmitting}
                          />
                        </div>
                        {serialNumbers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSerialNumberField(index)}
                            className="text-red-500 hover:text-red-700 p-2"
                            disabled={isSubmitting}
                          >
                            <FaTrash />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bulk Input Option */}
                <div>
                  <label className="block font-medium text-gray-700 mb-2">
                    Or Bulk Input (Optional)
                  </label>
                  <textarea
                    placeholder="Enter multiple serial numbers separated by commas, semicolons, or new lines&#10;Example:&#10;SN001, SN002, SN003&#10;or&#10;SN001&#10;SN002&#10;SN003"
                    rows={4}
                    onChange={(e) => handleBulkInput(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                    disabled={isSubmitting}
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    💡 You can paste a list of serial numbers here. They will automatically populate the individual fields above.
                  </p>
                </div>

                {/* Validation Summary */}
                {serialNumbers.some(sn => sn.trim()) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-medium text-blue-800 mb-2">Summary:</h3>
                    <div className="text-sm text-blue-700">
                      <p>Total Serial Numbers: {serialNumbers.filter(sn => sn.trim()).length}</p>
                      {selectedProduct && (
                        <p>Product: {allProducts.find(p => p._id === selectedProduct)?.name}</p>
                      )}
                      
                      {/* Show validation preview */}
                      <div className="mt-3">
                        <p className="font-medium">Serial Numbers Preview:</p>
                        <div className="max-h-24 overflow-y-auto bg-white p-2 rounded border mt-1">
                          {serialNumbers
                            .filter(sn => sn.trim())
                            .map((sn, index) => (
                              <span key={index} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1 mb-1">
                                {sn.trim().toUpperCase()}
                              </span>
                            ))
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* No Products Warning */}
                {allProducts.length === 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-yellow-800 text-sm">
                      <strong>No products available.</strong> Please add products first before creating serial numbers.
                    </p>
                  </div>
                )}

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseAddModal}
                    className="flex-1 px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !selectedProduct || !serialNumbers.some(sn => sn.trim()) || allProducts.length === 0}
                    className={`flex-1 px-6 py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${
                      isSubmitting || !selectedProduct || !serialNumbers.some(sn => sn.trim()) || allProducts.length === 0
                        ? 'bg-gray-400 cursor-not-allowed text-white'
                        : 'bg-orange-600 hover:bg-orange-700 text-white'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Adding Serial Numbers...
                      </>
                    ) : (
                      <>
                        <FaCheck />
                        Add Serial Numbers
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
