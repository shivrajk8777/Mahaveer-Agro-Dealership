"use client";  
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaBuilding, FaEnvelope, FaPhoneAlt, FaMapMarkerAlt, FaSpinner } from "react-icons/fa";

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
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        setError('Authorization token not found');
        return;
      }

      const response = await fetch('/api/dealers', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setDealerships(data.dealers);
      } else {
        setError(data.message || 'Failed to fetch dealerships');
      }
    } catch (err) {
      console.error('Error fetching dealerships:', err);
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleViewClick = (dealerId) => {
    router.push(`/dealership/dealership-details?id=${dealerId}`);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-700';
      case 'rejected':
        return 'bg-red-100 text-red-700';
      case 'suspended':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-yellow-100 text-yellow-700';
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
    <div className="min-h-screen p-6 bg-orange-50">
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
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(dealer.status)}`}
                >
                  {formatStatus(dealer.status)}
                </span>
              </div>

              {/* Name */}
              <h3 className="text-lg font-bold text-gray-800">
                {dealer.fullName}
              </h3>

              {/* Role Applied */}
              <p className="text-sm text-blue-600 font-medium mb-2">
                Applied as: {dealer.roleApplied.charAt(0).toUpperCase() + dealer.roleApplied.slice(1)}
              </p>

              {/* Company */}
              <p className="flex items-center text-sm text-gray-500 mt-2">
                <FaBuilding className="mr-2 text-orange-500" />{" "}
                {dealer.company}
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

              {/* Application Date */}
              <p className="text-xs text-gray-400 mt-2">
                Applied: {new Date(dealer.createdAt).toLocaleDateString()}
              </p>

              {/* Action */}
              <div className="mt-5">
                <button
                  onClick={() => handleViewClick(dealer.id)}
                  className="w-full bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 transition font-medium"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}

          {dealerships.length === 0 && (
            <div className="col-span-full text-center text-gray-400 py-8">
              <p className="text-lg">No dealership applications found.</p>
              <p className="text-sm mt-2">New applications will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
