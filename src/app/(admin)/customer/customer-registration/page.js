"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function CustomerRegistration() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    registrationDate: new Date().toISOString().split("T")[0],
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

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!form.fullName || !form.mobile || !form.address) {
      Swal.fire("Missing Fields", "Please fill all required fields.", "warning");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to register customer');
      }

      Swal.fire({
        title: "Success!",
        text: "Customer registered successfully!",
        icon: "success",
        confirmButtonText: "OK"
      });

      // Reset form
      setForm({
        fullName: "",
        mobile: "",
        email: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        registrationDate: new Date().toISOString().split("T")[0],
      });

    } catch (error) {
      console.error('Error registering customer:', error);
      Swal.fire({
        title: "Error!",
        text: error.message || "Failed to register customer. Please try again.",
        icon: "error",
        confirmButtonText: "OK"
      });
    } finally {
      setLoading(false);
    }
  };

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen py-10 w-full bg-white rounded-3xl p-8 sm:p-10 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-10  w-full bg-white rounded-3xl  p-8 sm:p-10 space-y-10">
      <div className="mx-auto px-4 ">
        <div className="w-full bg-white rounded-3xl space-y-10">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-orange-600">Customer Registration</h1>
            <p className="text-gray-500 mt-1">Please fill in the customer details</p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Input label="Full Name" name="fullName" value={form.fullName} onChange={handleChange} required />
            <Input label="Mobile Number" name="mobile" value={form.mobile} onChange={handleChange} required />
            <Input label="Email" name="email" value={form.email} onChange={handleChange} type="email" />
            <Input label="City" name="city" value={form.city} onChange={handleChange} />
            <Input label="State" name="state" value={form.state} onChange={handleChange} />
            <Input label="Pincode" name="pincode" value={form.pincode} onChange={handleChange} />

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-sm font-semibold text-orange-600 mb-1">Address *</label>
              <textarea
                name="address"
                rows="3"
                value={form.address}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring focus:border-orange-400"
                required
              ></textarea>
            </div>

            <Input
              label="Registration Date"
              name="registrationDate"
              value={form.registrationDate}
              onChange={handleChange}
              type="date"
            />

            <div className="sm:col-span-2 lg:col-span-3 text-right mt-4">
              <button
                type="submit"
                disabled={loading}
                className={`px-8 py-3 rounded-lg shadow transition-colors ${
                  loading 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-orange-600 hover:bg-orange-700'
                } text-white`}
              >
                {loading ? 'Registering...' : 'Register Customer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

const Input = ({ label, name, value, onChange, type = "text", required = false }) => (
  <div>
    <label className="block text-sm font-semibold text-orange-600 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring focus:border-orange-400"
      required={required}
    />
  </div>
);
