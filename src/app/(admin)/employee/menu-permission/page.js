"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaCheck, FaChevronDown, FaChevronRight } from "react-icons/fa";

export default function MenuPermissionPage() {
  const router = useRouter();

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState("");
  const [selectedMenus, setSelectedMenus] = useState([]);
  const [expandedMenus, setExpandedMenus] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Define all available menus (matching header.js structure)
  const availableMenus = [
    { label: "Dashboard", value: "Dashboard", children: [] },
    { label: "Dealership", value: "Dealership", children: [] },
    {
      label: "Order",
      value: "Order",
      children: [
        { label: "Dealership Order Request", value: "Order.DealershipOrderRequest" },
        { label: "View Order Requests", value: "Order.ViewOrderRequests" },
        { label: "AcceptOrderRequests", value: "Order.AcceptOrderRequests" },
        { label: "Manufacturing Orders", value: "Order.ManufacturingOrders" },
        { label: "Dispatched Orders", value: "Order.DispatchedOrders" },
      ]
    },
    {
      label: "Stock",
      value: "Stock",
      children: [
        { label: "Manage Parts Stock", value: "Stock.ManagePartsStock" },
      ]
    },
    {
      label: "Accounts",
      value: "Accounts",
      children: [
        { label: "All Transactions", value: "Accounts.AllTransactions" },
        { label: "Add Transaction", value: "Accounts.AddTransaction" },
        { label: "Reports", value: "Accounts.Reports" },
      ]
    },
    {
      label: "Customer",
      value: "Customer",
      children: [
        { label: "Customer Registration", value: "Customer.CustomerRegistration" },
        { label: "All Customer", value: "Customer.AllCustomer" },
      ]
    },
    {
      label: "Product",
      value: "Product",
      children: [
        { label: "Product Category", value: "Product.ProductCategory" },
        { label: "Products", value: "Product.AllProduct" },
        { label: "Product Serials", value: "Product.ProductSerials" },
        { label: "Create Product", value: "Product.CreateProduct" },
        { label: "Created Products", value: "Product.CreatedProducts" },
      ]
    },
    {
      label: "Spare",
      value: "Spare",
      children: [
        { label: "Spare Categories", value: "Spare.SpareCategories" },
        { label: "Spares", value: "Spare.Spares" },
        { label: "Spare Stock", value: "Spare.SpareStock" },
        { label: "Add Spare Parts Serial Number", value: "Spare.AddSparePartsSerialNumber" },
        { label: "All Spare Parts Serial Number", value: "Spare.AllSparePartsSerialNumber" },
      ]
    },
    {
      label: "Employee Management",
      value: "EmployeeManagement",
      children: [
        { label: "Employee Role", value: "EmployeeManagement.EmployeeRole" },
        { label: "Employee List", value: "EmployeeManagement.EmployeeList" },
        { label: "Menu Permission", value: "EmployeeManagement.MenuPermission" },
      ]
    },
    {
      label: "Enquiry Management",
      value: "EnquiryManagement",
      children: [
        { label: "Enquiry List", value: "EnquiryManagement.EnquiryList" },
        { label: "View All Enquiries", value: "EnquiryManagement.ViewAllEnquiries" },
        { label: "Enquiry Review", value: "EnquiryManagement.EnquiryReview" },
        { label: "Download Permissions", value: "EnquiryManagement.DownloadPermissions" },
      ]
    },
    {
      label: "Dealer Management",
      value: "DealerManagement",
      children: [
        { label: "Dealer List", value: "DealerManagement.DealerList" },
        { label: "Add Dealer Info", value: "DealerManagement.AddDealerInfo" },
        { label: "Show All Dealers", value: "DealerManagement.ShowAllDealers" },
      ]
    },
    {
      label: "Product Range",
      value: "ProductRange",
      children: [
        { label: "My Product Range", value: "ProductRange.MyProductRange" },
        { label: "New Product Request", value: "ProductRange.NewProductRequest" },
      ]
    },
    {
      label: "Manufacturing",
      value: "Manufacturing",
      children: [
        { label: "Order List", value: "Manufacturing.OrderList" },
        { label: "Create Order", value: "Manufacturing.CreateOrder" },
        { label: "Settings", value: "Manufacturing.Settings" },
      ]
    },
    { label: "Profile", value: "Profile", children: [] },
    { label: "Search Details", value: "SearchDetails", children: [] },
  ];

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/menu-permissions', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setRoles(result.roles || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch roles!", "error");
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
      Swal.fire("Error", "Something went wrong while fetching roles!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (roleId) => {
    setSelectedRole(roleId);

    if (!roleId) {
      setSelectedMenus([]);
      return;
    }

    try {
      const token = localStorage.getItem("adminToken");
      const response = await fetch('/api/menu-permissions?roleId=' + roleId, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success && result.role) {
        console.log('Loaded permissions for role:', result.role.roleName, result.role.menuPermissions);
        setSelectedMenus(result.role.menuPermissions || []);
      } else {
        console.error('Failed to load role permissions:', result);
      }
    } catch (error) {
      console.error('Error fetching role permissions:', error);
    }
  };

  const toggleMenu = (menuValue) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuValue]: !prev[menuValue]
    }));
  };

  const isMenuSelected = (menuValue) => {
    return selectedMenus.includes(menuValue);
  };

  const isParentSelected = (menu) => {
    if (menu.children.length === 0) return false;
    return menu.children.every(child => selectedMenus.includes(child.value));
  };

  const handleMenuToggle = (menu) => {
    if (menu.children.length > 0) {
      // Parent menu with children
      const allChildValues = menu.children.map(c => c.value);
      const allSelected = allChildValues.every(v => selectedMenus.includes(v));

      if (allSelected) {
        // Deselect all children and parent
        setSelectedMenus(prev => prev.filter(m => m !== menu.value && !allChildValues.includes(m)));
      } else {
        // Select all children and parent
        setSelectedMenus(prev => {
          const newMenus = [...prev];
          if (!newMenus.includes(menu.value)) newMenus.push(menu.value);
          allChildValues.forEach(v => {
            if (!newMenus.includes(v)) newMenus.push(v);
          });
          return newMenus;
        });
      }
    } else {
      // Single menu without children
      if (selectedMenus.includes(menu.value)) {
        setSelectedMenus(prev => prev.filter(m => m !== menu.value));
      } else {
        setSelectedMenus(prev => [...prev, menu.value]);
      }
    }
  };

  const handleChildToggle = (parentValue, childValue) => {
    if (selectedMenus.includes(childValue)) {
      setSelectedMenus(prev => prev.filter(m => m !== childValue));
    } else {
      setSelectedMenus(prev => {
        const newMenus = [...prev, childValue];
        // Also add parent if not already added
        if (!newMenus.includes(parentValue)) {
          newMenus.push(parentValue);
        }
        return newMenus;
      });
    }
  };

  const handleSave = async () => {
    if (!selectedRole) {
      Swal.fire("Error", "Please select a role first!", "error");
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      console.log('Saving permissions:', selectedMenus);

      const response = await fetch('/api/menu-permissions', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roleId: selectedRole,
          menuPermissions: selectedMenus,
        }),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Menu permissions saved successfully!", "success");
        // Reload the permissions to confirm they were saved
        await handleRoleChange(selectedRole);
      } else {
        Swal.fire("Error", result.message || "Failed to save permissions!", "error");
      }
    } catch (error) {
      console.error('Error saving permissions:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Menu Permission</h1>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Role</label>
            <div className="flex items-center gap-4">
              <select
                className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                value={selectedRole}
                onChange={(e) => handleRoleChange(e.target.value)}
              >
                <option value="">-- Select Role --</option>
                {roles.map((role) => (
                  <option key={role._id} value={role._id}>
                    {role.roleName}
                  </option>
                ))}
              </select>
              <button
                onClick={handleSave}
                disabled={!selectedRole || isSaving}
                className={"px-6 py-2 rounded-lg text-white transition " + (isSaving || !selectedRole ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700')}
              >
                {isSaving ? 'Saving...' : 'Save Menu For Selected Role'}
              </button>
            </div>
          </div>

          {selectedRole && (
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="space-y-2">
                {availableMenus.map((menu) => (
                  <div key={menu.value} className="border-b border-gray-100 pb-2">
                    <div className="flex items-center gap-2">
                      {menu.children.length > 0 && (
                        <button
                          onClick={() => toggleMenu(menu.value)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          {expandedMenus[menu.value] ? <FaChevronDown size={14} /> : <FaChevronRight size={14} />}
                        </button>
                      )}
                      <label className="flex items-center gap-2 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={isMenuSelected(menu.value) || isParentSelected(menu)}
                          onChange={() => handleMenuToggle(menu)}
                          className="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                        />
                        <span className="font-medium text-gray-800">{menu.label}</span>
                      </label>
                    </div>

                    {menu.children.length > 0 && expandedMenus[menu.value] && (
                      <div className="ml-8 mt-2 space-y-1">
                        {menu.children.map((child) => (
                          <label key={child.value} className="flex items-center gap-2 cursor-pointer py-1">
                            <input
                              type="checkbox"
                              checked={isMenuSelected(child.value)}
                              onChange={() => handleChildToggle(menu.value, child.value)}
                              className="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                            />
                            <span className="text-gray-700">{child.label}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
