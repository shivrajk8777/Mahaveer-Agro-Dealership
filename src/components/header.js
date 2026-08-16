"use client"; 
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CiSearch } from "react-icons/ci";
import { FaBell, FaTimes } from "react-icons/fa";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [dealerStatus, setDealerStatus] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;
        if (!token) return;
        const res = await fetch("/api/auth", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const data = await res.json();
        if (data?.success) {
          setUser(data.user);
          const userRole = (data.user?.role || "").toLowerCase();

          // If dealer/distributor, also check approval status
          if (userRole === "dealer" || userRole === "distributor") {
            const statusRes = await fetch("/api/dealers/status", { headers: { Authorization: `Bearer ${token}` } });
            const statusData = await statusRes.json();
            if (statusRes.ok && statusData.success) {
              setDealerStatus(statusData.status);
            }
          }
        }
      } catch (e) {
        // ignore
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Poll for new notifications every 15 seconds
      const interval = setInterval(fetchNotifications, 15000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;
      if (!token) return;

      const res = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store"
      });
      const data = await res.json();
      if (data?.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      // ignore
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;
      if (!token) return;

      const res = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success) {
        fetchNotifications();
      }
    } catch (e) {
      // ignore
    }
  };

  const toggleNotificationSidebar = () => {
    setIsNotificationOpen(prev => !prev);
  };

  const deleteNotification = async (notificationId) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;
      if (!token) return;

      const res = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success) {
        fetchNotifications();
      }
    } catch (e) {
      // ignore
    }
  };

  // Base menu without Dealership Dashboard (removed)
  const baseMenuItems = [
    {
      label: "Dashboard",
      value: "Dashboard",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M3 13l2-2m0 0l7-7 7 7m-9 2v6h6" />
        </svg>
      ),
      href: "/dashboard",
    },
    // {
    //   label: "Dealership",
    //   value: "Dealership",
    //   icon: (
    //     <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
    //       <path d="M4 6h16M4 12h16M4 18h16" />
    //     </svg>
    //   ),
    //    href: "/dealership"
    // },

    // {
    //   label: "Order",
    //   value: "Order",
    //   icon: (
    //     <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
    //       <path d="M20 12H4" />
    //     </svg>
    //   ),
    //   dropdown: true,
    //   children: [
    //     { label: "Dealership Order Request", value: "Order.DealershipOrderRequest", href: "/order/DealershipOrderRequest" },
    //     { label: "View Order Requests", value: "Order.ViewOrderRequests", href: "/order/ViewOrderRequests" },
    //     { label: "AcceptOrderRequests", value: "Order.AcceptOrderRequests", href: "/order/AcceptOrderRequests" },
    //     { label: "Manufacturing Orders", value: "Order.ManufacturingOrders", href: "/order/ManufacturingOrders" },
    //     { label: "Dispatched Orders", value: "Order.DispatchedOrders", href: "/order/DispatchOrder" },
    //   ],
    // },
    // {
    //   label: "Stock",
    //   value: "Stock",
    //   icon: (
    //     <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
    //       <path d="M20 12H4" />
    //     </svg>
    //   ),
    //   dropdown: true,
    //   children: [{ label: "Manage Parts Stock", value: "Stock.ManagePartsStock", href: "/Stock/ManagePartsStock" }],
    // },
    // {
    //   label: "Accounts",
    //   value: "Accounts",
    //   icon: (
    //     <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
    //       <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    //     </svg>
    //   ),
    //   dropdown: true,
    //   children: [
    //     { label: "All Transactions", value: "Accounts.AllTransactions", href: "/accounts" },
    //     { label: "Add Transaction", value: "Accounts.AddTransaction", href: "/accounts/add-transaction" },
    //     { label: "Reports", value: "Accounts.Reports", href: "/accounts/reports" },
    //   ],
    // },
    // {
    //   label: "Customer",
    //   value: "Customer",
    //   icon: (
    //     <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
    //       <path d="M4 6h16M4 12h16M4 18h16" />
    //     </svg>
    //   ),
    //   dropdown: true,
    //   children: [
    //     { label: "Customer Registration", value: "Customer.CustomerRegistration", href: "/customer/customer-registration" },
    //     { label: "All Customer ", value: "Customer.AllCustomer", href: "/customer/all-customers" },
    //   ],
    // },
    {
      label: "Product",
      value: "Product",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12H4" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Product Category", value: "Product.ProductCategory", href: "/product/product-category" },
        { label: "Products", value: "Product.AllProduct", href: "/product/all-product" },
        // { label: "Product Serials", value: "Product.ProductSerials", href: "/product/all-product-serial-number" },
        // { label: "Create Product", value: "Product.CreateProduct", href: "/product/create-product" },
        // { label: "Created Products", value: "Product.CreatedProducts", href: "/product/all-created-product" },
      ],
    },
    {
      label: "Spare",
      value: "Spare",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12H4" />
        </svg>
      ),
      dropdown: true,
      children: [
        // { label: "Spare Categories", value: "Spare.SpareCategories", href: "/spare/spare-category" },
        { label: "Spares", value: "Spare.Spares", href: "/spare/all-spare" },
        // { label: "Spare Stock", value: "Spare.SpareStock", href: "/spare/spare-stock" },
        // { label: "Add Spare Parts Serial Number", value: "Spare.AddSparePartsSerialNumber", href: "/spare/add-spare-parts-serial-number" },
        // { label: "All Spare Parts Serial Number", value: "Spare.AllSparePartsSerialNumber", href: "/spare/all-spare-parts-serial-number" },
      ],
    },
    {
      label: "Employee",
      value: "EmployeeManagement",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Employee Role", value: "EmployeeManagement.EmployeeRole", href: "/employee/employee-role" },
        { label: "Employee List", value: "EmployeeManagement.EmployeeList", href: "/employee/employee-list" },
        { label: "Menu Permission", value: "EmployeeManagement.MenuPermission", href: "/employee/menu-permission" },
      ],
    },
    {
      label: "Enquiry ",
      value: "EnquiryManagement",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Enquiry List", value: "EnquiryManagement.EnquiryList", href: "/enquiry/enquiry-list" },
        { label: "Enquiry Review", value: "EnquiryManagement.EnquiryReview", href: "/enquiry/enquiry-review" },
      ],
    },
    {
      label: "Dealers",
      value: "DealerManagement",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Dealer List", value: "DealerManagement.DealerList", href: "/dealers/dealer-list" },
        { label: "Add Dealer Info", value: "DealerManagement.AddDealerInfo", href: "/dealers/add-dealer" },
      ],
    },
    {
      label: "Manage Locations",
      value: "ManageLocations",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      href: "/manage-locations",
    },
    // {
    //   label: "Product Range",
    //   value: "ProductRange",
    //   icon: (
    //     <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
    //       <path d="M20 12H4" />
    //     </svg>
    //   ),
    //   dropdown: true,
    //   children: [
    //     { label: "My Product Range ", value: "ProductRange.MyProductRange", href: "/product-range" },
    //     { label: "New Product Request ", value: "ProductRange.NewProductRequest", href: "/product-range/new-product-request" },
    //   ],
    // },
    {
      label: "Manufacturing",
      value: "Manufacturing",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Settings", value: "Manufacturing.Settings", href: "/manufacturing/settings" },
        { label: "Create Order", value: "Manufacturing.CreateOrder", href: "/manufacturing/create-order" },
        { label: "Order List", value: "Manufacturing.OrderList", href: "/manufacturing/order-list" },
      ],
    },
    // {
    //   label: "Profile",
    //   value: "Profile",
    //   icon: <CiSearch className="w-5 h-5 " />,
    //   href: "/profile",
    // },
    // {
    //   label: "Search Details",
    //   value: "SearchDetails",
    //   icon: <CiSearch className="w-5 h-5 " />,
    //   href: "/search",
    // },
  ];

  // Helper function to check if menu is allowed for employee
  const isMenuAllowed = (menuValue) => {
    if (!user || !user.menuPermissions) return false;
    return user.menuPermissions.includes(menuValue);
  };

  // Filter menu items based on role and permissions
  const menuItems = (() => {
    if (!user) return [];

    const role = (user.role || "").toLowerCase();
    const permissions = user.permissions || {};
    const userType = user.userType || 'admin';

    // Check if user is active
    if (user.isActive === false) {
      return []; // No menu items for inactive users
    }

    // For employees - filter by menu permissions
    if (userType === 'employee') {
      return baseMenuItems
        .filter((item) => {
          // Check parent menu permission
          return isMenuAllowed(item.value);
        })
        .map((item) => {
          // If has children, filter children by permissions
          if (item.children && item.children.length > 0) {
            const filteredChildren = item.children.filter((child) => {
              return isMenuAllowed(child.value);
            });

            // If no children are allowed, skip this parent
            if (filteredChildren.length === 0) return null;

            // Return new item with filtered children (don't mutate original)
            return { ...item, children: filteredChildren };
          }

          return item;
        })
        .filter(item => item !== null); // Remove null items
    }

    if (role === "dealer" || role === "distributor") {
      // If not approved, only show dashboard
      if (dealerStatus !== 'approved') {
        return baseMenuItems.filter((m) => m.href === "/dashboard");
      }
      // If approved, show limited menus with specific filtering
      return baseMenuItems.filter((item) =>
        !["Dealership", "Manage User", "Product", "Spare", "Stock", "Accounts"].includes(item.label)
      ).map((item) => {
        // Filter Order menu items for dealers/distributors
        if (item.label === "Order" && item.children) {
          const filteredChildren = item.children.filter((child) => {
            const path = child.href.split('/').pop();
            // Only show specific order items to dealers/distributors
            return ['DealershipOrderRequest', 'ViewOrderRequests'].includes(path);
          });
          return { ...item, children: filteredChildren };
        }
        // Filter Product Range menu items for dealers/distributors - only show My Product Range
        if (item.label === "Product Range" && item.children) {
          const filteredChildren = item.children.filter((child) => {
            return child.href === "/product-range";
          });
          return { ...item, children: filteredChildren };
        }
        return item;
      });
    }

    // For admin - show all menus except Customer (which is only for dealers/distributors)
    if (role === "admin") {
      return baseMenuItems.map((item) => {
        // Filter Order menu items for admin - exclude dealer-specific items
        if (item.label === "Order" && item.children) {
          const filteredChildren = item.children.filter((child) => {
            const path = child.href.split('/').pop();
            // Exclude dealer-specific order items for admin
            return !['DealershipOrderRequest', 'ViewOrderRequests'].includes(path);
          });
          return { ...item, children: filteredChildren };
        }
        // Filter Product Range menu items for admin - only show New Product Request
        if (item.label === "Product Range" && item.children) {
          const filteredChildren = item.children.filter((child) => {
            return child.href === "/product-range/new-product-request";
          });
          return { ...item, children: filteredChildren };
        }
        return item;
      }).filter((item) => item.label !== "Customer");
    }

    // For subadmin, manager, manufacturing_plant, crm, service_engineer - filter by permissions
    if (["subadmin", "manager", "manufacturing_plant", "crm", "service_engineer"].includes(role)) {
      return baseMenuItems.filter((item) => {
        // Hide Customer and Product Range from non-dealer roles
        if (["Customer", "Product Range"].includes(item.label)) {
          return false;
        }

        if (item.href === "/dashboard") return permissions.dashboard !== false;
        if (item.label === "Dealership") return permissions.dealership;
        if (item.label === "Order") return permissions.order;
        if (item.label === "Stock") return permissions.stock;
        if (item.label === "Accounts") return permissions.accounts;
        if (item.label === "Product") return permissions.product;
        if (item.label === "Spare") return permissions.spare;
        if (item.label === "Manage User") return permissions.manageUser;
        if (item.label === "Manufacturing") return permissions.manufacturing;
        if (item.label === "Search Details") return permissions.search;
        return false;
      }).map((item) => {
        // Filter children based on permissions
        if (item.children) {
          const filteredChildren = item.children.filter((child) => {
            const path = child.href.split('/').pop();
            switch (path) {
              case 'dealership-details': return permissions.dealershipDetails;
              case 'DealershipOrderRequest': return false; // Only for dealers/distributors
              case 'ViewOrderRequests': return false; // Only for dealers/distributors
              case 'AcceptOrderRequests': return permissions.acceptOrderRequests;
              // case 'ManufacturingOrders': return permissions.manufacturingOrders; // This handled existing 'Order' menu. 
              case 'DispatchOrder': return permissions.dispatchedOrders;
              case 'order-list': return permissions.manufacturingOrderList;
              case 'ManagePartsStock': return permissions.managePartsStock;
              case 'add-transaction': return permissions.addTransaction;
              case 'add-product': return permissions.addProduct;
              case 'all-product': return permissions.allProduct;
              case 'add-product-serial-number': return permissions.addProductSerialNumber;
              case 'all-product-serial-number': return permissions.allProductSerialNumber;
              case 'add-spare': return permissions.addSpare;
              case 'all-spare': return permissions.allSpare;
              case 'add-spare-parts-serial-number': return permissions.addSparePartsSerialNumber;
              case 'all-spare-parts-serial-number': return permissions.allSparePartsSerialNumber;
              case 'create-product': return permissions.createProduct;
              case 'all-created-product': return permissions.allCreatedProduct;
              case 'create-user': return permissions.createUser;
              case 'user-list': return permissions.userList;
              default: return true;
            }
          });
          return { ...item, children: filteredChildren };
        }
        return item;
      });
    }

    // For other roles, show limited menus (no dealership management)
    return baseMenuItems.filter((item) =>
      !["Dealership", "Manage User"].includes(item.label)
    );
  })();

  const getActiveDropdown = () => {
    const activeItem = menuItems.find((item) =>
      item.dropdown && item.children && item.children.some((child) => pathname === child.href)
    );
    return activeItem ? activeItem.label : null;
  };

  useEffect(() => {
    setActiveDropdown(getActiveDropdown());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, user]);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("adminToken");
      router.replace("/login");
    }
  };

  return (
    <div>
      {/* Mobile topbar */}
      <div className="lg:hidden flex justify-between items-center bg-gray-900 text-white px-4 py-3">
        <div className="font-semibold text-lg">Smart Home</div>
        <div className="flex items-center gap-4">
          {/* Notification Bell */}
          <button onClick={toggleNotificationSidebar} className="relative" aria-label="Notifications">
            <FaBell className="w-5 h-5 text-white hover:text-orange-400 transition" />
            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <button onClick={toggleSidebar} aria-label="Toggle sidebar">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              {isSidebarOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <div
        className={`fixed lg:static top-0 left-0 h-screen overflow-y-auto thin-scroll z-40 bg-gray-900 text-white transform 
  ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} 
  lg:translate-x-0 transition-transform duration-300 ease-in-out 
  w-64 p-6 rounded-r-3xl lg:rounded-3xl flex flex-col`}
      >
        {/* Logo */}
        <div className="mb-12">
          <div className="rounded-2xl bg-indigo-700 mb-14 py-4 w-12 h-12 flex items-center justify-center mx-auto lg:mx-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 stroke-2 stroke-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" d="M3 12l2-2m0 0l7-7 7 7M13 5v6h6" />
            </svg>
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-6 text-sm lg:text-base ml-2 lg:ml-0 font-medium">
            {menuItems.map((item, index) => {
              const isActive =
                pathname === item.href ||
                (item.children && item.children.some((child) => pathname === child.href));

              return (
                <div key={index}>
                  {item.dropdown ? (
                    <>
                      <button
                        onClick={() =>
                          setActiveDropdown((prev) => (prev === item.label ? null : item.label))
                        }
                        className="hover:text-orange-400 flex items-center gap-3 w-full focus:outline-none"
                      >
                        {item.icon}
                        <span className={`${isSidebarOpen ? "inline" : "hidden"} lg:inline`}>
                          {item.label}
                        </span>
                        <svg
                          className={`w-4 h-4 ml-auto transform transition-transform ${activeDropdown === item.label ? "rotate-180" : ""
                            }`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      <div
                        className={`ml-8 overflow-hidden transition-all duration-300 ease-in-out ${activeDropdown === item.label ? "max-h-[999px] opacity-100 mt-2" : "max-h-0 opacity-0"
                          }`}
                      >
                        <div className="flex flex-col gap-3 text-sm">
                          {item.children.map((child, childIdx) => (
                            <button
                              key={childIdx}
                              onClick={() => router.push(child.href)}
                              className={`text-left hover:text-orange-400 ${pathname === child.href ? "text-orange-400 font-semibold" : ""
                                }`}
                            >
                              {child.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <button
                      onClick={() => router.push(item.href)}
                      className={`hover:text-orange-400 flex items-center gap-3 ${isActive ? "text-orange-400 font-semibold" : ""
                        }`}
                    >
                      {item.icon}
                      <span className={`${isSidebarOpen ? "inline" : "hidden"} lg:inline`}>
                        {item.label}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Logout */}
        <div className="mt-auto">
          <button onClick={handleLogout} className="flex items-center justify-center gap-3 text-white hover:text-orange-400 text-sm w-full">
            <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M17 16l4-4m0 0l-4-4m4 4H7" />
            </svg>
            <span className={`${isSidebarOpen ? "inline" : "hidden"} lg:inline`}>Logout</span>
          </button>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 z-30 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Notification Bell for Desktop - Fixed Position */}
      <button
        onClick={toggleNotificationSidebar}
        className="hidden lg:block fixed top-6 right-6 z-50 bg-orange-600 hover:bg-orange-700 text-white p-3 rounded-full shadow-lg transition transform hover:scale-110"
        aria-label="Notifications"
      >
        <FaBell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Sidebar */}
      {isNotificationOpen && (
        <>
          <div
            className="fixed inset-0 bg-opacity-40 z-40"
            onClick={toggleNotificationSidebar}
          />
          <div className="fixed top-0 right-0 h-screen w-full md:w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Notifications</h2>
                <button
                  onClick={toggleNotificationSidebar}
                  className="text-gray-500 hover:text-gray-700 transition"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {notifications.length === 0 ? (
                <div className="text-center py-12">
                  <FaBell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No notifications yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {notifications.map((notification) => (
                    <div
                      key={notification._id}
                      className={`p-4 rounded-lg border transition ${notification.isRead
                        ? 'bg-gray-50 border-gray-200'
                        : 'bg-orange-50 border-orange-200'
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center">
                            <FaBell className="w-5 h-5 text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-800 mb-1">
                            {notification.title}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2">
                            {notification.message}
                          </p>
                          {notification.enquiry && (
                            <p className="text-xs text-orange-600 font-medium">
                              Enquiry: {notification.enquiry.enquiryNumber}
                            </p>
                          )}
                          <p className="text-xs text-gray-400 mt-2">
                            {new Date(notification.createdAt).toLocaleString()}
                          </p>

                          {/* Action Buttons */}
                          <div className="flex gap-2 mt-3">
                            {notification.enquiry?._id && (
                              <button
                                onClick={() => {
                                  router.push(`/enquiry/enquiry-review`);
                                  toggleNotificationSidebar();
                                }}
                                className="text-xs px-3 py-1 bg-orange-600 text-white rounded hover:bg-orange-700 transition"
                              >
                                View Enquiry
                              </button>
                            )}
                            {!notification.isRead && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markAsRead(notification._id);
                                }}
                                className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition"
                              >
                                Mark as Read
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                          {!notification.isRead && (
                            <div className="w-2 h-2 bg-orange-600 rounded-full"></div>
                          )}
                          {/* Delete/Dismiss Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notification._id);
                            }}
                            className="text-gray-400 hover:text-red-600 transition p-1"
                            title="Dismiss notification"
                          >
                            <FaTimes className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
