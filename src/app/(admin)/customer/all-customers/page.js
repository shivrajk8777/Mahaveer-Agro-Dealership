"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function AllCustomersList() {
  const router = useRouter();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCustomers: 0,
    hasNextPage: false,
    hasPrevPage: false
  });

  // Check authentication on component mount
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
      } else {
        setAuthLoading(false);
      }
    };

    // Add a small delay to ensure localStorage is available
    const timer = setTimeout(checkAuth, 100);
    return () => clearTimeout(timer);
  }, [router]);

  // Fetch customers from API
  const fetchCustomers = async (searchTerm = "", page = 1) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }

      const params = new URLSearchParams({
        search: searchTerm,
        page: page.toString(),
        limit: '10'
      });

      const response = await fetch(`/api/customers?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch customers');
      }

      const data = await response.json();
      setCustomers(data.customers);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error fetching customers:', error);
      Swal.fire({
        title: "Error!",
        text: "Failed to load customers. Please try again.",
        icon: "error",
        confirmButtonText: "OK"
      });
    } finally {
      setLoading(false);
    }
  };

  // Load customers on component mount after authentication
  useEffect(() => {
    if (!authLoading) {
      fetchCustomers();
    }
  }, [authLoading]);

  // Handle search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchCustomers(search, 1);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [search]);

  const handlePageChange = (newPage) => {
    fetchCustomers(search, newPage);
  };

  const handleViewDetails = (customer) => {
    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    };

    Swal.fire({
      title: `<strong>${customer.fullName}</strong>`,
      html: `
        <div class="text-left text-sm space-y-1">
          <p><b>Mobile:</b> ${customer.mobile}</p>
          <p><b>Email:</b> ${customer.email || '-'}</p>
          <p><b>City:</b> ${customer.city || '-'}</p>
          <p><b>State:</b> ${customer.state || '-'}</p>
          <p><b>Pincode:</b> ${customer.pincode || '-'}</p>
          <p><b>Address:</b> ${customer.address}</p>
          <p><b>Registration Date:</b> ${formatDate(customer.registrationDate)}</p>
        </div>
      `,
      confirmButtonText: "Close",
      confirmButtonColor: "#ea580c",
      showClass: {
        popup: 'animate__animated animate__fadeInDown'
      },
      hideClass: {
        popup: 'animate__animated animate__fadeOutUp'
      }
    });
  };

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-10 px-4 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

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
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
              <span className="ml-2 text-gray-600">Loading customers...</span>
            </div>
          ) : (
            <>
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
                  {customers.length > 0 ? (
                    customers.map((cust, idx) => (
                      <tr key={cust._id || idx} className="hover:bg-orange-50 transition">
                        <td className="px-6 py-4 font-medium text-gray-800">{cust.fullName}</td>
                        <td className="px-6 py-4 text-gray-600">{cust.mobile}</td>
                        <td className="px-6 py-4 text-gray-600">{cust.email || "-"}</td>
                        <td className="px-6 py-4 text-gray-600">{cust.city || "-"}</td>
                        <td className="px-6 py-4 text-gray-500">
                          {new Date(cust.registrationDate).toLocaleDateString('en-IN')}
                        </td>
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

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Showing page {pagination.currentPage} of {pagination.totalPages} 
                      ({pagination.totalCustomers} total customers)
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                        disabled={!pagination.hasPrevPage}
                        className={`px-3 py-1 rounded-lg text-sm ${
                          pagination.hasPrevPage
                            ? 'bg-orange-600 text-white hover:bg-orange-700'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                        disabled={!pagination.hasNextPage}
                        className={`px-3 py-1 rounded-lg text-sm ${
                          pagination.hasNextPage
                            ? 'bg-orange-600 text-white hover:bg-orange-700'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
