"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

const initialOrders = [
  {
    id: "ORD-003",
    dealerName: "Manoj Singh",
    location: "Udaipur, Rajasthan",
    date: "2025-07-24",
    remarks: "Please process urgently.",
    items: [
      { product: "Seed Drill", quantity: 2 },
      { product: "Power Harrow", quantity: 1 },
    ],
    status: "Pending",
  },
  {
    id: "ORD-004",
    dealerName: "Pooja Meena",
    location: "Bhilwara, Rajasthan",
    date: "2025-07-23",
    remarks: "",
    items: [{ product: "Rotavator", quantity: 3 }],
    status: "Pending",
  },
];

export default function AcceptOrderRequests() {
  const [orders, setOrders] = useState(initialOrders);

  const handleStatusUpdate = (id, newStatus) => {
    const updated = orders.map((order) =>
      order.id === id ? { ...order, status: newStatus } : order
    );
    setOrders(updated);
  };

  const handleForwardToManufacturing = (id) => {
    Swal.fire({
      title: "Forward to Manufacturing?",
      text: "Do you want to send this order to the manufacturing plant?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Forward",
    }).then((result) => {
      if (result.isConfirmed) {
        handleStatusUpdate(id, "Forwarded");
        Swal.fire("Forwarded!", "Order sent to manufacturing plant.", "success");
      }
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 bg-white rounded-2xl shadow mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">Accept Order Requests</h1>

      {orders.map((order) => (
        <div
          key={order.id}
          className={`border rounded-xl p-6 mb-6 ${
            order.status === "Pending"
              ? "bg-orange-50 border-orange-100"
              : order.status === "Approved"
              ? "bg-green-50 border-green-200"
              : order.status === "Forwarded"
              ? "bg-blue-50 border-blue-200"
              : "bg-red-50 border-red-200"
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-orange-800">
                Order ID: <span className="text-orange-600">{order.id}</span>
              </h2>
              <p className="text-sm text-gray-600">
                Dealer: {order.dealerName} | {order.location}
              </p>
              <p className="text-sm text-gray-600">Date: {order.date}</p>
            </div>
            <span
              className={`mt-2 md:mt-0 px-3 py-1 rounded-full text-sm font-medium ${
                order.status === "Approved"
                  ? "bg-green-100 text-green-700"
                  : order.status === "Rejected"
                  ? "bg-red-100 text-red-700"
                  : order.status === "Forwarded"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-yellow-100 text-yellow-800"
              }`}
            >
              {order.status}
            </span>
          </div>

          <div className="text-sm text-gray-700 space-y-1 mb-4">
            <p>
              <strong>Remarks:</strong>{" "}
              {order.remarks || <span className="italic text-gray-400">None</span>}
            </p>
            <p>
              <strong>Products:</strong>
            </p>
            <ul className="list-disc list-inside">
              {order.items.map((item, i) => (
                <li key={i}>
                  {item.product} — Qty: {item.quantity}
                </li>
              ))}
            </ul>
          </div>

          {/* Action buttons */}
          {order.status === "Pending" && (
            <div className="flex justify-end gap-4">
              <button
                onClick={() => handleStatusUpdate(order.id, "Rejected")}
                className="px-5 py-2 bg-red-500 text-white rounded hover:bg-red-600"
              >
                Reject
              </button>
              <button
                onClick={() => handleStatusUpdate(order.id, "Approved")}
                className="px-5 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Approve
              </button>
            </div>
          )}

          {order.status === "Approved" && (
            <div className="flex justify-end">
              <button
                onClick={() => handleForwardToManufacturing(order.id)}
                className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Forward to Manufacturing Plant
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
