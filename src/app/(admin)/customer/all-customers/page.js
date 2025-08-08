"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";


const sampleCustomers = [
  {
    fullName: "Shivraj Khinchi",
    mobile: "9876543210",
    email: "shivraj@example.com",
    city: "Jaipur",
    state: "Rajasthan",
    address: "123 Mahaveer Street",
    registrationDate: "2025-07-15",
  },
  {
    fullName: "Anita Verma",
    mobile: "9876512345",
    email: "anita@example.com",
    city: "Udaipur",
    state: "Rajasthan",
    address: "456 Lakeview Road",
    registrationDate: "2025-07-20",
  },
];

export default function AllCustomersList() {
  const [search, setSearch] = useState("");

  const filtered = sampleCustomers.filter((cust) =>
    cust.fullName.toLowerCase().includes(search.toLowerCase()) ||
    cust.mobile.includes(search)
  );

  const handleViewDetails = (customer) => {
    Swal.fire({
      title: `<strong>${customer.fullName}</strong>`,
      html: `
        <div class="text-left text-sm space-y-1">
          <p><b>Mobile:</b> ${customer.mobile}</p>
          <p><b>Email:</b> ${customer.email || '-'}</p>
          <p><b>City:</b> ${customer.city}</p>
          <p><b>State:</b> ${customer.state}</p>
          <p><b>Address:</b> ${customer.address}</p>
          <p><b>Registration Date:</b> ${customer.registrationDate}</p>
        </div>
      `,
      confirmButtonText: "Close",
      confirmButtonColor: "#6366f1",
      showClass: {
        popup: 'animate__animated animate__fadeInDown'
      },
      hideClass: {
        popup: 'animate__animated animate__fadeOutUp'
      }
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-orange-700">All Customers</h1>
          <p className="text-gray-500 text-sm">List of all registered customers</p>
        </div>

        {/* Search */}
        <div className="flex justify-center">
          <input
            type="text"
            placeholder="Search by name or mobile"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-lg px-4 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring focus:border-orange-400"
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto bg-white shadow rounded-2xl">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-orange-600 text-white">
              <tr>
                <th className="px-6 py-3 text-left font-semibold">Name</th>
                <th className="px-6 py-3 text-left font-semibold">Mobile</th>
                <th className="px-6 py-3 text-left font-semibold">Email</th>
                <th className="px-6 py-3 text-left font-semibold">City</th>
                <th className="px-6 py-3 text-left font-semibold">Date</th>
                <th className="px-6 py-3 text-center font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length > 0 ? (
                filtered.map((cust, idx) => (
                  <tr key={idx} className="hover:bg-orange-50 transition">
                    <td className="px-6 py-4 font-medium text-gray-800">{cust.fullName}</td>
                    <td className="px-6 py-4 text-gray-600">{cust.mobile}</td>
                    <td className="px-6 py-4 text-gray-600">{cust.email || "-"}</td>
                    <td className="px-6 py-4 text-gray-600">{cust.city}</td>
                    <td className="px-6 py-4 text-gray-500">{cust.registrationDate}</td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleViewDetails(cust)}
                        className="bg-orange-600 text-white px-4 py-1.5 rounded-lg hover:bg-orange-700 transition"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-6 text-center text-gray-500">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
