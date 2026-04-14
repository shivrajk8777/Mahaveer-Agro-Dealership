"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import {
  FaBuilding,
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaSpinner,
  FaPlus,
  FaToggleOn,
  FaToggleOff,
} from "react-icons/fa";

export default function DealershipsPage() {
  const router = useRouter();
  const [dealerships, setDealerships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [productOptions, setProductOptions] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [previews, setPreviews] = useState({ aadhar: null, pan: null, gst: null });
  const [actionLoading, setActionLoading] = useState(null);
  const [formData, setFormData] = useState({
    name: "", phone: "", email: "", city: "", state: "",
    pincode: "", address: "", company: "", gst: "", pan: "", aadhar: "",
    role: "", country: "", productRange: [],
    gstCertificate: null, panCardFile: null, aadharCardFile: null,
  });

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
  
  const toggleDealerStatus = async (dealerId, userId, currentStatus) => {
    if (!userId) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'User ID not found for this dealer',
        confirmButtonColor: '#ea580c',
      });
      return;
    }

    const action = currentStatus ? 'deactivate' : 'activate';
    const confirmResult = await Swal.fire({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} Dealer Account?`,
      text: `Are you sure you want to ${action} this dealer's account?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: currentStatus ? '#ef4444' : '#10b981',
      cancelButtonColor: '#6b7280',
      confirmButtonText: `Yes, ${action}!`,
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setActionLoading(dealerId);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      const response = await fetch(`/api/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: !currentStatus }),
      });

      const data = await response.json();

      if (data.success) {
        Swal.fire({
          title: 'Success!',
          text: `Dealer account ${action}d successfully`,
          icon: 'success',
          confirmButtonColor: '#10b981',
        });
        
        // Update local state
        setDealerships(prev => prev.map(dealer => 
          dealer.id === dealerId ? { ...dealer, isActive: !currentStatus } : dealer
        ));
      } else {
        throw new Error(data.message || `Failed to ${action} dealer account`);
      }
    } catch (err) {
      console.error(`Error ${action}ing dealer:`, err);
      Swal.fire({
        title: 'Error!',
        text: err.message || `Failed to ${action} dealer account`,
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
    } finally {
      setActionLoading(null);
    }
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

  const fetchProducts = async () => {
    try {
      setIsLoadingProducts(true);
      const response = await fetch('/api/products');
      const result = await response.json();
      
      if (result.success) {
        setProductOptions(result.products || []);
      } else {
        setProductOptions([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProductOptions([]);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleOpenRegistrationModal = () => {
    setShowRegistrationModal(true);
    fetchProducts();
  };

  const handleCloseRegistrationModal = () => {
    setShowRegistrationModal(false);
    setFormData({
      name: "", phone: "", email: "", city: "", state: "",
      pincode: "", address: "", company: "", gst: "", pan: "", aadhar: "",
      role: "", country: "", productRange: [],
      gstCertificate: null, panCardFile: null, aadharCardFile: null,
    });
    setPreviews({ aadhar: null, pan: null, gst: null });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileUpload = (e) => {
    const { name, files } = e.target;
    const file = files && files[0];
    if (!file) return;
    if (!/(png|jpg|jpeg)$/i.test(file.type)) {
      Swal.fire({ icon: "error", title: "Invalid File", text: "Please select an image (JPG/PNG).", confirmButtonColor: "#ea580c" });
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: file }));
    const url = URL.createObjectURL(file);
    setPreviews((p) => {
      const copy = { ...p };
      if (name === 'aadharCardFile' && copy.aadhar && copy.aadhar !== url) URL.revokeObjectURL(copy.aadhar);
      if (name === 'panCardFile' && copy.pan && copy.pan !== url) URL.revokeObjectURL(copy.pan);
      if (name === 'gstCertificate' && copy.gst && copy.gst !== url) URL.revokeObjectURL(copy.gst);
      if (name === 'aadharCardFile') copy.aadhar = url;
      if (name === 'panCardFile') copy.pan = url;
      if (name === 'gstCertificate') copy.gst = url;
      return copy;
    });
  };

  const removePreview = (key) => {
    setPreviews((p) => {
      const url = p[key];
      if (url) URL.revokeObjectURL(url);
      return { ...p, [key]: null };
    });
    setFormData((prev) => {
      const copy = { ...prev };
      if (key === 'aadhar') copy.aadharCardFile = null;
      if (key === 'pan') copy.panCardFile = null;
      if (key === 'gst') copy.gstCertificate = null;
      return copy;
    });
  };

  const validateEmail = (email) => /@/.test(email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePhone = (phone) => /^[6-9]\d{9}$/.test(phone);
  const validatePincode = (pin) => /^[0-9]{6}$/.test(pin);
  const validateGST = (gst) => /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gst);
  const validatePAN = (pan) => /^[A-Z]{5}\d{4}[A-Z]$/.test(pan);
  const validateAadhaar = (a) => /^\d{12}$/.test(a);

  const handleRegistrationSubmit = async (e) => {
    e.preventDefault();

    const {
      name, phone, email, state, pincode, address,
      company, gst, pan, aadhar, role, country, productRange,
      gstCertificate, panCardFile, aadharCardFile
    } = formData;

    // Validation
    if (!name || !phone || !email || !state || !pincode || !address ||
        !company || !gst || !pan || !aadhar || !role || !country || !productRange.length ||
        !gstCertificate || !panCardFile || !aadharCardFile) {
      Swal.fire({
        icon: "error",
        title: "Missing Fields",
        text: "Please fill all required fields.",
        confirmButtonColor: "#ea580c",
      });
      return;
    }

    if (!validateEmail(email)) {
      Swal.fire({ icon: "error", title: "Invalid Email", text: "Please enter a valid email address.", confirmButtonColor: "#ea580c" });
      return;
    }
    if (!validatePhone(phone)) {
      Swal.fire({ icon: "error", title: "Invalid Phone", text: "Enter a valid 10-digit Indian mobile starting 6-9.", confirmButtonColor: "#ea580c" });
      return;
    }
    if (!validatePincode(pincode)) {
      Swal.fire({ icon: "error", title: "Invalid Pincode", text: "Pincode must be 6 digits.", confirmButtonColor: "#ea580c" });
      return;
    }
    if (!validateGST(gst)) {
      Swal.fire({ icon: "error", title: "Invalid GSTIN", text: "GSTIN must be 15 characters in valid format.", confirmButtonColor: "#ea580c" });
      return;
    }
    if (!validatePAN(pan)) {
      Swal.fire({ icon: "error", title: "Invalid PAN", text: "PAN must be AAAAA9999A format.", confirmButtonColor: "#ea580c" });
      return;
    }
    if (!validateAadhaar(aadhar)) {
      Swal.fire({ icon: "error", title: "Invalid Aadhaar", text: "Aadhaar must be 12 digits.", confirmButtonColor: "#ea580c" });
      return;
    }

    try {
      setRegistrationLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      const fd = new FormData();
      fd.append('name', name);
      fd.append('phone', phone);
      fd.append('email', email);
      fd.append('country', country);
      fd.append('state', state);
      fd.append('pincode', pincode);
      fd.append('address', address);
      fd.append('company', company);
      fd.append('gst', gst);
      fd.append('pan', pan);
      fd.append('aadhar', aadhar);
      fd.append('role', role);
      fd.append('adminCreated', 'true'); // Flag to indicate admin creation
      productRange.forEach((productId) => {
        fd.append('productRange', productId);
      });
      if (aadharCardFile) fd.append('aadharCardFile', aadharCardFile);
      if (panCardFile) fd.append('panCardFile', panCardFile);
      if (gstCertificate) fd.append('gstCertificate', gstCertificate);

      const res = await fetch('/api/dealers/register', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: fd,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Registration failed');
      }

      Swal.fire({
        icon: "success",
        title: "Dealer Registered Successfully!",
        html: `
          <div style="text-align: left;">
            <p><strong>${formData.name}</strong> has been successfully registered as a <strong>${formData.role}</strong>.</p>
            <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin-top: 15px;">
              <p style="margin: 0; color: #1e40af;">
                <strong>📧 Email Sent:</strong> Login credentials have been sent to <strong>${formData.email}</strong>
              </p>
            </div>
            <p style="margin-top: 15px; font-size: 14px; color: #6b7280;">
              The dealer can now login with the credentials sent to their email.
            </p>
          </div>
        `,
        confirmButtonColor: "#ea580c",
      });

      handleCloseRegistrationModal();
      fetchDealerships(); // Refresh the list
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Registration Failed",
        text: error?.message || "Something went wrong. Please try again.",
        confirmButtonColor: "#ea580c",
      });
    } finally {
      setRegistrationLoading(false);
    }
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
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="text-3xl font-extrabold text-orange-700">
                Dealership Requests
              </h4>
              <p className="text-gray-500 mt-2">
                Manage all dealership applications and their status.
              </p>
            </div>
            <button
              onClick={handleOpenRegistrationModal}
              className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg transition font-semibold shadow-md"
            >
              <FaPlus />
              Register New Dealer
            </button>
          </div>
          <div className="text-center">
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
                    Account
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
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleDealerStatus(dealer.id, dealer.userId, dealer.isActive)}
                        disabled={actionLoading === dealer.id}
                        className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                          dealer.isActive 
                            ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        } disabled:opacity-50`}
                      >
                        {actionLoading === dealer.id ? (
                          <FaSpinner className="animate-spin" />
                        ) : dealer.isActive ? (
                          <>
                            <FaToggleOn className="text-lg" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <FaToggleOff className="text-lg" />
                            <span>Inactive</span>
                          </>
                        )}
                      </button>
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

      {/* Registration Modal */}
      {showRegistrationModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-orange-500 to-red-500 p-6 text-white flex justify-between items-center rounded-t-2xl">
              <div>
                <h3 className="text-2xl font-bold">Register New Dealer/Distributor</h3>
                <p className="text-sm text-orange-100 mt-1">Fill in the details to register a new dealer or distributor</p>
              </div>
              <button
                onClick={handleCloseRegistrationModal}
                className="text-white text-2xl hover:scale-110 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleRegistrationSubmit} className="p-6 space-y-6">
              {/* Personal Details Section */}
              <div className="bg-orange-50 p-6 rounded-xl border border-orange-200">
                <h4 className="text-lg font-semibold text-orange-700 mb-4">Personal Details</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Country *</label>
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">State / City *</label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address *</label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      rows="2"
                      required
                    ></textarea>
                  </div>
                </div>
              </div>

              {/* Business Details Section */}
              <div className="bg-blue-50 p-6 rounded-xl border border-blue-200">
                <h4 className="text-lg font-semibold text-blue-700 mb-4">Business Information</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Company / Shop Name *</label>
                    <input
                      type="text"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">GST Number *</label>
                    <input
                      type="text"
                      name="gst"
                      value={formData.gst}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">PAN Card Number *</label>
                    <input
                      type="text"
                      name="pan"
                      value={formData.pan}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Aadhar Card Number *</label>
                    <input
                      type="text"
                      name="aadhar"
                      value={formData.aadhar}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Apply As *</label>
                    <select
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                      required
                    >
                      <option value="">Select Role</option>
                      <option value="Dealer">Dealer</option>
                      <option value="Distributor">Distributor</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Product Range Section */}
              <div className="bg-green-50 p-6 rounded-xl border border-green-200">
                <h4 className="text-lg font-semibold text-green-700 mb-4">Product Range *</h4>
                {isLoadingProducts ? (
                  <div className="flex items-center justify-center py-4">
                    <FaSpinner className="animate-spin text-orange-600 mr-2" />
                    <span className="text-gray-600">Loading products...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
                    {productOptions && productOptions.length > 0 ? (
                      productOptions.map((product, idx) => {
                        const productId = product?._id || `product-${idx}`;
                        const productName = product?.name || `Product ${idx + 1}`;
                        const productImage = product?.image;
                        
                        return (
                          <label key={productId} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-white cursor-pointer transition">
                            <input
                              type="checkbox"
                              value={productId}
                              checked={formData.productRange.includes(productId)}
                              onChange={() => {
                                const isSelected = formData.productRange.includes(productId);
                                const updatedRange = isSelected
                                  ? formData.productRange.filter((item) => item !== productId)
                                  : [...formData.productRange, productId];
                                setFormData({ ...formData, productRange: updatedRange });
                              }}
                              className="mt-1"
                            />
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                {productImage && (
                                  <img 
                                    src={productImage} 
                                    alt={productName}
                                    className="w-8 h-8 object-cover rounded border"
                                  />
                                )}
                                <span className="text-gray-700 text-sm font-medium">{productName}</span>
                              </div>
                            </div>
                          </label>
                        );
                      })
                    ) : (
                      <div className="col-span-full text-center py-4 text-gray-500">
                        No products available
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Documents Section */}
              <div className="bg-purple-50 p-6 rounded-xl border border-purple-200">
                <h4 className="text-lg font-semibold text-purple-700 mb-4">Upload Documents *</h4>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Aadhar Card (Image)</label>
                    <input
                      type="file"
                      name="aadharCardFile"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="w-full border border-gray-300 px-3 py-2 rounded-md text-sm"
                      required
                    />
                    {previews.aadhar && (
                      <div className="mt-2">
                        <img src={previews.aadhar} alt="Aadhar preview" className="h-20 w-20 object-cover rounded border" />
                        <button type="button" onClick={() => removePreview('aadhar')} className="text-red-600 text-xs hover:underline mt-1">Remove</button>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">PAN Card (Image)</label>
                    <input
                      type="file"
                      name="panCardFile"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="w-full border border-gray-300 px-3 py-2 rounded-md text-sm"
                      required
                    />
                    {previews.pan && (
                      <div className="mt-2">
                        <img src={previews.pan} alt="PAN preview" className="h-20 w-20 object-cover rounded border" />
                        <button type="button" onClick={() => removePreview('pan')} className="text-red-600 text-xs hover:underline mt-1">Remove</button>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">GST Certificate (Image)</label>
                    <input
                      type="file"
                      name="gstCertificate"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="w-full border border-gray-300 px-3 py-2 rounded-md text-sm"
                      required
                    />
                    {previews.gst && (
                      <div className="mt-2">
                        <img src={previews.gst} alt="GST preview" className="h-20 w-20 object-cover rounded border" />
                        <button type="button" onClick={() => removePreview('gst')} className="text-red-600 text-xs hover:underline mt-1">Remove</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={handleCloseRegistrationModal}
                  className="px-6 py-2 rounded-lg bg-gray-500 text-white hover:bg-gray-600 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registrationLoading}
                  className="px-6 py-2 rounded-lg bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-50 transition font-medium flex items-center gap-2"
                >
                  {registrationLoading ? (
                    <>
                      <FaSpinner className="animate-spin" />
                      Registering...
                    </>
                  ) : (
                    'Register Dealer'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
