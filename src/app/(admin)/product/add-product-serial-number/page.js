"use client";
import { useState } from "react";
import Swal from "sweetalert2";

export default function AddProductSerialNumber() {
  const [productName, setProductName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [loading, setLoading] = useState(false);

  // Example product list (replace with API data if needed)
  const productList = [
    { id: 1, name: "Tractor Model A" },
    { id: 2, name: "Rotavator 6ft" },
    { id: 3, name: "Cultivator 9 Tynes" },
    { id: 4, name: "Seed Drill Machine" },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!productName) {
      Swal.fire("Error", "Please select a product", "error");
      return;
    }
    if (!serialNumber.trim()) {
      Swal.fire("Error", "Please enter serial number(s)", "error");
      return;
    }

    setLoading(true);

    // Simulate API
    setTimeout(() => {
      setLoading(false);
      Swal.fire("Success", "Product Serial Number added successfully", "success");
      setProductName("");
      setSerialNumber("");
    }, 1000);
  };

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-orange-600 mb-6">
          Add Product Serial Number
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Select Product */}
          <div>
            <label className="block font-medium mb-1">Select Product</label>
            <select
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="">-- Select Product --</option>
              {productList.map((product) => (
                <option key={product.id} value={product.name}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          {/* Serial Numbers */}
          <div>
            <label className="block font-medium mb-1">Serial Numbers</label>
            <textarea
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="Enter serial numbers separated by commas"
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-400"
            ></textarea>
            <p className="text-xs text-gray-500">
              Example: SN001, SN002, SN003
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="bg-orange-500 hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-lg shadow w-full"
          >
            {loading ? "Saving..." : "Add Serial Number"}
          </button>
        </form>
      </div>
    </div>
  );
}
