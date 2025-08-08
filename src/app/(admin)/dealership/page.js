"use client";
import React from "react";
import { useRouter } from "next/navigation";

const dealerships = [
  {
    id: 1,
    regNo: "CERT-0001",
    fullName: "Shivraj Khinchi",
    companyName: "Mahaveer Agro Engineers",
    email: "shivraj@example.com",
    mobile: "9876543210",
    city: "Jaipur",
    state: "Rajasthan",
    status: "Verified",
  },
  {
    id: 2,
    regNo: "CERT-0002",
    fullName: "Amit Sharma",
    companyName: "Krishi Tools Pvt Ltd",
    email: "amit@example.com",
    mobile: "9123456789",
    city: "Bikaner",
    state: "Rajasthan",
    status: "Pending",
  },
  // More dealers...
];

export default function DealershipsPage() {
  const router = useRouter();

  const handleViewClick = () => {
    router.push("/dealership/dealership-details");
  };

  return (
    <div className="min-h-screen ">
      <div className="max-w-7xl mx-auto bg-white rounded-3xl shadow-2xl p-8 overflow-hidden">
        <div className="mb-8 ">
          <h4 className="text-2xl font-extrabold text-orange-700">Registered Dealerships</h4>
          <p className="text-sm text-gray-500 mt-2">List of all verified and pending dealership applications.</p>
        </div>

        <div className="overflow-x-auto rounded-xl shadow-inner">
          <table className="min-w-full text-sm text-gray-800">
            <thead>
              <tr className="bg-orange-100 text-orange-700 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Reg. No.</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Company</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Location</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dealerships.map((dealer) => (
                <tr
                  key={dealer.id}
                  className="hover:bg-orange-50 transition duration-200"
                >
                  <td className="px-4 py-3 font-bold text-orange-600">{dealer.regNo}</td>
                  <td className="px-4 py-3">{dealer.fullName}</td>
                  <td className="px-4 py-3">{dealer.companyName}</td>
                  <td className="px-4 py-3">{dealer.email}</td>
                  <td className="px-4 py-3">{dealer.mobile}</td>
                  <td className="px-4 py-3">{dealer.city}, {dealer.state}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold shadow-sm ${
                        dealer.status === "Verified"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {dealer.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={handleViewClick}
                      className="text-sm bg-orange-600 text-white px-4 py-1 rounded-full hover:bg-orange-700 transition font-medium shadow"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {dealerships.length === 0 && (
                <tr>
                  <td colSpan="8" className="text-center py-6 text-gray-400">
                    No dealerships registered yet.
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
