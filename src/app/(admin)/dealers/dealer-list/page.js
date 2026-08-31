'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const ToggleSwitch = ({ checked, onChange, disabled }) => (
  <label className={`relative inline-flex items-center ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
    <input 
      type="checkbox" 
      checked={checked} 
      onChange={onChange} 
      disabled={disabled} 
      className="sr-only" 
    />
    <div
      className={`w-10 h-5 rounded-full transition-colors ${
        checked ? "bg-green-500" : "bg-gray-300"
      }`}
    />
    <span
      className={`dot absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-transform ${
        checked ? "translate-x-5" : "translate-x-0"
      }`}
    />
  </label>
);

export default function DealerListPage() {
  const router = useRouter();
  const [dealerInfos, setDealerInfos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [dealerToDelete, setDealerToDelete] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDealers, setTotalDealers] = useState(0);
  const itemsPerPage = 10;
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        const res = await fetch('/api/auth', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setCurrentUser(data.user);
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
      }
    };
    fetchUserProfile();
  }, []);

  useEffect(() => {
    fetchDealerInfos();
  }, [searchTerm, stateFilter, cityFilter, statusFilter, currentPage]);

  const fetchDealerInfos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', itemsPerPage.toString());
      if (searchTerm) params.append('search', searchTerm);
      if (stateFilter) params.append('state', stateFilter);
      if (cityFilter) params.append('city', cityFilter);
      if (statusFilter) params.append('status', statusFilter);

      const response = await fetch(`/api/dealer-info?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setDealerInfos(data.data);
        setTotalPages(data.pagination?.pages || 1);
        setTotalDealers(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching dealer information:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = (dealer) => {
    setSelectedDealer(dealer);
    setShowViewModal(true);
  };

  const handleDelete = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/dealer-info/${dealerToDelete._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        if (dealerInfos.length === 1 && currentPage > 1) {
          setCurrentPage(currentPage - 1);
        } else {
          fetchDealerInfos();
        }
        setShowDeleteModal(false);
        setDealerToDelete(null);
      }
    } catch (error) {
      console.error('Error deleting dealer information:', error);
    }
  };

  const confirmDelete = (dealer) => {
    setDealerToDelete(dealer);
    setShowDeleteModal(true);
  };

  const handleToggleStatus = async (dealer) => {
    try {
      const newStatus = dealer.status === 'Inactive' ? 'Active' : 'Inactive';
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch(`/api/dealer-info/${dealer._id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();
      if (data.success) {
        // Re-fetch to immediately re-order list with Active dealers on top
        fetchDealerInfos();
      } else {
        alert(data.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error toggling dealer status:', error);
      alert('An error occurred while updating status');
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-orange-600">Dealer Information List</h1>
        <Link
          href="/dealers/add-dealer"
          className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition"
        >
          + Add Dealer Info
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Search by shop name, owner, or mobile..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <input
            type="text"
            placeholder="Filter by state..."
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <input
            type="text"
            placeholder="Filter by city..."
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white font-medium text-gray-700"
          >
            <option value="">All Status (Active First)</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading dealer information...</p>
          </div>
        ) : dealerInfos.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No dealer information found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-orange-600 text-white">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Shop Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Owner/Manager</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Mobile</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Collected By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dealerInfos.map((dealer) => (
                  <tr key={dealer._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{dealer.dealerShopName}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{dealer.ownerManagerName}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{dealer.mobileNo}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{dealer.city}, {dealer.state}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{dealer.collectedBy?.name || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(dealer.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <ToggleSwitch
                          checked={dealer.status !== 'Inactive'}
                          onChange={() => {
                            if (currentUser?.role === 'admin') {
                              handleToggleStatus(dealer);
                            }
                          }}
                          disabled={currentUser?.role !== 'admin'}
                        />
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          dealer.status === 'Inactive'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {dealer.status || 'Active'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleView(dealer)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                        title="View"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <Link
                        href={`/dealers/edit-dealer/${dealer._id}`}
                        className="text-green-600 hover:text-green-900 mr-3"
                        title="Edit"
                      >
                        <svg className="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </Link>
                      <button
                        onClick={() => confirmDelete(dealer)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {!loading && totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            Previous
          </button>
          
          <div className="flex gap-1">
            {[...Array(totalPages)].map((_, i) => {
              const page = i + 1;
              if (
                page === 1 ||
                page === totalPages ||
                (page >= currentPage - 1 && page <= currentPage + 1)
              ) {
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-lg transition-colors font-medium text-sm ${
                      currentPage === page
                        ? 'bg-orange-600 text-white'
                        : 'border border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                );
              } else if (page === currentPage - 2 || page === currentPage + 2) {
                return (
                  <span key={page} className="px-2 self-center text-gray-500 font-medium">
                    ...
                  </span>
                );
              }
              return null;
            })}
          </div>

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            Next
          </button>
        </div>
      )}

      {!loading && totalDealers > 0 && (
        <div className="text-center mt-4 text-sm text-gray-600">
          Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalDealers)} of {totalDealers} dealers
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedDealer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-orange-600 text-white px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">Dealer Information Details</h2>
              <button
                onClick={() => setShowViewModal(false)}
                className="text-white hover:text-gray-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-orange-600 mb-3">Basic Information</h3>
                  <p><strong>Shop Name:</strong> {selectedDealer.dealerShopName}</p>
                  <p><strong>Owner/Manager:</strong> {selectedDealer.ownerManagerName}</p>
                  <p><strong>Mobile:</strong> {selectedDealer.mobileNo}</p>
                  <p><strong>Alternate Number:</strong> {selectedDealer.alternateNumber || 'N/A'}</p>
                  <p><strong>Email:</strong> {selectedDealer.email || 'N/A'}</p>
                  <p><strong>Address:</strong> {selectedDealer.address}</p>
                  <p><strong>City:</strong> {selectedDealer.city}</p>
                  <p><strong>State:</strong> {selectedDealer.state}</p>
                  <p><strong>Pin Code:</strong> {selectedDealer.pinCode}</p>
                </div>
                <div>
                  <h3 className="font-bold text-orange-600 mb-3">Business Profile</h3>
                  <p><strong>Franchise Type:</strong> {selectedDealer.franchiseType || 'N/A'}</p>
                  <p><strong>Type of Business:</strong> {selectedDealer.typeOfBusiness || 'N/A'}</p>
                  <p><strong>Dealership:</strong> {selectedDealer.dealership || 'N/A'}</p>
                  <p><strong>Business Range:</strong> {selectedDealer.businessRange || 'N/A'}</p>
                  <p><strong>No. of Employees:</strong> {selectedDealer.noOfEmployees || 'N/A'}</p>
                </div>
                <div>
                  <h3 className="font-bold text-orange-600 mb-3">Market Coverage</h3>
                  <p><strong>Market Coverage Area:</strong> {selectedDealer.marketCoverageArea || 'N/A'}</p>
                  <p><strong>Working Years:</strong> {selectedDealer.workingWithCompanyYears || 'N/A'}</p>
                  <p><strong>Customer Base:</strong> {selectedDealer.customerBaseApprox || 'N/A'}</p>
                </div>
                <div>
                  <h3 className="font-bold text-orange-600 mb-3">Infrastructure</h3>
                  <p><strong>Showroom:</strong> {selectedDealer.showroom || 'N/A'}</p>
                  <p><strong>Workshop/Service:</strong> {selectedDealer.workshopServiceFacility || 'N/A'}</p>
                  <p><strong>Spare Parts:</strong> {selectedDealer.sparePartsAvailability || 'N/A'}</p>
                  <p><strong>Godown/Warehouse:</strong> {selectedDealer.godownWarehouseSpace || 'N/A'}</p>
                </div>
              </div>
              {selectedDealer.remarks && (
                <div className="mt-6">
                  <h3 className="font-bold text-orange-600 mb-3">Remarks</h3>
                  <p>{selectedDealer.remarks}</p>
                </div>
              )}
              <div className="mt-6 pt-6 border-t">
                <p className="text-sm text-gray-600">
                  <strong>Collected By:</strong> {selectedDealer.collectedBy?.name || 'N/A'}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Date:</strong> {new Date(selectedDealer.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold mb-4">Confirm Delete</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete the dealer information for <strong>{dealerToDelete?.dealerShopName}</strong>?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
