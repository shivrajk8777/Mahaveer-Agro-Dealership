"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";

export default function AddProductPage() {
  const [productName, setProductName] = useState("");
  const [dealershipPrice, setDealershipPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [totalPrice, setTotalPrice] = useState(0);

  // Calculate total price whenever dealershipPrice or discount changes
  useEffect(() => {
    if (dealershipPrice && discount >= 0) {
      const discountAmount = (dealershipPrice * discount) / 100;
      setTotalPrice(dealershipPrice - discountAmount);
    }
  }, [dealershipPrice, discount]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!productName || !dealershipPrice) {
      Swal.fire("Error", "Please fill all required fields!", "error");
      return;
    }

    console.log({
      productName,
      dealershipPrice,
      discount,
      totalPrice,
    });

    Swal.fire("Success", "Product added successfully!", "success");

    // Reset form
    setProductName("");
    setDealershipPrice("");
    setDiscount("");
    setTotalPrice(0);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-4">Add New Product</h1>

      {/* Info Box
      <section className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
        <h2 className="text-lg font-semibold text-orange-600 mb-2">Product Information</h2>
        <p className="text-sm text-gray-700">
          Fill in the details below to add a new product with dealership price, discount, and total price calculation.
        </p>
      </section> */}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Product Name */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">Product Name *</label>
          <input
            type="text"
            className="w-full border rounded px-3 py-2"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Enter product name"
            required
          />
        </div>

        {/* Price and Discount */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Dealership Price (₹) *</label>
            <input
              type="number"
              className="w-full border rounded px-3 py-2"
              value={dealershipPrice}
              onChange={(e) => setDealershipPrice(parseFloat(e.target.value) || "")}
              placeholder="Enter dealership price"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Discount (%)</label>
            <input
              type="number"
              className="w-full border rounded px-3 py-2"
              value={discount}
              onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              placeholder="Enter discount percentage"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Total Price (₹)</label>
            <input
              type="number"
              className="w-full border rounded px-3 py-2 bg-gray-100"
              value={totalPrice}
              readOnly
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Add Product
          </button>
        </div>
      </form>
    </div>
  );
}
