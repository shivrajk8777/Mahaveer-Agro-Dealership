"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaEdit, FaTrash, FaPlus, FaTimes, FaBarcode, FaBoxes } from "react-icons/fa";
import { CiSearch } from "react-icons/ci";
import Swal from "sweetalert2";

export default function SpareStockPage() {
  const router = useRouter();
  
  const [stocks, setStocks] = useState([]);
  const [spares, setSpares] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    spare: "",
    hasSerialNumber: "no",
    quantity: "",
    serialNumbers: [""],
    origin: "manufactured",
    date: "",
  });

  const [bulkSerialInput, setBulkSerialInput] = useState("");

  useEffect(() => {
    fetchStocks();
    fetchSpares();
  }, []);

  const fetchStocks = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/spare-stocks', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setStocks(result.stocks || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch stocks!", "error");
      }
    } catch (error) {
      console.error('Error fetching stocks:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSpares = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/spares', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setSpares(result.spares || []);
      }
    } catch (error) {
      console.error('Error fetching spares:', error);
    }
  };

  const filteredStocks = stocks.filter((s) => {
    const spareName = s.spare?.name || "";
    return spareName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleOpenAddModal = () => {
    setShowAddModal(true);
    resetForm();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      spare: "",
      hasSerialNumber: "no",
      quantity: "",
      serialNumbers: [""],
      origin: "manufactured",
      date: "",
    });
    setBulkSerialInput("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
      // Reset quantity/serial numbers when switching
      ...(name === 'hasSerialNumber' && value === 'no' ? { serialNumbers: [""] } : {}),
      ...(name === 'hasSerialNumber' && value === 'yes' ? { quantity: "" } : {}),
    }));
  };

  // Parse multiple serial numbers from textarea
  const parseSerialNumbers = (text) => {
    if (!text.trim()) return [];
    
    // Split by comma, newline, or semicolon
    return text
      .split(/[,;\n\r]+/)
      .map(sn => sn.trim().toUpperCase())
      .filter(sn => sn.length > 0);
  };

  // Handle bulk input from textarea
  const handleBulkInput = (text) => {
    setBulkSerialInput(text);
    const parsed = parseSerialNumbers(text);
    if (parsed.length > 0) {
      setFormData(prev => ({ ...prev, serialNumbers: parsed }));
    }
  };

  const handleSerialNumberChange = (index, value) => {
    const newSerialNumbers = [...formData.serialNumbers];
    newSerialNumbers[index] = value.toUpperCase();
    setFormData(prev => ({ ...prev, serialNumbers: newSerialNumbers }));
  };

  const addSerialNumberField = () => {
    setFormData(prev => ({
      ...prev,
      serialNumbers: [...prev.serialNumbers, ""]
    }));
  };

  const removeSerialNumberField = (index) => {
    if (formData.serialNumbers.length > 1) {
      const newSerialNumbers = formData.serialNumbers.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, serialNumbers: newSerialNumbers }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.spare || !formData.origin || !formData.date) {
      Swal.fire("Error", "Please fill all required fields!", "error");
      return;
    }

    if (formData.hasSerialNumber === "no" && (!formData.quantity || parseFloat(formData.quantity) <= 0)) {
      Swal.fire("Error", "Please enter a valid quantity!", "error");
      return;
    }

    if (formData.hasSerialNumber === "yes") {
      const validSerialNumbers = formData.serialNumbers.filter(sn => sn.trim() !== "");
      if (validSerialNumbers.length === 0) {
        Swal.fire("Error", "Please enter at least one serial number!", "error");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      const submitData = {
        spare: formData.spare,
        hasSerialNumber: formData.hasSerialNumber === "yes",
        origin: formData.origin,
        date: formData.date,
      };

      if (formData.hasSerialNumber === "yes") {
        submitData.serialNumbers = formData.serialNumbers.filter(sn => sn.trim() !== "");
      } else {
        submitData.quantity = parseFloat(formData.quantity);
      }

      const response = await fetch('/api/spare-stocks', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", result.totalEntries + " stock entries added successfully!", "success");
        handleCloseModal();
        fetchStocks();
      } else {
        Swal.fire("Error", result.message || "Failed to add stock!", "error");
      }
    } catch (error) {
      console.error('Error submitting stock:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (stock) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete stock for ' + (stock.spare?.name || 'this item') + '?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch('/api/spare-stocks/' + stock._id, {
          method: 'DELETE',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Stock has been deleted.", "success");
          fetchStocks();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete stock!", "error");
        }
      } catch (error) {
        console.error('Error deleting stock:', error);
        Swal.fire("Error", "Something went wrong!", "error");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 bg-white min-h-screen rounded-2xl shadow-md flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading stocks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white min-h-screen rounded-2xl shadow-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <h1 className="text-2xl font-bold text-orange-700">Spare Stock ({filteredStocks.length})</h1>

        <div className="flex items-center gap-4">
          <div className="flex items-center border-2 border-orange-300 rounded-lg px-3 py-2 bg-white shadow-md hover:shadow-lg transition">
            <CiSearch className="text-orange-500 text-xl" />
            <input
              type="text"
              placeholder="Search by spare name..."
              className="ml-2 outline-none text-gray-700 bg-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg shadow-lg transition"
          >
            <FaPlus /> Add Stock
          </button>
        </div>
      </div>

      {/* Stock Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
            <tr>
              {["Spare Name", "Serial Number", "Quantity", "Origin", "Date", "Status", "Created By", "Actions"].map((head) => (
                <th key={head} className="px-6 py-4">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredStocks.length > 0 ? (
              filteredStocks.map((stock, index) => (
                <tr
                  key={stock._id}
                  className={(index % 2 === 0 ? "bg-orange-50" : "bg-white") + " border-b hover:bg-orange-100 transition"}
                >
                  <td className="px-6 py-4 font-medium">{stock.spare?.name || 'N/A'}</td>
                  <td className="px-6 py-4">
                    {stock.serialNumber ? (
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit">
                        <FaBarcode /> {stock.serialNumber}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">No Serial No</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-bold text-gray-900">{stock.quantity || 1}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={"px-3 py-1 rounded-full text-xs font-medium " + (stock.origin === 'manufactured' ? 'bg-purple-100 text-purple-800' : 'bg-yellow-100 text-yellow-800')}>
                      {stock.origin === 'manufactured' ? 'Manufactured' : 'Purchased'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm">
                      {stock.date ? new Date(stock.date).toLocaleDateString() : 'N/A'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {stock.origin === 'manufactured' ? 'Mfg Date' : 'Purchase Date'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={"px-3 py-1 rounded-full text-xs font-medium " + (
                      stock.status === 'in_stock' ? 'bg-green-100 text-green-800' :
                      stock.status === 'sold' ? 'bg-gray-100 text-gray-800' :
                      stock.status === 'damaged' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    )}>
                      {stock.status === 'in_stock' ? 'In Stock' :
                       stock.status === 'sold' ? 'Sold' :
                       stock.status === 'damaged' ? 'Damaged' :
                       stock.status === 'returned' ? 'Returned' : 'Unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-blue-600">
                      {stock.createdBy?.name || 'Unknown'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {stock.createdAt ? new Date(stock.createdAt).toLocaleDateString() : 'Unknown'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                      onClick={() => handleDelete(stock)}
                      title="Delete stock entry"
                    >
                      <FaTrash size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                  No stock records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Stock Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-orange-700">
                Add New Stock
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:text-gray-700"
                disabled={isSubmitting}
              >
                <FaTimes size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Spare Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Select Spare *</label>
                <select
                  name="spare"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.spare}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                >
                  <option value="">-- Select Spare --</option>
                  {spares.map((spare) => (
                    <option key={spare._id} value={spare._id}>
                      {spare.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Serial Number Type */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">Stock Type *</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="hasSerialNumber"
                      value="no"
                      checked={formData.hasSerialNumber === "no"}
                      onChange={handleInputChange}
                      disabled={isSubmitting}
                      className="w-4 h-4 text-orange-600"
                    />
                    <span className="text-sm">No Serial Number (Quantity)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="hasSerialNumber"
                      value="yes"
                      checked={formData.hasSerialNumber === "yes"}
                      onChange={handleInputChange}
                      disabled={isSubmitting}
                      className="w-4 h-4 text-orange-600"
                    />
                    <span className="text-sm">Has Serial Number</span>
                  </label>
                </div>
              </div>

              {/* Quantity or Serial Numbers */}
              {formData.hasSerialNumber === "no" ? (
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Quantity *</label>
                  <input
                    type="number"
                    name="quantity"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    placeholder="Enter quantity"
                    min="1"
                    step="1"
                    required
                    disabled={isSubmitting}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Individual Serial Number Inputs */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-600">Serial Numbers *</label>
                      <button
                        type="button"
                        onClick={addSerialNumberField}
                        className="flex items-center gap-2 text-orange-600 hover:text-orange-700 text-sm font-medium"
                        disabled={isSubmitting}
                      >
                        <FaPlus /> Add More
                      </button>
                    </div>
                    
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {formData.serialNumbers.map((sn, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={sn}
                            onChange={(e) => handleSerialNumberChange(index, e.target.value)}
                            placeholder={"Serial Number " + (index + 1)}
                            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent uppercase"
                            disabled={isSubmitting}
                          />
                          {formData.serialNumbers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSerialNumberField(index)}
                              className="text-red-500 hover:text-red-700 p-2"
                              disabled={isSubmitting}
                            >
                              <FaTimes />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bulk Input Option */}
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">
                      Or Bulk Input (Optional)
                    </label>
                    <textarea
                      placeholder="Enter multiple serial numbers separated by commas, semicolons, or new lines&#10;Example:&#10;SN001, SN002, SN003&#10;or&#10;SN001&#10;SN002&#10;SN003"
                      rows={4}
                      value={bulkSerialInput}
                      onChange={(e) => handleBulkInput(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      disabled={isSubmitting}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      💡 You can paste a list of serial numbers here. They will automatically populate the individual fields above.
                    </p>
                  </div>

                  {/* Summary */}
                  {formData.serialNumbers.some(sn => sn.trim()) && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <h3 className="text-sm font-medium text-blue-800 mb-1">Summary:</h3>
                      <p className="text-sm text-blue-700">
                        Total Serial Numbers: {formData.serialNumbers.filter(sn => sn.trim()).length}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Origin */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Origin *</label>
                <select
                  name="origin"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.origin}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                >
                  <option value="manufactured">Manufactured</option>
                  <option value="purchased">Purchased</option>
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  {formData.origin === 'manufactured' ? 'Manufacture Date *' : 'Purchase Date *'}
                </label>
                <input
                  type="date"
                  name="date"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.date}
                  onChange={handleInputChange}
                  required
                  disabled={isSubmitting}
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={"px-6 py-2 rounded-lg text-white transition flex items-center gap-2 " + (isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700')}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Adding Stock...
                    </>
                  ) : (
                    <>
                      <FaPlus />
                      Add Stock
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
