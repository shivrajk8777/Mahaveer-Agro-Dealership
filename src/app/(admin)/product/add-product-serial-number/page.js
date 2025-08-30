"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaTimes, FaBarcode, FaCheck, FaTrash } from "react-icons/fa";

export default function AddProductSerialNumber() {
  const router = useRouter();
  
  const [selectedProduct, setSelectedProduct] = useState("");
  const [serialNumbers, setSerialNumbers] = useState([""]);
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Fetch products from API
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setIsLoadingProducts(true);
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
        // Filter only active products for serial number assignment
        const activeProducts = (result.products || []).filter(p => p.isActive);
        setProducts(activeProducts);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch products!", "error");
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      Swal.fire("Error", "Something went wrong while fetching products!", "error");
    } finally {
      setIsLoadingProducts(false);
    }
  };

  // Handle adding new serial number input
  const addSerialNumberField = () => {
    setSerialNumbers([...serialNumbers, ""]);
  };

  // Handle removing serial number input
  const removeSerialNumberField = (index) => {
    if (serialNumbers.length > 1) {
      const newSerials = serialNumbers.filter((_, i) => i !== index);
      setSerialNumbers(newSerials);
    }
  };

  // Handle updating serial number value
  const updateSerialNumber = (index, value) => {
    const newSerials = [...serialNumbers];
    newSerials[index] = value;
    setSerialNumbers(newSerials);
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
    const parsed = parseSerialNumbers(text);
    if (parsed.length > 0) {
      setSerialNumbers(parsed);
    }
  };

  // Validate serial numbers
  const validateSerialNumbers = () => {
    const cleanSerials = serialNumbers
      .map(sn => sn.trim().toUpperCase())
      .filter(sn => sn.length > 0);

    if (cleanSerials.length === 0) {
      return { valid: false, message: "Please enter at least one serial number" };
    }

    // Check for duplicates
    const duplicates = cleanSerials.filter((item, index) => 
      cleanSerials.indexOf(item) !== index
    );

    if (duplicates.length > 0) {
      return { 
        valid: false, 
        message: `Duplicate serial numbers found: ${duplicates.join(', ')}` 
      };
    }

    // Check format (basic validation)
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

  const handleSubmit = async (e) => {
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

    setLoading(true);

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
        
        // Reset form
        setSelectedProduct("");
        setSerialNumbers([""]);
      } else {
        Swal.fire("Error", result.message || "Failed to add serial numbers!", "error");
      }
    } catch (error) {
      console.error('Error adding serial numbers:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setLoading(false);
    }
  };

  if (isLoadingProducts) {
    return (
      <div className="p-6">
        <div className="bg-white p-6 rounded-xl shadow-md max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading products...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <FaBarcode className="text-2xl text-orange-600" />
          <h1 className="text-2xl font-bold text-orange-600">
            Add Product Serial Numbers
          </h1>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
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
              disabled={loading}
            >
              <option value="">-- Select Product --</option>
              {products.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.name} {product.basePrice ? `(₹${product.basePrice.toLocaleString()})` : ''}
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
                      disabled={loading}
                    />
                  </div>
                  {serialNumbers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSerialNumberField(index)}
                      className="text-red-500 hover:text-red-700 p-2"
                      disabled={loading}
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
              disabled={loading}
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
                  <p>Product: {products.find(p => p._id === selectedProduct)?.name}</p>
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
          {products.length === 0 && !isLoadingProducts && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-yellow-800 text-sm">
                <strong>No active products available.</strong> Please ensure products are added and activated in the Product Management section before creating serial numbers.
              </p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setSelectedProduct("");
                setSerialNumbers([""]);
              }}
              className="flex-1 px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
              disabled={loading}
            >
              Clear Form
            </button>
            <button
              type="submit"
              disabled={loading || !selectedProduct || !serialNumbers.some(sn => sn.trim()) || products.length === 0}
              className={`flex-1 px-6 py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${
                loading || !selectedProduct || !serialNumbers.some(sn => sn.trim()) || products.length === 0
                  ? 'bg-gray-400 cursor-not-allowed text-white'
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              }`}
            >
              {loading ? (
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
  );
}
