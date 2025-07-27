"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

const initialOrders = [
  {
    id: "ORD-101",
    dealerName: "Ravi Sharma",
    location: "Jaipur, Rajasthan",
    date: "2025-07-24",
    remarks: "Urgent requirement",
    dispatched: false,
    items: [
      { product: "Rotavator", quantity: 2 },
      { product: "Seed Drill", quantity: 1 },
    ],
    dispatchDetails: null,
  },
];

export default function DispatchOrders() {
  const [orders, setOrders] = useState(initialOrders);

  const handleDispatch = async (orderId) => {
    const order = orders.find((o) => o.id === orderId);

    const itemsHTML = order.items
      .map(
        (item, idx) => `
        <div style="margin-bottom:10px; padding:10px; border:1px solid #ddd; border-radius:6px;">
          <label style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
            <span>${item.product} (Qty: ${item.quantity})</span>
            <input type="checkbox" id="item-${idx}" />
          </label>
          <input id="serial-${idx}" class="swal2-input" placeholder="Serial Numbers (comma-separated)" />
        </div>
      `
      )
      .join("");

    const { value: formValues } = await Swal.fire({
      title: "🚚 Enter Dispatch Details",
      html: `
        <div style="text-align:left; max-height:400px; overflow-y:auto;">
          ${itemsHTML}
          <hr style="margin:10px 0;" />
          <input type="datetime-local" id="dispatchDate" class="swal2-input" placeholder="Dispatch Date & Time" />
          <input id="transportName" class="swal2-input" placeholder="Transport Name" />
          <input id="vehicleNumber" class="swal2-input" placeholder="Vehicle Number" />
          <input id="driverContact" class="swal2-input" placeholder="Driver Contact" />
        </div>
      `,
      focusConfirm: false,
      preConfirm: () => {
        const selectedItems = order.items
          .map((item, i) => {
            const checked = document.getElementById(`item-${i}`).checked;
            const serialInput = document.getElementById(`serial-${i}`).value;
            if (checked) {
              return {
                ...item,
                serialNumbers: serialInput
                  .split(",")
                  .map((s) => s.trim())
                  .filter((s) => s),
              };
            }
            return null;
          })
          .filter(Boolean);

        return {
          dispatchDate: document.getElementById("dispatchDate").value,
          transportName: document.getElementById("transportName").value,
          vehicleNumber: document.getElementById("vehicleNumber").value,
          driverContact: document.getElementById("driverContact").value,
          items: selectedItems,
        };
      },
    });

    if (
      formValues &&
      formValues.dispatchDate &&
      formValues.transportName &&
      formValues.items.length > 0
    ) {
      const updated = orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              dispatched: true,
              dispatchDetails: formValues,
            }
          : o
      );
      setOrders(updated);
      Swal.fire("Success", "Order dispatched successfully!", "success");
    } else {
      Swal.fire(
        "Error",
        "Please select at least one product and fill all dispatch fields.",
        "error"
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold text-indigo-700 mb-6">Dispatch Orders</h1>

      {orders.map((order) => (
        <div
          key={order.id}
          className="bg-white border border-indigo-100 rounded-xl p-6 mb-6 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-indigo-800">
                Order ID: {order.id}
              </h2>
              <p className="text-sm text-gray-600">
                Dealer: {order.dealerName} | {order.location}
              </p>
              <p className="text-sm text-gray-600">Date: {order.date}</p>
            </div>
            <span
              className={`mt-2 md:mt-0 px-3 py-1 rounded-full text-sm font-medium ${
                order.dispatched
                  ? "bg-green-100 text-green-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}
            >
              {order.dispatched ? "Dispatched" : "Pending"}
            </span>
          </div>

          <div className="text-sm text-gray-700 mb-4 space-y-1">
            <p>
              <strong>Remarks:</strong>{" "}
              {order.remarks || (
                <span className="italic text-gray-400">None</span>
              )}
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

          {order.dispatched && order.dispatchDetails && (
            <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-200 mb-6 shadow-sm">
              <h3 className="text-lg font-bold text-indigo-700 mb-4 flex items-center gap-2">
                <svg
                  className="w-6 h-6 text-indigo-500"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 17v-2a4 4 0 014-4h4m0 0V9m0 2l-6-6-6 6"
                  />
                </svg>
                Dispatch Details
              </h3>

              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-800">
                <div>
                  <p className="font-semibold text-gray-600">
                    Dispatch Date & Time
                  </p>
                  <p>
                    {new Date(
                      order.dispatchDetails.dispatchDate
                    ).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-gray-600">
                    Transport Name
                  </p>
                  <p>{order.dispatchDetails.transportName}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-600">
                    Vehicle Number
                  </p>
                  <p>{order.dispatchDetails.vehicleNumber}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-600">
                    Driver Contact
                  </p>
                  <p>{order.dispatchDetails.driverContact}</p>
                </div>
              </div>

              <div className="mt-6">
                <p className="font-semibold text-gray-700 mb-2">
                  📦 Dispatched Products:
                </p>
                <div className="grid gap-3">
                  {order.dispatchDetails.items.map((item, i) => (
                    <div
                      key={i}
                      className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
                    >
                      <p className="text-sm font-medium text-indigo-600">
                        {item.product} — Qty: {item.quantity}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        <strong>Serial Numbers:</strong>{" "}
                        {item.serialNumbers.join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!order.dispatched && (
            <div className="flex justify-end">
              <button
                onClick={() => handleDispatch(order.id)}
                className="px-5 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                Dispatch Now
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
