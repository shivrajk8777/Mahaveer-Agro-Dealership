"use client";
import React, { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaSpinner } from "react-icons/fa";

const ToggleSwitch = ({ checked, onChange, disabled }) => (
  <label className={`relative inline-flex items-center ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
    <input 
      type="checkbox" 
      checked={checked} 
      onChange={onChange} 
      disabled={disabled}
      className="sr-only" 
    />
    <div
      className={`w-11 h-6 rounded-full transition-colors ${
        checked ? "bg-green-500" : "bg-gray-300"
      } ${disabled ? 'opacity-50' : ''}`}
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

export default function EditUserPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const userId = searchParams.get('id');

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const [permissions, setPermissions] = useState({
    dashboard: true,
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
    manageUser: false,
    createUser: false,
    userList: false,
    search: false,
  });

  const [expandedMenus, setExpandedMenus] = useState({
    dealership: true,
    order: false,
    stock: false,
    customer: false,
    product: false,
    manageUser: false,
  });

  useEffect(() => {
    if (userId) {
      fetchUserDetails();
    } else {
      setError('No user ID provided');
      setLoading(false);
    }
  }, [userId]);

  const fetchUserDetails = async () => {
    try {
      setLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        setError('Authorization token not found');
        return;
      }

      const response = await fetch(`/api/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setUser(data.user);
        setPermissions({ ...permissions, ...data.user.permissions });
      } else {
        setError(data.message || 'Failed to fetch user details');
      }
    } catch (err) {
      console.error('Error fetching user details:', err);
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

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
      } else if (key === "manageUser") {
        updated.createUser = newValue;
        updated.userList = newValue;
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
        manageUser: ["createUser", "userList"],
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        Swal.fire("Error", "You must be logged in to update user permissions", "error");
        return;
      }

      const response = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          permissions,
        }),
      });

      const data = await response.json();

      if (data.success) {
        await Swal.fire({
          title: "Success!",
          text: "User permissions updated successfully!",
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        router.push('/manage-user/user-list');
      } else {
        Swal.fire("Error", data.message || "Failed to update user permissions", "error");
      }
    } catch (error) {
      console.error('Error updating user permissions:', error);
      Swal.fire("Error", "Network error. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => router.back()}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">User not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 bg-white rounded-2xl shadow-md mt-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-orange-700">Edit User Permissions</h1>
          <p className="text-gray-600 mt-1">
            User: {user.name} ({user.email}) - {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
          </p>
        </div>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
        >
          Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dashboard */}
        <div className="flex items-center justify-between border rounded-md p-3 shadow-sm hover:shadow-md transition cursor-pointer select-none mb-3">
          <div className="flex items-center">
            <IconFolder />
            <span className="font-semibold text-lg">Dashboard</span>
          </div>
          <ToggleSwitch
            checked={permissions.dashboard}
            onChange={() => setPermissions(prev => ({ ...prev, dashboard: !prev.dashboard }))}
            disabled={true} // Dashboard should always be accessible
          />
        </div>

        {/* Search */}
        <div className="flex items-center justify-between border rounded-md p-3 shadow-sm hover:shadow-md transition cursor-pointer select-none mb-3">
          <div className="flex items-center">
            <IconFolder />
            <span className="font-semibold text-lg">Search Details</span>
          </div>
          <ToggleSwitch
            checked={permissions.search}
            onChange={() => setPermissions(prev => ({ ...prev, search: !prev.search }))}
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
          {
            key: "manageUser",
            label: "Manage User",
            subs: [
              { key: "createUser", label: "Create User" },
              { key: "userList", label: "User List" },
            ],
            showFor: ["subadmin", "manager"]
          },
        ].filter(({ showFor }) => !showFor || showFor.includes(user?.role || '')).map(({ key, label, subs }) => (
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
                {subs.filter(({ showFor }) => !showFor || showFor.includes(user?.role || '')).map(({ key: subKey, label: subLabel }) => (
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

        <div className="flex justify-end mt-6">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
          >
            {saving && <FaSpinner className="animate-spin" />}
            {saving ? 'Saving...' : 'Save Permissions'}
          </button>
        </div>
      </form>
    </div>
  );
}
