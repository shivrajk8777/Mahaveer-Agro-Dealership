"use client";
import React from "react";

const orders = [
  {
    id: "ORD-001",
    dealerName: "Shivraj Khinchi",
    location: "Jaipur, Rajasthan",
    date: "2025-07-24",
    status: "Pending",
    remarks: "Urgent delivery requested.",
    items: [
      { product: "Tractor Seed Drill", quantity: 2 },
      { product: "Rotavator", quantity: 1 },
    ],
  },
  {
    id: "ORD-002",
    dealerName: "Ravi Yadav",
    location: "Kota, Rajasthan",
    date: "2025-07-23",
    status: "Approved",
    remarks: "",
    items: [
      { product: "Cultivator", quantity: 3 },
    ],
  },
];

export default function ViewOrderRequests() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-10 bg-white rounded-2xl shadow mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Dealership Order Requests</h1>

      {orders.map((order) => (
        <div key={order.id} className="border border-orange-100 rounded-xl p-6 mb-6 bg-orange-50">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-orange-800">
                Order ID: <span className="text-orange-600">{order.id}</span>
              </h2>
              <p className="text-sm text-gray-600">Dealer: {order.dealerName} | {order.location}</p>
              <p className="text-sm text-gray-600">Date: {order.date}</p>
            </div>
            <span className={`mt-3 md:mt-0 px-4 py-1 text-sm rounded-full font-medium
              ${order.status === "Pending" && "bg-yellow-100 text-yellow-700"}
              ${order.status === "Approved" && "bg-green-100 text-green-700"}
              ${order.status === "Delivered" && "bg-blue-100 text-blue-700"}`}>
              {order.status}
            </span>
          </div>

          <div className="mb-4">
            <h3 className="font-semibold text-orange-700 mb-2">Ordered Products:</h3>
            <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
              {order.items.map((item, idx) => (
                <li key={idx}>
                  <strong>{item.product}</strong> — Qty: {item.quantity}
                </li>
              ))}
            </ul>
          </div>

          {order.remarks && (
            <div className="mb-4">
              <h3 className="font-semibold text-orange-700 mb-1">Remarks:</h3>
              <p className="text-sm text-gray-600 italic">{order.remarks}</p>
            </div>
          )}

          <div className="flex justify-end">
            <button className="text-orange-600 hover:underline text-sm font-medium">
              View Details →
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
