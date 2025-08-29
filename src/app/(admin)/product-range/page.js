"use client";
import React, { useState } from "react";
import Image from "next/image";

export default function Page() {
  // 🔹 Master Product List (Static)
  const productCatalog = [
    {
      id: 101,
      name: "Tractor Plough",
      price: 25000,
      image: "/images/products/plough.jpg",
    },
    {
      id: 102,
      name: "Seed Drill",
      price: 15000,
      image: "/images/products/seed-drill.jpg",
    },
    {
      id: 103,
      name: "Fertilizer Spreader",
      price: 12000,
      image: "/images/products/spreader.jpg",
    },
    {
      id: 104,
      name: "Rotavator",
      price: 30000,
      image: "/images/products/rotavator.jpg",
    },
  ];

  // 🔹 Current Products State
  const [products, setProducts] = useState([
    {
      id: 1,
      name: "Tractor Plough",
      price: 25000,
      status: "approved",
      image: "/images/products/plough.jpg",
    },
    {
      id: 2,
      name: "Seed Drill",
      price: 15000,
      status: "pending",
      image: "/images/products/seed-drill.jpg",
    },
  ]);

  // 🔹 New Product State
  const [newProduct, setNewProduct] = useState({
    id: "",
    name: "",
    price: "",
    status: "pending",
    image: "",
  });

  const [showForm, setShowForm] = useState(false);

  // 🔹 Status Colors
  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-200 text-gray-600";
    }
  };

  const formatStatus = (status) =>
    status.charAt(0).toUpperCase() + status.slice(1);

  // 🔹 Handle Product Select
  const handleProductSelect = (e) => {
    const selectedId = parseInt(e.target.value);
    const selectedProduct = productCatalog.find((p) => p.id === selectedId);
    if (selectedProduct) {
      setNewProduct({
        ...newProduct,
        id: selectedProduct.id,
        name: selectedProduct.name,
        price: selectedProduct.price,
        image: selectedProduct.image,
      });
    }
  };

  // 🔹 Add Product Handler
  const handleAddProduct = (e) => {
    e.preventDefault();

    if (!newProduct.id) {
      alert("Please select a product");
      return;
    }

    const newEntry = {
      id: products.length + 1,
      name: newProduct.name,
      price: newProduct.price,
      status: newProduct.status,
      image: newProduct.image,
    };

    setProducts([...products, newEntry]);
    setNewProduct({ id: "", name: "", price: "", status: "pending", image: "" });
    setShowForm(false);
  };

  return (
    <div className="min-h-screen p-6 bg-white max-w-6xl mx-auto shadow-xl rounded-2xl space-y-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h4 className="text-3xl font-extrabold text-orange-700">
            Product Range
          </h4>
          <p className="text-gray-500 mt-2">
            Manage all products and their status.
          </p>
          <span className="text-sm text-gray-600">
            Total: {products.length} products
          </span>
        </div>

        {/* Add Product Button */}
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg shadow hover:bg-orange-700 transition"
        >
          {showForm ? "Close" : "Add Product"}
        </button>
      </div>

      {/* Add Product Form */}
      {showForm && (
        <form
          onSubmit={handleAddProduct}
          className="bg-orange-50 p-6 rounded-xl shadow-md space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Product Select */}
            <select
              className="border p-2 rounded"
              value={newProduct.id}
              onChange={handleProductSelect}
            >
              <option value="">Select Product</option>
              {productCatalog.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name}
                </option>
              ))}
            </select>

            {/* Price (Auto-filled) */}
            <input
              type="text"
              placeholder="Price"
              className="border p-2 rounded bg-gray-100"
              value={newProduct.price}
              disabled
            />

           
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Save Product
          </button>
        </form>
      )}

      {/* Product List View */}
      <div className="bg-white shadow-md rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-orange-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Image
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Product Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-orange-50 transition">
                  {/* Image */}
                  <td className="px-6 py-4 text-sm font-medium text-orange-700">
                    <div className="w-16 h-16 relative">
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-cover rounded-lg"
                      />
                    </div>
                  </td>

                  {/* Name */}
                  <td className="px-6 py-4 text-sm text-gray-800 font-semibold">
                    {product.name}
                  </td>

                  {/* Price */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    ₹ {product.price.toLocaleString()}
                  </td>

                  {/* Status */}
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                        product.status
                      )}`}
                    >
                      {formatStatus(product.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <div className="text-center text-gray-400 py-8">
          <p className="text-lg">No products found.</p>
          <p className="text-sm mt-2">New products will appear here.</p>
        </div>
      )}
    </div>
  );
}
