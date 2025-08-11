"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { FaBuilding, FaEnvelope, FaPhoneAlt, FaMapMarkerAlt } from "react-icons/fa";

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
];

export default function DealershipsPage() {
  const router = useRouter();

  const handleViewClick = () => {
    router.push("/dealership/dealership-details");
  };

  return (
    <div className="min-h-screen p-6 bg-orange-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h4 className="text-3xl font-extrabold text-orange-700">
            Registered Dealerships
          </h4>
          <p className="text-gray-500 mt-2">
            List of all verified and pending dealership applications.
          </p>
        </div>

        {/* Card Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {dealerships.map((dealer) => (
            <div
              key={dealer.id}
              className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-2xl transition"
            >
              {/* Reg No */}
              <div className="flex items-center justify-between mb-4">
                <span className="font-bold text-orange-600">{dealer.regNo}</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    dealer.status === "Verified"
                      ? "bg-green-100 text-green-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {dealer.status}
                </span>
              </div>

              {/* Name */}
              <h3 className="text-lg font-bold text-gray-800">
                {dealer.fullName}
              </h3>

              {/* Company */}
              <p className="flex items-center text-sm text-gray-500 mt-2">
                <FaBuilding className="mr-2 text-orange-500" />{" "}
                {dealer.companyName}
              </p>

              {/* Email */}
              <p className="flex items-center text-sm text-gray-500 mt-1 break-all">
                <FaEnvelope className="mr-2 text-orange-500" /> {dealer.email}
              </p>

              {/* Phone */}
              <p className="flex items-center text-sm text-gray-500 mt-1">
                <FaPhoneAlt className="mr-2 text-orange-500" /> {dealer.mobile}
              </p>

              {/* Location */}
              <p className="flex items-center text-sm text-gray-500 mt-1">
                <FaMapMarkerAlt className="mr-2 text-orange-500" />{" "}
                {dealer.city}, {dealer.state}
              </p>

              {/* Action */}
              <div className="mt-5">
                <button
                  onClick={handleViewClick}
                  className="w-full bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 transition font-medium"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}

          {dealerships.length === 0 && (
            <div className="col-span-full text-center text-gray-400 py-8">
              No dealerships registered yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
