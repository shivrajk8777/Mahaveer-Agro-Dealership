"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaTrash, FaSpinner } from "react-icons/fa";

export default function CreateProduct() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  // Form data
  const [selectedProduct, setSelectedProduct] = useState("");
  const [productSerial, setProductSerial] = useState("");
  const [parts, setParts] = useState([{ serial: "", name: "" }]);
  
  // Available data
  const [products, setProducts] = useState([]);
  const [spareSerials, setSpareSerials] = useState([]);
  const [usedSerials, setUsedSerials] = useState([]);
  
  // Load all required data
  useEffect(() => {
    fetchData();
  }, []);
  
  const fetchData = async () => {
    try {
      setIsLoadingData(true);
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
      
      // Fetch products
      const productsRes = await fetch('/api/products', { headers });
      const productsData = await productsRes.json();
      
      // Fetch spare serials
      const spareSerialsRes = await fetch('/api/spare-serials', { headers });
      const spareSerialsData = await spareSerialsRes.json();
      
      // Fetch created products to get used serials
      const createdProductsRes = await fetch('/api/created-products', { headers });
      const createdProductsData = await createdProductsRes.json();
      
      if (productsData.success) {
        // Filter only active products
        const activeProducts = (productsData.products || []).filter(p => p.isActive);
        setProducts(activeProducts);
      }
      if (spareSerialsData.success) setSpareSerials(spareSerialsData.data || []);
      
             // Extract used serials from created products
       if (createdProductsData.success) {
         const used = [];
         (createdProductsData.data || []).forEach(product => {
           // Add product serial
           if (product.productSerial) {
             used.push(product.productSerial.toUpperCase());
           }
           // Add spare serials
           if (product.spareParts && Array.isArray(product.spareParts)) {
             product.spareParts.forEach(spare => {
               if (spare.spareSerial) {
                 used.push(spare.spareSerial.toUpperCase());
               }
             });
           }
         });
         setUsedSerials(used);
       }
      
    } catch (error) {
      console.error('Error fetching data:', error);
      
      // Handle specific error cases
      if (error.message && error.message.includes('401')) {
        Swal.fire({
          icon: 'error',
          title: 'Authentication Error',
          text: 'Please login again.',
          confirmButtonColor: '#ea580c'
        }).then(() => {
          router.push('/login');
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Failed to load data. Please refresh the page.',
          confirmButtonColor: '#ea580c'
        });
      }
    } finally {
      setIsLoadingData(false);
    }
  };
  
  // Handle part serial change
  const handlePartSerialChange = (index, value) => {
    const updatedParts = [...parts];
    updatedParts[index].serial = value;
    
    // Find spare name by serial number (case-insensitive)
    const spareSerial = spareSerials.find(serial => 
      serial.serialNumber && serial.serialNumber.toUpperCase() === value.toUpperCase()
    );
    updatedParts[index].name = spareSerial && spareSerial.spare ? spareSerial.spare.name : "";
    
    setParts(updatedParts);
  };

  // Get filtered spare serials for dropdown
  const getFilteredSpareSerials = (searchTerm) => {
    if (!searchTerm) return [];
    
    return spareSerials
      .filter(serial => 
        serial.serialNumber.toUpperCase().includes(searchTerm.toUpperCase()) &&
        !usedSerials.includes(serial.serialNumber.toUpperCase())
      )
      .slice(0, 5); // Limit to 5 suggestions
  };

  // Add new part row
  const addPartRow = () => {
    setParts([...parts, { serial: "", name: "" }]);
  };

  // Remove part row
  const removePartRow = (index) => {
    const updatedParts = parts.filter((_, i) => i !== index);
    setParts(updatedParts);
  };

  // Check if serial is already used
  const isSerialUsed = (serial) => {
    if (!serial) return false;
    return usedSerials.includes(serial.toUpperCase());
  };

  // Check if product serial exists in product-serials for the selected product
  const checkProductSerialValidation = async (serial, productId) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return { valid: false, error: 'No authentication token' };

      const response = await fetch('/api/product-serials', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (!result.success) return { valid: false, error: result.message };

      // Find the serial number in the product-serials data
      const serialItem = result.data.find(item => 
        item.serialNumber && item.serialNumber.toUpperCase() === serial.toUpperCase()
      );

      if (!serialItem) {
        return { 
          valid: false, 
          error: `This serial number "${serial}" is not registered yet in the product serial numbers system. Please add it first.`
        };
      }

      // Check if the serial exists for the selected product
      const isForSelectedProduct = serialItem.product && serialItem.product._id === productId;
      
      if (!isForSelectedProduct) {
        return { 
          valid: false, 
          error: `This serial number "${serial}" is registered for product "${serialItem.product?.name || 'Unknown Product'}", not for the selected product.`
        };
      }

      return { valid: true, serialItem };
    } catch (error) {
      console.error('Error checking product serial:', error);
      return { valid: false, error: 'Failed to check product serial' };
    }
  };

  // Get available spare serials (not used)
  const getAvailableSpareSerials = () => {
    return spareSerials.filter(serial => 
      !usedSerials.includes(serial.serialNumber.toUpperCase())
    );
  };

  // Validate spare serial exists
  const validateSpareSerial = (serial) => {
    if (!serial) return { valid: false, message: 'Serial number is required' };
    
    const spareSerial = spareSerials.find(s => 
      s.serialNumber.toUpperCase() === serial.toUpperCase()
    );
    
    if (!spareSerial) {
      return { valid: false, message: 'Spare serial number not found' };
    }
    
    if (isSerialUsed(serial)) {
      return { valid: false, message: 'This serial number is already used in another product' };
    }
    
    return { valid: true, spareSerial };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedProduct || !productSerial) {
      Swal.fire({
        icon: 'error',
        title: 'Validation Error',
        text: 'Please select a product and enter product serial number.',
        confirmButtonColor: '#ea580c'
      });
      return;
    }
    
    // Sanitize product serial
    const sanitizedProductSerial = productSerial.trim().toUpperCase();
    
    // Check if product serial already exists in created products
    if (isSerialUsed(sanitizedProductSerial)) {
      Swal.fire({
        icon: 'error',
        title: 'Serial Already Exists',
        text: 'This product serial number is already used in another created product.',
        confirmButtonColor: '#ea580c'
      });
      return;
    }

    // Check if product serial is registered and valid for the selected product
    const productSerialValidation = await checkProductSerialValidation(sanitizedProductSerial, selectedProduct);
    if (!productSerialValidation.valid) {
      Swal.fire({
        icon: 'error',
        title: 'Product Serial Validation Failed',
        text: productSerialValidation.error,
        confirmButtonColor: '#ea580c'
      });
      return;
    }
    
    // Validate spare parts
    const validParts = [];
    const invalidParts = [];
    
    for (const part of parts) {
      if (part.serial && part.serial.trim()) {
        const validation = validateSpareSerial(part.serial.trim());
        if (validation.valid) {
          validParts.push({
            spareSerial: part.serial.trim().toUpperCase(),
            spareName: validation.spareSerial.spare.name
          });
        } else {
          invalidParts.push({ serial: part.serial, message: validation.message });
        }
      }
    }
    
    if (invalidParts.length > 0) {
      const errorMessages = invalidParts.map(p => `${p.serial}: ${p.message}`).join('\n');
      Swal.fire({
        icon: 'error',
        title: 'Invalid Spare Serials',
        text: errorMessages,
        confirmButtonColor: '#ea580c'
      });
      return;
    }
    
    // Check for duplicate spare serials in the same product
    const spareSerialsInProduct = validParts.map(p => p.spareSerial);
    const duplicates = spareSerialsInProduct.filter((item, index) => 
      spareSerialsInProduct.indexOf(item) !== index
    );
    
    if (duplicates.length > 0) {
      Swal.fire({
        icon: 'error',
        title: 'Duplicate Spare Serials',
        text: `The following spare serial numbers are duplicated: ${duplicates.join(', ')}`,
        confirmButtonColor: '#ea580c'
      });
      return;
    }
    
    try {
      setLoading(true);
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        Swal.fire({
          icon: 'error',
          title: 'Authentication Error',
          text: 'Please login again.',
          confirmButtonColor: '#ea580c'
        });
        return;
      }
      
      const response = await fetch('/api/created-products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: selectedProduct,
          productSerial: sanitizedProductSerial,
          spareParts: validParts
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        Swal.fire({
          icon: 'success',
          title: 'Success!',
          text: 'Product created successfully!',
          confirmButtonColor: '#ea580c'
        }).then(() => {
          router.push('/product/all-created-product');
        });
      } else {
        throw new Error(result.message);
      }
      
    } catch (error) {
      console.error('Error creating product:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.message || 'Failed to create product. Please try again.',
        confirmButtonColor: '#ea580c'
      });
    } finally {
      setLoading(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
        <div className="flex items-center justify-center py-8">
          <FaSpinner className="animate-spin text-2xl text-orange-500 mr-3" />
          <span className="text-lg text-gray-600">Loading data...</span>
        </div>
      </div>
    );
  }

  // Check if we have the minimum required data
  const hasRequiredData = products.length > 0;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-4">Create Product</h1>
      
      {!hasRequiredData && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <h3 className="font-medium text-yellow-800 mb-2">Missing Required Data</h3>
          <div className="text-sm text-yellow-700">
            {products.length === 0 && <p>• No active products available for selection</p>}
          </div>
          <p className="text-sm text-yellow-600 mt-2">
            Please ensure products are added and activated in the Product Management section before creating products.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Select Product */}
        <div>
          <label className="block font-medium mb-1">Select Product</label>
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none"
            required
          >
            <option value="">-- Select Product --</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name} - ₹{product.basePrice?.toLocaleString()}
              </option>
            ))}
          </select>
        </div>

        {/* Product Serial Number */}
        <div>
          <label className="block font-medium mb-1">Product Serial Number</label>
          <input
            type="text"
            value={productSerial}
            onChange={(e) => setProductSerial(e.target.value)}
            className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none"
            placeholder="Enter product serial number"
            required
          />
        </div>

        {/* Spare Parts */}
        <div>
          <label className="block font-medium mb-2">Spare Parts (Optional)</label>
          {parts.map((part, index) => {
            const validation = part.serial ? validateSpareSerial(part.serial) : { valid: true };
            const isError = part.serial && !validation.valid;
            const isSuccess = part.serial && validation.valid;
            
            return (
              <div key={index} className="flex gap-3 mb-3 p-3 border border-gray-200 rounded-lg">
                <div className="flex-1 relative">
                  <label className="block text-sm font-medium mb-1">Spare Serial Number</label>
                  <input
                    type="text"
                    placeholder="Enter spare serial number"
                    value={part.serial}
                    onChange={(e) => handlePartSerialChange(index, e.target.value)}
                    className={`w-full border rounded px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none ${
                      isError ? 'border-red-500' : isSuccess ? 'border-green-500' : ''
                    }`}
                  />
                  {isError && (
                    <p className="text-sm text-red-500 mt-1">{validation.message}</p>
                  )}
                  {isSuccess && (
                    <p className="text-sm text-green-500 mt-1">✓ Valid spare serial</p>
                  )}
                  
                  {/* Suggestions dropdown */}
                  {part.serial && !isSuccess && !isError && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                      {getFilteredSpareSerials(part.serial).map((suggestion, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePartSerialChange(index, suggestion.serialNumber)}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                        >
                          <div className="font-medium">{suggestion.serialNumber}</div>
                          <div className="text-sm text-gray-600">{suggestion.spare.name}</div>
                        </button>
                      ))}
                      {getFilteredSpareSerials(part.serial).length === 0 && (
                        <div className="px-3 py-2 text-sm text-gray-500">
                          No matching spare serials found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Spare Name</label>
                  <input
                    type="text"
                    placeholder="Spare name will appear here"
                    value={part.name}
                    readOnly
                    className={`w-full border rounded px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none ${
                      isSuccess ? 'bg-green-50' : 'bg-gray-100'
                    }`}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => removePartRow(index)}
                    className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition"
                    disabled={parts.length === 1}
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={addPartRow}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition flex items-center gap-2"
          >
            <FaPlus /> Add Spare Part
          </button>
        </div>

        {/* Available Spare Serials Info */}
        {getAvailableSpareSerials().length > 0 && (
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-medium mb-2 text-blue-800">Available Spare Serial Numbers:</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
              {getAvailableSpareSerials().slice(0, 12).map((serial, index) => (
                <div key={index} className="text-blue-700">
                  {serial.serialNumber} - {serial.spare.name}
                </div>
              ))}
              {getAvailableSpareSerials().length > 12 && (
                <div className="text-blue-600 italic">
                  ... and {getAvailableSpareSerials().length - 12} more
                </div>
              )}
            </div>
          </div>
        )}

        {/* Summary */}
        {(selectedProduct || parts.some(p => p.serial)) && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-medium mb-2">Summary:</h3>
            {selectedProduct && (
              <p><strong>Product:</strong> {products.find(p => p._id === selectedProduct)?.name}</p>
            )}
            {productSerial && (
              <p><strong>Product Serial:</strong> {productSerial}</p>
            )}
            {parts.filter(p => p.serial).length > 0 && (
              <div>
                <p><strong>Spare Parts:</strong></p>
                <ul className="list-disc list-inside ml-4">
                  {parts
                    .filter(part => part.serial)
                    .map((part, index) => (
                      <li key={index}>
                        {part.name} - {part.serial}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Submit Button */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => router.push('/product/all-created-product')}
            className="px-6 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !selectedProduct || !productSerial || !hasRequiredData}
            className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? <FaSpinner className="animate-spin" /> : null}
            {loading ? 'Creating...' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
