"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

export default function SearchDetails() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dealership, setDealership] = useState(null);

  const mockDealerships = [
    {
      fullName: "Shivraj Khinchi",
      mobile: "9876543210",
      registrationNumber: "R125365884",
      address: "123 Mahaveer Street, Jaipur",
      email: "shivraj@example.com",
      applyAs: "Dealer",
      companyName: "Mahaveer Agro Engineers",
      products: [
        {
          productName: "Tractor Model X",
          serialNumber: "MX123456789",
          purchaseDate: "2025-01-15",
          productParts: [
            { name: "Engine", serial: "EN123456" },
            { name: "Gearbox", serial: "GB987654" },
          ],
        },
        {
          productName: "Harvester Pro",
          serialNumber: "HP11223344",
          purchaseDate: "2025-03-05",
          productParts: [
            { name: "Blade Set", serial: "BS998877" },
            { name: "Fuel Pump", serial: "FP223344" },
          ],
        },
      ],
    },
    {
      fullName: "Anita Verma",
      mobile: "9876512345",
      registrationNumber: "123654789",
      address: "456 Verma Road, Udaipur",
      email: "anita@example.com",
      applyAs: "Distributor",
      companyName: "Verma Traders",
      products: [
        {
          productName: "Seeder Pro",
          serialNumber: "SP987654321",
          purchaseDate: "2025-03-22",
          productParts: [
            { name: "Hopper", serial: "HP445566" },
            { name: "Discs", serial: "DC778899" },
          ],
        },
      ],
    },
  ];

  const handleSearch = () => {
    const result = mockDealerships.find(
      (d) =>
        d.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.mobile.includes(searchTerm)
    );
    if (result) {
      setDealership(result);
    } else {
      Swal.fire("Not Found", "No user found with that detail.", "error");
      setDealership(null);
    }
  };

  return (
    <div className="min-h-screen py-10 bg-gray-50 rounded-3xl ">
      <div className="p-6 sm:p-10 space-y-10 w-full">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-orange-400">Search Details</h1>
          <p className="text-sm text-gray-500 mt-1">Find user using name or mobile number</p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-center px-4 sm:px-10">
          <input
            type="text"
            placeholder="Enter name or mobile number"
            className="border border-gray-300 px-4 py-2 rounded-lg w-full md:max-w-lg"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button
            onClick={handleSearch}
            className="bg-orange-400  text-white px-6 py-2 rounded-lg hover:bg-orange-400"
          >
            Search
          </button>
        </div>

        {dealership && (
          <div className="border-t pt-8 px-4 sm:px-10 space-y-10">
            {/* Personal Info */}
            <div>
              <h2 className="text-xl font-semibold text-orange-400  mb-4">Personal Details:</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                <Detail label="Full Name" value={dealership.fullName} />
                <Detail label="Mobile Number" value={dealership.mobile} />
                <Detail label="Registration Number" value={dealership.registrationNumber} />
                <Detail label="Address" value={dealership.address} />
                <Detail label="Apply As" value={dealership.applyAs} />
                <Detail label="Company Name" value={dealership.companyName} />
              </div>
            </div>

            {/* Product Info */}
            <div>
              <h2 className="text-xl font-semibold text-orange-400  mb-4">Product Details:</h2>
              {dealership.products.map((product, index) => (
                <div key={index} className="mb-10 border border-orange-200   rounded-xl p-6 bg-white shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                    <Detail label="Product Name" value={product.productName} />
                    <Detail label="Product Serial Number" value={product.serialNumber} />
                    <Detail label="Purchase Date" value={product.purchaseDate} />
                  </div>

                  {product.productParts && product.productParts.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-lg font-semibold text-orange-400  mb-2">Product Parts Serial Numbers:</h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {product.productParts.map((part, idx) => (
                          <li
                            key={idx}
                            className="bg-orange-50 p-4 rounded-lg border border-orange-200   hover:bg-orange-100  transition"
                          >
                            <p className="text-sm text-gray-600">
                              <span className="font-semibold text-orange-400 ">{part.name}</span><br />
                              <span className="text-gray-800">Serial: {part.serial}</span>
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const Detail = ({ label, value }) => (
  <div className="bg-orange-50 p-4 rounded-xl border border-orange-200   hover:bg-orange-100  transition">
    <label className="block text-sm font-semibold text-orange-400  mb-1">{label}</label>
    <p className="text-gray-800 text-base font-medium">{value}</p>
  </div>
);
