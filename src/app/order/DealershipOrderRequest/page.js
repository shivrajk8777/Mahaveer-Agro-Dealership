"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

const products = [
  { id: 1, name: "Tractor Seed Drill" },
  { id: 2, name: "Rotavator" },
  { id: 3, name: "Cultivator" },
  { id: 4, name: "Harvester" },
];

const dealerInfo = {
  name: "Shivraj Khinchi",
  dealershipId: "CERT-0001",
  location: "Jaipur, Rajasthan",
};

export default function DealershipOrderRequest() {
  const [orderItems, setOrderItems] = useState([{ product: "", quantity: "" }]);
  const [remarks, setRemarks] = useState("");

  const handleChange = (index, field, value) => {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
  };

  const addNewItem = () => setOrderItems([...orderItems, { product: "", quantity: "" }]);

  const handleSubmit = (e) => {
    e.preventDefault();
    Swal.fire("Order Submitted", "Your order request has been sent!", "success");
    // You can send data to your backend here
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-indigo-700 mb-4">Dealership Order Request</h1>

      {/* Dealer Info */}
      <section className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-6">
        <h2 className="text-lg font-semibold text-indigo-600 mb-2">Dealer Information</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-700">
          <div><strong>Name:</strong> {dealerInfo.name}</div>
          <div><strong>Dealership ID:</strong> {dealerInfo.dealershipId}</div>
          <div><strong>Location:</strong> {dealerInfo.location}</div>
        </div>
      </section>

      {/* Order Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <h2 className="text-lg font-semibold text-indigo-600">Product Order</h2>

        {orderItems.map((item, index) => (
          <div key={index} className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Select Product</label>
              <select
                value={item.product}
                onChange={(e) => handleChange(index, "product", e.target.value)}
                className="w-full border rounded px-3 py-2"
                required
              >
                <option value="">Select</option>
                {products.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">Quantity</label>
              <input
                type="number"
                value={item.quantity}
                onChange={(e) => handleChange(index, "quantity", e.target.value)}
                className="w-full border rounded px-3 py-2"
                placeholder="e.g. 5"
                required
              />
            </div>

            {index === 0 ? (
              <div className="flex items-end justify-start">
                <button
                  type="button"
                  onClick={addNewItem}
                  className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm"
                >
                  + Add Item
                </button>
              </div>
            ) : null}
          </div>
        ))}

        <div>
          <label className="block text-sm text-gray-600 mb-1">Additional Notes</label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full border rounded px-3 py-2"
            rows={3}
            placeholder="Any special instructions or delivery notes..."
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Submit Order Request
          </button>
        </div>
      </form>
    </div>
  );
}
