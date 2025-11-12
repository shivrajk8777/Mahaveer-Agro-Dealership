"use client";
import React, { useState } from "react";
import Image from "next/image";
import { FaUserEdit, FaLock, FaBuilding } from "react-icons/fa";

export default function ProfilePage() {
  const [profile] = useState({
    name: "Shivraj Khinchi",
    email: "shivraj@example.com",
    phone: "+91 9876543210",
    dealershipId: "DLR-10245", // 🚀 Dealership ID
    address: "123, Mahaveer Nagar, Jaipur, Rajasthan, India",
    avatar: "/images/profile.jpg", // apna image dalna

    // Business Information
    companyName: "Mahaveer Agro Engineers",
    gstNumber: "08ABCDE1234F1Z5",
    panNumber: "ABCDE1234F",
    businessType: "Distributor",
    productRange: "Agricultural Machinery, Tools, Spare Parts",
  });

  return (
    <div className="min-h-screen p-6 flex items-center justify-center bg-gray-100">
      <div className="bg-white shadow-2xl rounded-2xl overflow-hidden w-full max-w-5xl">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-orange-600 to-orange-400 p-8 text-white relative">
          <div className="flex items-center gap-6">
            <div className="w-28 h-28 relative">
              <Image
                src={profile.avatar}
                alt={profile.name}
                fill
                className="rounded-full object-cover border-4 border-white shadow-lg"
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{profile.name}</h1>
              <p className="opacity-90">Dealership ID: {profile.dealershipId}</p>
              <p className="text-sm opacity-75">{profile.email}</p>
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="p-8 space-y-12">
          {/* Personal Information */}
          <div>
            <h2 className="text-xl font-semibold text-gray-700 mb-6">
              Personal Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Full Name</p>
                <p className="text-lg font-medium text-gray-800">{profile.name}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Email</p>
                <p className="text-lg font-medium text-gray-800">{profile.email}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Phone</p>
                <p className="text-lg font-medium text-gray-800">{profile.phone}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Dealership ID</p>
                <p className="text-lg font-medium text-gray-800">{profile.dealershipId}</p>
              </div>

              <div className="md:col-span-2 bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Address</p>
                <p className="text-lg font-medium text-gray-800">{profile.address}</p>
              </div>
            </div>
          </div>

          {/* Business Information */}
          <div>
            <h2 className="text-xl font-semibold text-gray-700 mb-6 flex items-center gap-2">
              <FaBuilding className="text-orange-600" /> Business Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Company / Shop Name</p>
                <p className="text-lg font-medium text-gray-800">{profile.companyName}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">GST Number</p>
                <p className="text-lg font-medium text-gray-800">{profile.gstNumber}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">PAN Number</p>
                <p className="text-lg font-medium text-gray-800">{profile.panNumber}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Business Type</p>
                <p className="text-lg font-medium text-gray-800">{profile.businessType}</p>
              </div>

              <div className="md:col-span-2 bg-gray-50 p-4 rounded-xl shadow-sm hover:shadow-md transition">
                <p className="text-gray-500 text-sm">Product Range</p>
                <p className="text-lg font-medium text-gray-800">{profile.productRange}</p>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-4">
            <button className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-5 py-2 rounded-lg font-semibold shadow-md">
              <FaUserEdit /> Edit Profile
            </button>
            <button className="flex items-center gap-2 bg-gray-200 hover:bg-gray-300 text-gray-800 px-5 py-2 rounded-lg font-semibold shadow-md">
              <FaLock /> Change Password
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
