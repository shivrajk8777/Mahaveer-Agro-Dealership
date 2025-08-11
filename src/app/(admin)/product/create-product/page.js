"use client";
import { useState } from "react";

export default function CreateProduct() {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [productSerial, setProductSerial] = useState("");
  const [parts, setParts] = useState([{ serial: "", name: "" }]);

  // Dummy products
  const products = ["Tractor Model A", "Harvester Model B", "Seeder Model C"];

  // Dummy mapping for parts serial to name
  const partsData = {
    "PSN001": "Engine",
    "PSN002": "Gearbox",
    "PSN003": "Hydraulic Pump",
    "PSN004": "Steering Wheel",
  };

  // Handle part serial change
  const handlePartSerialChange = (index, value) => {
    const updatedParts = [...parts];
    updatedParts[index].serial = value;
    updatedParts[index].name = partsData[value] || "";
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

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log({
      selectedProduct,
      productSerial,
      parts,
    });
    alert("Product created successfully!");
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-4">Create Product</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Select Product */}
        <div>
          <label className="block font-medium mb-1">Select Product</label>
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          >
            <option value="">-- Select Product --</option>
            {products.map((prod, idx) => (
              <option key={idx} value={prod}>
                {prod}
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
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        {/* Product Parts Serial Numbers */}
        <div>
          <label className="block font-medium mb-2">Product Parts Serial Numbers</label>
          {parts.map((part, index) => (
            <div key={index} className="flex gap-3 mb-2">
              <input
                type="text"
                placeholder="Enter Part Serial"
                value={part.serial}
                onChange={(e) =>
                  handlePartSerialChange(index, e.target.value)
                }
                className="flex-1 border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="Part Name"
                value={part.name}
                readOnly
                className="flex-1 border rounded px-3 py-2 bg-gray-100"
              />
              <button
                type="button"
                onClick={() => removePartRow(index)}
                className="px-3 py-1 bg-red-500 text-white rounded"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addPartRow}
            className="px-4 py-2 bg-blue-500 text-white rounded"
          >
            Add Part
          </button>
        </div>

        {/* Submit Button */}
        <div>
          <button
            type="submit"
            className="px-6 py-2 bg-green-500 text-white rounded"
          >
            Save Product
          </button>
        </div>
      </form>
    </div>
  );
}
