"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

const initialOrders = [
  {
    id: "ORD-003",
    dealerName: "Manoj Singh",
    location: "Udaipur, Rajasthan",
    date: "2025-07-24",
    remarks: "Urgent requirement",
    status: "Forwarded",
    items: [
      { product: "Seed Drill", quantity: 2 },
      { product: "Power Harrow", quantity: 1 },
    ],
  },
];

export default function ManufacturingOrders() {
  const [orders, setOrders] = useState(initialOrders);

  const updateStatus = (id, newStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === id ? { ...order, status: newStatus } : order
      )
    );
    Swal.fire({
      icon: "success",
      title: `Order marked as ${newStatus}`,
      timer: 1000,
      showConfirmButton: false,
    });
  };

  return (
    <div className="max-w-6xl mx-auto p-6 py-10">
      <h1 className="text-2xl font-bold text-indigo-700 mb-6">Manufacturing Order Requests</h1>

      {orders.map((order) => (
        <div
          key={order.id}
          className="bg-white border border-indigo-100 rounded-xl p-6 mb-6 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-indigo-800">Order ID: {order.id}</h2>
              <p className="text-sm text-gray-600">
                Dealer: {order.dealerName} | {order.location}
              </p>
              <p className="text-sm text-gray-600">Date: {order.date}</p>
            </div>
            <span
              className={`mt-2 md:mt-0 px-3 py-1 rounded-full text-sm font-medium ${
                order.status === "Forwarded"
                  ? "bg-yellow-100 text-yellow-700"
                  : order.status === "In Production"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {order.status}
            </span>
          </div>

          <div className="text-sm text-gray-700 mb-4 space-y-1">
            <p>
              <strong>Remarks:</strong>{" "}
              {order.remarks || <span className="italic text-gray-400">None</span>}
            </p>
            <p>
              <strong>Products:</strong>
            </p>
            <ul className="list-disc list-inside">
              {order.items.map((item, idx) => (
                <li key={idx}>
                  {item.product} — Qty: {item.quantity}
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          {order.status === "Forwarded" && (
            <div className="flex justify-end gap-4">
              <button
                className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                onClick={() => updateStatus(order.id, "In Production")}
              >
                Mark as In Production
              </button>
            </div>
          )}

          {order.status === "In Production" && (
            <div className="flex justify-end gap-4">
              <button
                className="px-5 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                onClick={() => updateStatus(order.id, "Completed")}
              >
                Mark as Completed
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
