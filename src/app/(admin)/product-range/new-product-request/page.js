"use client";
import React, { useState } from "react";
import Image from "next/image";

const products = [
  {
    id: 1,
    name: "Product A",
    price: 1500,
    status: "Pending",
    image: "/images/sample1.jpg",
    discount: "10%",
    dealerName: "Shivraj Enterprises",
    dealerId: "DLR001",
    country: "India",
    state: "Rajasthan",
    district: "Jaipur",
    address: "123, Main Road, Jaipur",
  },
  {
    id: 2,
    name: "Product B",
    price: 2200,
    status: "Approved",
    image: "/images/sample2.jpg",
    discount: "15%",
    dealerName: "Khinchi Agro",
    dealerId: "DLR002",
    country: "India",
    state: "Maharashtra",
    district: "Pune",
    address: "456, Market Street, Pune",
  },
];

export default function NewProductRequestPage() {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [discount, setDiscount] = useState("");

  const handleApprove = () => {
    alert(
      `Product "${selectedProduct.name}" Approved with Discount: ${discount}`
    );
    setSelectedProduct(null);
  };

  const getDiscountedPrice = () => {
    if (!selectedProduct) return 0;
    let discountValue = parseFloat(discount.replace("%", ""));
    if (isNaN(discountValue)) return selectedProduct.price;
    let discountedPrice =
      selectedProduct.price - (selectedProduct.price * discountValue) / 100;
    return discountedPrice.toFixed(2);
  };

  return (
    <div className="min-h-screen p-6 bg-white max-w-6xl mx-auto">
      <h2 className="text-3xl font-bold text-orange-700 mb-6">
        New Product Request
      </h2>

      {/* Product List */}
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
                <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {products.map((req) => (
                <tr key={req.id} className="hover:bg-orange-50 transition">
                  <td className="px-6 py-4">
                    <div className="w-16 h-16 relative">
                      <Image
                        src={req.image}
                        alt={req.name}
                        fill
                        className="object-cover rounded-md"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-800">
                    {req.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    ₹ {req.price}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => {
                        setSelectedProduct(req);
                        setDiscount(req.discount);
                      }}
                      className="px-3 py-1 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden relative">
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4 text-white flex justify-between items-center">
              <h3 className="text-lg font-semibold">Product Details</h3>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-white text-lg hover:scale-110 transition"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              {/* Product Info */}
              <div className="flex items-center gap-6 mb-6">
                <div className="w-28 h-28 relative rounded-xl overflow-hidden shadow-lg">
                  <Image
                    src={selectedProduct.image}
                    alt={selectedProduct.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-800">
                    {selectedProduct.name}
                  </p>
                  <p className="text-gray-600 font-medium">
                    Price: ₹ {selectedProduct.price}
                  </p>
                </div>
              </div>

              {/* Dealer Info */}
              <div className="bg-gray-50 p-4 rounded-lg border mb-6">
                <p className="text-sm">
                  <span className="font-semibold">Dealer Name:</span>{" "}
                  {selectedProduct.dealerName}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">Dealer ID:</span>{" "}
                  {selectedProduct.dealerId}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">Address:</span>{" "}
                  {selectedProduct.address}, {selectedProduct.district},{" "}
                  {selectedProduct.state}, {selectedProduct.country}
                </p>
              </div>

              {/* Discount */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  Discount (%)
                </label>
                <input
                  type="text"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="Enter discount (e.g. 10%)"
                />
              </div>

              {/* Discounted Price */}
              <div className="mb-6 text-gray-700 font-medium">
                Discounted Price:{" "}
                <span className="text-green-600 font-bold">
                  ₹ {getDiscountedPrice()}
                </span>
              </div>

              {/* Approve Button */}
              <div className="flex justify-end">
                <button
                  onClick={handleApprove}
                  className="px-5 py-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold shadow-md hover:scale-105 transition"
                >
                Approve Product
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
