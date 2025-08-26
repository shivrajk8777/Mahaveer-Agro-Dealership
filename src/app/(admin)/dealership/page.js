"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  FaBuilding,
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaSpinner,
} from "react-icons/fa";

export default function DealershipsPage() {
  const router = useRouter();
  const [dealerships, setDealerships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDealerships();
  }, []);

  const fetchDealerships = async () => {
    try {
      setLoading(true);
      const token =
        typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;

      if (!token) {
        setError("Authorization token not found");
        return;
      }

      const response = await fetch("/api/dealers", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success) {
        setDealerships(data.dealers);
      } else {
        setError(data.message || "Failed to fetch dealerships");
      }
    } catch (err) {
      console.error("Error fetching dealerships:", err);
      setError("Network error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleViewClick = (dealerId) => {
    router.push(`/dealership/dealership-details?id=${dealerId}`);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      case "suspended":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

  const formatStatus = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="text-center">
          <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dealerships...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchDealerships}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-white   max-w-7xl mx-auto bg-white shadow-xl rounded-2xl p-8 space-y-12">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h4 className="text-3xl font-extrabold text-orange-700">
            Dealership Requests
          </h4>
          <p className="text-gray-500 mt-2">
            Manage all dealership applications and their status.
          </p>
          <div className="mt-4">
            <span className="text-sm text-gray-600">
              Total: {dealerships.length} applications
            </span>
          </div>
        </div>

        {/* Table View */}
        <div className="bg-white shadow-md rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-orange-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Reg No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Applied On
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {dealerships.map((dealer) => (
                  <tr key={dealer.id} className="hover:bg-orange-50 transition">
                    <td className="px-6 py-4 text-sm font-medium text-orange-700">
                      {dealer.regNo}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-800 font-semibold">
                      {dealer.fullName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {dealer.company}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex flex-col">
                        <span className="flex items-center">
                          <FaEnvelope className="mr-1 text-orange-500" />
                          {dealer.email}
                        </span>
                        <span className="flex items-center mt-1">
                          <FaPhoneAlt className="mr-1 text-orange-500" />
                          {dealer.mobile}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <span className="flex items-center">
                        <FaMapMarkerAlt className="mr-1 text-orange-500" />
                        {dealer.city}, {dealer.state}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                          dealer.status
                        )}`}
                      >
                        {formatStatus(dealer.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(dealer.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleViewClick(dealer.id)}
                        className="text-sm bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition font-medium"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {dealerships.length === 0 && (
              <div className="text-center text-gray-400 py-8">
                <p className="text-lg">No dealership applications found.</p>
                <p className="text-sm mt-2">New applications will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
