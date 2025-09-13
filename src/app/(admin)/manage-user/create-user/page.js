"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

const ToggleSwitch = ({ checked, onChange }) => (
  <label className="relative inline-flex items-center cursor-pointer">
    <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
    <div
      className={`w-11 h-6 rounded-full transition-colors ${
        checked ? "bg-green-500" : "bg-gray-300"
      }`}
    />
    <span
      className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${
        checked ? "translate-x-5" : "translate-x-0"
      }`}
    />
  </label>
);

const IconFolder = () => (
  <svg
    className="w-5 h-5 mr-2 text-yellow-500"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H9l-2-2H5a2 2 0 00-2 2z" />
  </svg>
);

const IconPage = () => (
  <svg
    className="w-4 h-4 mr-2 text-blue-500"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h7l5 5v11a2 2 0 01-2 2z" />
  </svg>
);

export default function CreateUserPage() {
  const [step, setStep] = useState(1);

  // User info states (step 1) ...
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Permissions (step 2)
  const [permissions, setPermissions] = useState({
    dashboard: false,
    dealership: false,
    dealershipDetails: false,
    order: false,
    dealershipOrderRequest: false,
    viewOrderRequests: false,
    acceptOrderRequests: false,
    manufacturingOrders: false,
    dispatchedOrders: false,
    stock: false,
    managePartsStock: false,
    customer: false,
    customerRegistration: false,
    allCustomer: false,
    product: false,
    addProduct: false,
    allProduct: false,
    addProductSerialNumber: false,
    allProductSerialNumber: false,
    addSpare: false,
    allSpare: false,
    addSparePartsSerialNumber: false,
    allSparePartsSerialNumber: false,
    createProduct: false,
    allCreatedProduct: false,
  });

  const [expandedMenus, setExpandedMenus] = useState({
    dealership: true,
    order: false,
    stock: false,
    customer: false,
    product: false,
  });

  // Toggles a main menu & all submenus
  const togglePermission = (key) => {
    setPermissions((prev) => {
      const newValue = !prev[key];
      const updated = { ...prev, [key]: newValue };

      if (key === "dealership") {
        updated.dealershipDetails = newValue;
      } else if (key === "order") {
        [
          "dealershipOrderRequest",
          "viewOrderRequests",
          "acceptOrderRequests",
          "manufacturingOrders",
          "dispatchedOrders",
        ].forEach((sub) => (updated[sub] = newValue));
      } else if (key === "stock") {
        updated.managePartsStock = newValue;
      } else if (key === "customer") {
        updated.customerRegistration = newValue;
        updated.allCustomer = newValue;
      } else if (key === "product") {
        [
          "addProduct",
          "allProduct",
          "addProductSerialNumber",
          "allProductSerialNumber",
          "addSpare",
          "allSpare",
          "addSparePartsSerialNumber",
          "allSparePartsSerialNumber",
          "createProduct",
          "allCreatedProduct",
        ].forEach((sub) => (updated[sub] = newValue));
      }

      return updated;
    });
  };

  // Toggles a submenu and updates main if any submenu is checked
  const toggleSubPermission = (mainKey, subKey) => {
    setPermissions((prev) => {
      const newSubValue = !prev[subKey];
      const updated = { ...prev, [subKey]: newSubValue };

      const subKeysMap = {
        dealership: ["dealershipDetails"],
        order: [
          "dealershipOrderRequest",
          "viewOrderRequests",
          "acceptOrderRequests",
          "manufacturingOrders",
          "dispatchedOrders",
        ],
        stock: ["managePartsStock"],
        customer: ["customerRegistration", "allCustomer"],
        product: [
          "addProduct",
          "allProduct",
          "addProductSerialNumber",
          "allProductSerialNumber",
          "addSpare",
          "allSpare",
          "addSparePartsSerialNumber",
          "allSparePartsSerialNumber",
          "createProduct",
          "allCreatedProduct",
        ],
      };

      // If any submenu is checked, activate the main menu
      const anySubChecked = subKeysMap[mainKey].some(
        (k) => k === subKey ? newSubValue : prev[k]
      );
      
      if (anySubChecked) {
        updated[mainKey] = true;
      } else {
        // If no submenu is checked, deactivate the main menu
        updated[mainKey] = false;
      }

      return updated;
    });
  };

  const toggleMenuExpand = (key) =>
    setExpandedMenus((prev) => ({ ...prev, [key]: !prev[key] }));

  // Validation & navigation
  const handleNext = () => {
    if (!fullName || !email || !phone || !role || !password || !confirmPassword) {
      Swal.fire("Error", "Please fill all required fields!", "error");
      return;
    }
    if (password !== confirmPassword) {
      Swal.fire("Error", "Passwords do not match!", "error");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Swal.fire("Error", "Please enter a valid email address!", "error");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      if (!token) {
        Swal.fire("Error", "You must be logged in to create users", "error");
        return;
      }

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: fullName,
          email,
          phone,
          role,
          password,
          confirmPassword,
          permissions,
        }),
      });

      const data = await response.json();

      if (data.success) {
        Swal.fire("Success", "User created successfully!", "success");
        // reset
        setFullName("");
        setEmail("");
        setPhone("");
        setRole("");
        setPassword("");
        setConfirmPassword("");
        setPermissions({
          dashboard: false,
          dealership: false,
          dealershipDetails: false,
          order: false,
          dealershipOrderRequest: false,
          viewOrderRequests: false,
          acceptOrderRequests: false,
          manufacturingOrders: false,
          dispatchedOrders: false,
          stock: false,
          managePartsStock: false,
          customer: false,
          customerRegistration: false,
          allCustomer: false,
          product: false,
          addProduct: false,
          allProduct: false,
          addProductSerialNumber: false,
          allProductSerialNumber: false,
          addSpare: false,
          allSpare: false,
          addSparePartsSerialNumber: false,
          allSparePartsSerialNumber: false,
          createProduct: false,
          allCreatedProduct: false,
        });
        setStep(1);
      } else {
        Swal.fire("Error", data.message || "Failed to create user", "error");
      }
    } catch (error) {
      console.error('Error creating user:', error);
      Swal.fire("Error", "Network error. Please try again.", "error");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <h1 className="text-2xl font-bold text-orange-700 mb-6">
        {step === 1 ? "Create New User" : "Menu Permissions"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {step === 1 && (
          <>
            {/* User Details Inputs */}
            {/* Your existing step 1 form goes here */}
            {/* ... */}
            <div>
              <label className="block text-sm text-gray-600 mb-1">Full Name *</label>
              <input
                type="text"
                className="w-full border rounded px-3 py-2"
                placeholder="Enter full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Email *</label>
              <input
                type="email"
                className="w-full border rounded px-3 py-2"
                placeholder="Enter email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Phone *</label>
              <input
                type="tel"
                className="w-full border rounded px-3 py-2"
                placeholder="Enter phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Role *</label>
              <select
                className="w-full border rounded px-3 py-2"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
              >
                <option value="">Select role</option>
                <option value="subadmin">Sub Admin</option>
                <option value="manager">Manager</option>
                <option value="manufacturing_plant">Manufacturing Plant</option>
                <option value="crm">CRM</option>
                <option value="service_engineer">Service Engineer</option>
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Password *</label>
                <input
                  type="password"
                  className="w-full border rounded px-3 py-2"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Confirm Password *</label>
                <input
                  type="password"
                  className="w-full border rounded px-3 py-2"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Next
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            {/* Dashboard */}
            <div className="flex items-center justify-between border rounded-md p-3 shadow-sm hover:shadow-md transition cursor-pointer select-none mb-3">
              <div className="flex items-center">
                <IconFolder />
                <span className="font-semibold text-lg">Dashboard</span>
              </div>
              <ToggleSwitch
                checked={permissions.dashboard}
                onChange={() => togglePermission("dashboard")}
              />
            </div>

            {/* Main Menus */}
            {[
              {
                key: "dealership",
                label: "Dealership",
                subs: [
                  { key: "dealershipDetails", label: "Dealership Details" },
                ],
                showFor: ["subadmin", "manager", "manufacturing_plant", "crm", "service_engineer"]
              },
              {
                key: "order",
                label: "Order",
                subs: [
                  { key: "dealershipOrderRequest", label: "Dealership Order Request", showFor: ["dealer", "distributor"] },
                  { key: "viewOrderRequests", label: "View Order Requests", showFor: ["dealer", "distributor"] },
                  { key: "acceptOrderRequests", label: "Accept Order Requests", showFor: ["subadmin", "manager", "manufacturing_plant", "crm", "service_engineer"] },
                  { key: "manufacturingOrders", label: "Manufacturing Orders", showFor: ["subadmin", "manager", "manufacturing_plant"] },
                  { key: "dispatchedOrders", label: "Dispatched Orders", showFor: ["subadmin", "manager", "manufacturing_plant", "crm"] },
                ],
                showFor: ["subadmin", "manager", "manufacturing_plant", "crm", "service_engineer", "dealer", "distributor"]
              },
              {
                key: "stock",
                label: "Stock",
                subs: [{ key: "managePartsStock", label: "Manage Parts Stock" }],
                showFor: ["subadmin", "manager", "manufacturing_plant", "crm", "service_engineer"]
              },
              {
                key: "customer",
                label: "Customer",
                subs: [
                  { key: "customerRegistration", label: "Customer Registration" },
                  { key: "allCustomer", label: "All Customer" },
                ],
                showFor: ["dealer", "distributor"] // Only visible to dealer/distributor
              },
              {
                key: "product",
                label: "Product",
                subs: [
                  { key: "addProduct", label: "Add Product" },
                  { key: "allProduct", label: "All Product" },
                  { key: "addProductSerialNumber", label: "Add Product Serial Number" },
                  { key: "allProductSerialNumber", label: "All Product Serial Number" },
                  { key: "addSpare", label: "Add Spare" },
                  { key: "allSpare", label: "All Spare" },
                  { key: "addSparePartsSerialNumber", label: "Add Spare Parts Serial Number" },
                  { key: "allSparePartsSerialNumber", label: "All Spare Parts Serial Number" },
                  { key: "createProduct", label: "Create Product" },
                  { key: "allCreatedProduct", label: "All Created Product" },
                ],
                showFor: ["subadmin", "manager", "manufacturing_plant", "crm", "service_engineer"]
              },
            ].filter(({ showFor }) => !showFor || showFor.includes(role)).map(({ key, label, subs }) => (
              <div key={key} className="border rounded-md shadow-sm mb-4">
                <div
                  className="flex items-center justify-between p-3 cursor-pointer select-none hover:bg-orange-50"
                  onClick={() => toggleMenuExpand(key)}
                >
                  <div className="flex items-center">
                    <IconFolder />
                    <span className="font-semibold text-lg">{label}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <ToggleSwitch
                      checked={permissions[key]}
                      onChange={(e) => {
                        e.stopPropagation();
                        togglePermission(key);
                      }}
                    />
                    <svg
                      className={`w-5 h-5 text-gray-600 transition-transform ${
                        expandedMenus[key] ? "rotate-90" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      viewBox="0 0 24 24"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </div>
                </div>
                {expandedMenus[key] && (
                  <div
                    className={`pl-12 pb-3 space-y-2 bg-orange-50 rounded-b-md ${
                      key === "product" ? "max-h-80 overflow-y-auto" : ""
                    }`}
                  >
                    {subs.filter(({ showFor }) => !showFor || showFor.includes(role)).map(({ key: subKey, label: subLabel }) => (
                      <div
                        key={subKey}
                        className="flex items-center justify-between cursor-pointer"
                      >
                        <div className="flex items-center">
                          <IconPage />
                          <span>{subLabel}</span>
                        </div>
                        <ToggleSwitch
                          checked={permissions[subKey]}
                          onChange={() => toggleSubPermission(key, subKey)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <div className="flex justify-between mt-6">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-6 py-2 bg-gray-400 text-white rounded hover:bg-gray-500"
              >
                Back
              </button>

              <button
                type="submit"
                className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Submit
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
