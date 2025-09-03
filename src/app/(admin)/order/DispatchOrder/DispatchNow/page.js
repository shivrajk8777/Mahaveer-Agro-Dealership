"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";
import { motion } from "framer-motion";

export default function DispatchNowPage() {
  const [transportName, setTransportName] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverMobile, setDriverMobile] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [ewayBillNumber, setEwayBillNumber] = useState("");

  const [orderedProducts, setOrderedProducts] = useState([
    { id: 1, name: "Harvester Blade", quantity: 2, serials: ["", ""] },
    { id: 2, name: "Tractor Gear", quantity: 1, serials: [""] },
    { id: 3, name: "Pump Motor", quantity: 3, serials: ["", "", ""] },
  ]);

  const handleSerialChange = (productId, index, value) => {
    setOrderedProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, serials: p.serials.map((s, i) => (i === index ? value : s)) }
          : p
      )
    );
  };

  const handleDispatch = (e) => {
    e.preventDefault();

    if (!transportName || !driverName || !driverMobile || !vehicleNumber) {
      Swal.fire("Error", "Please fill all transporter details!", "error");
      return;
    }

    for (let p of orderedProducts) {
      if (p.serials.some((s) => !s.trim())) {
        Swal.fire("Error", `Please enter all serial numbers for ${p.name}`, "error");
        return;
      }
    }

    Swal.fire({
      title: "✅ Dispatch Confirmed",
      text: "Products have been dispatched successfully!",
      icon: "success",
    });

    setTransportName("");
    setDriverName("");
    setDriverMobile("");
    setVehicleNumber("");
    setEwayBillNumber("");
    setOrderedProducts(
      orderedProducts.map((p) => ({ ...p, serials: Array(p.quantity).fill("") }))
    );
  };

  return (
    <div className="min-h-screen justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-orange-700    p-8 text-center">
          <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">
            🚚 Dispatch Now
          </h1>
          <p className="text-orange-100 mt-2 text-lg">
            Enter product serial numbers and transporter details
          </p>
        </div>

        <form onSubmit={handleDispatch} className="p-10 space-y-10">
          {/* Products */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gray-50 p-6 rounded-2xl shadow-md"
          >
            <h2 className="text-2xl font-bold text-orange-800 mb-6">
              📦 Ordered Products
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                <thead className="bg-orange-700 text-white">
                  <tr>
                    <th className="py-3 px-4 text-left">Product Name</th>
                    <th className="py-3 px-4 text-center">Quantity</th>
                    <th className="py-3 px-4 text-left">Serial Numbers</th>
                  </tr>
                </thead>
                <tbody>
                  {orderedProducts.map((product) => (
                    <tr key={product.id} className="border-b hover:bg-gray-100">
                      <td className="py-3 px-4 font-medium">{product.name}</td>
                      <td className="py-3 px-4 text-center">{product.quantity}</td>
                      <td className="py-3 px-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {product.serials.map((serial, index) => (
                            <input
                              key={index}
                              type="text"
                              value={serial}
                              onChange={(e) =>
                                handleSerialChange(product.id, index, e.target.value)
                              }
                              placeholder={`Serial #${index + 1}`}
                              className="border rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                            />
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>

          {/* Transporter Details */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-gray-50 p-6 rounded-2xl shadow-md"
          >
            <h2 className="text-2xl font-bold text-orange-800 mb-6">
              🚛 Transporter Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Transport Name
                </label>
                <input
                  type="text"
                  value={transportName}
                  onChange={(e) => setTransportName(e.target.value)}
                  placeholder="Enter Transport Name"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Driver Name
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Enter Driver Name"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Driver Mobile
                </label>
                <input
                  type="tel"
                  value={driverMobile}
                  onChange={(e) => setDriverMobile(e.target.value)}
                  placeholder="Enter Driver Mobile"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Vehicle Number
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="Enter Vehicle Number"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-gray-700 font-medium mb-2">
                  E-Way Bill Number (Optional)
                </label>
                <input
                  type="text"
                  value={ewayBillNumber}
                  onChange={(e) => setEwayBillNumber(e.target.value)}
                  placeholder="Enter E-Way Bill Number"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
            </div>
          </motion.div>

          {/* Submit */}
          <div className="text-center">
            <a href="./DispatchNow/ProductInvoice"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              className="px-5 py-2 bg-green-600 text-white rounded hover:bg-orange-700"
            >
               Dispatch Now
            </a>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
