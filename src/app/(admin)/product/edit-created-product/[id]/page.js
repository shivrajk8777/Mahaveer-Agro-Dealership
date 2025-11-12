"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaTrash, FaSpinner, FaArrowLeft } from "react-icons/fa";

export default function EditCreatedProduct() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id;
  
  const [loading, setLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isLoadingProduct, setIsLoadingProduct] = useState(true);
  
  // Form data
  const [selectedProduct, setSelectedProduct] = useState("");
  const [productSerial, setProductSerial] = useState("");
  const [parts, setParts] = useState([{ serial: "", name: "" }]);
  
  // Available data
  const [products, setProducts] = useState([]);
  const [spareSerials, setSpareSerials] = useState([]);
  const [usedSerials, setUsedSerials] = useState([]);
  
  // Current product data
  const [currentProduct, setCurrentProduct] = useState(null);
  
  // Load all required data
  useEffect(() => {
    fetchData();
    fetchCurrentProduct();
  }, []);
  
  const fetchData = async () => {
    try {
      setIsLoadingData(true);
      
      // Fetch products
      const productsRes = await fetch('/api/products');
      const productsData = await productsRes.json();
      
      // Fetch spare serials
      const spareSerialsRes = await fetch('/api/spare-serials');
      const spareSerialsData = await spareSerialsRes.json();
      
      // Fetch created products to get used serials
      const createdProductsRes = await fetch('/api/created-products');
      const createdProductsData = await createdProductsRes.json();
      
      if (productsData.success) setProducts(productsData.data);
      if (spareSerialsData.success) setSpareSerials(spareSerialsData.data);
      
      // Extract used serials from created products (excluding current product)
      if (createdProductsData.success) {
        const used = [];
        createdProductsData.data.forEach(product => {
          if (product._id !== productId) {
            // Add product serial
            used.push(product.productSerial);
            // Add spare serials
            product.spareParts.forEach(spare => {
              used.push(spare.spareSerial);
            });
          }
        });
        setUsedSerials(used);
      }
      
    } catch (error) {
      console.error('Error fetching data:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to load data. Please refresh the page.',
        confirmButtonColor: '#ea580c'
      });
    } finally {
      setIsLoadingData(false);
    }
  };
  
  const fetchCurrentProduct = async () => {
    try {
      setIsLoadingProduct(true);
      const response = await fetch(`/api/created-products/${productId}`);
      const result = await response.json();
      
      if (result.success) {
        setCurrentProduct(result.data);
        setSelectedProduct(result.data.product._id);
        setProductSerial(result.data.productSerial);
        
        // Set spare parts
        if (result.data.spareParts.length > 0) {
          setParts(result.data.spareParts.map(spare => ({
            serial: spare.spareSerial,
            name: spare.spareName
          })));
        } else {
          setParts([{ serial: "", name: "" }]);
        }
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('Error fetching current product:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to load product data.',
        confirmButtonColor: '#ea580c'
      }).then(() => {
        router.push('/product/all-created-product');
      });
    } finally {
      setIsLoadingProduct(false);
    }
  };
  
  // Handle part serial change
  const handlePartSerialChange = (index, value) => {
    const updatedParts = [...parts];
    updatedParts[index].serial = value;
    
    // Find spare name by serial number
    const spareSerial = spareSerials.find(serial => serial.serialNumber === value);
    updatedParts[index].name = spareSerial ? spareSerial.spare.name : "";
    
    setParts(updatedParts);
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
    return usedSerials.includes(serial);
  };

  // Get available spare serials (not used)
  const getAvailableSpareSerials = () => {
    return spareSerials.filter(serial => !usedSerials.includes(serial.serialNumber));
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
    
    // Check if product serial already exists (excluding current product)
    if (isSerialUsed(productSerial) && productSerial !== currentProduct.productSerial) {
      Swal.fire({
        icon: 'error',
        title: 'Serial Already Exists',
        text: 'This product serial number is already used in another product.',
        confirmButtonColor: '#ea580c'
      });
      return;
    }
    
    // Check if any spare serial is already used
    const usedSpareSerials = parts
      .filter(part => part.serial)
      .filter(part => isSerialUsed(part.serial) && part.serial !== currentProduct.spareParts.find(sp => sp.spareSerial === part.serial)?.spareSerial);
    
    if (usedSpareSerials.length > 0) {
      Swal.fire({
        icon: 'error',
        title: 'Spare Serial Already Exists',
        text: `The following spare serial numbers are already used: ${usedSpareSerials.map(p => p.serial).join(', ')}`,
        confirmButtonColor: '#ea580c'
      });
      return;
    }
    
    // Validate spare parts
    const validParts = parts.filter(part => part.serial && part.name);
    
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
      
      const response = await fetch(`/api/created-products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: selectedProduct,
          productSerial: productSerial,
          spareParts: validParts.map(part => ({
            spareSerial: part.serial
          }))
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        Swal.fire({
          icon: 'success',
          title: 'Success!',
          text: 'Product updated successfully!',
          confirmButtonColor: '#ea580c'
        }).then(() => {
          router.push('/product/all-created-product');
        });
      } else {
        throw new Error(result.message);
      }
      
    } catch (error) {
      console.error('Error updating product:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.message || 'Failed to update product. Please try again.',
        confirmButtonColor: '#ea580c'
      });
    } finally {
      setLoading(false);
    }
  };

  if (isLoadingData || isLoadingProduct) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
        <div className="flex items-center justify-center py-8">
          <FaSpinner className="animate-spin text-2xl text-orange-500 mr-3" />
          <span className="text-lg text-gray-600">Loading data...</span>
        </div>
      </div>
    );
  }

  if (!currentProduct) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
        <div className="text-center py-8">
          <p className="text-gray-500">Product not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push('/product/all-created-product')}
          className="p-2 text-gray-600 hover:text-gray-800 transition"
        >
          <FaArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-orange-700">Edit Created Product</h1>
      </div>
      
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
            className={`w-full border rounded px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none ${
              productSerial && isSerialUsed(productSerial) && productSerial !== currentProduct.productSerial ? 'border-red-500' : ''
            }`}
            placeholder="Enter product serial number"
            required
          />
          {productSerial && isSerialUsed(productSerial) && productSerial !== currentProduct.productSerial && (
            <p className="text-sm text-red-500 mt-1">This serial number is already used</p>
          )}
        </div>

        {/* Spare Parts */}
        <div>
          <label className="block font-medium mb-2">Spare Parts (Optional)</label>
          {parts.map((part, index) => (
            <div key={index} className="flex gap-3 mb-3 p-3 border border-gray-200 rounded-lg">
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Spare Serial Number</label>
                <input
                  type="text"
                  placeholder="Enter spare serial number"
                  value={part.serial}
                  onChange={(e) => handlePartSerialChange(index, e.target.value)}
                  className={`w-full border rounded px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:outline-none ${
                    part.serial && isSerialUsed(part.serial) && part.serial !== currentProduct.spareParts.find(sp => sp.spareSerial === part.serial)?.spareSerial ? 'border-red-500' : ''
                  }`}
                />
                {part.serial && isSerialUsed(part.serial) && part.serial !== currentProduct.spareParts.find(sp => sp.spareSerial === part.serial)?.spareSerial && (
                  <p className="text-sm text-red-500 mt-1">This serial number is already used</p>
                )}
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Spare Name</label>
                <input
                  type="text"
                  placeholder="Spare name will appear here"
                  value={part.name}
                  readOnly
                  className="w-full border rounded px-3 py-2 bg-gray-100 focus:ring-2 focus:ring-orange-500 focus:outline-none"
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
          ))}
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
            disabled={loading || !selectedProduct || !productSerial}
            className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? <FaSpinner className="animate-spin" /> : null}
            {loading ? 'Updating...' : 'Update Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
