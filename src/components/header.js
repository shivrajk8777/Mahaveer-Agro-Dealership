"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CiSearch } from "react-icons/ci";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const menuItems = [
    {
      label: "Dashboard",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M3 13l2-2m0 0l7-7 7 7m-9 2v6h6" />
        </svg>
      ),
      href: "/dashboard",
    },
    {
      label: "Dealership Dashboard",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M3 13l2-2m0 0l7-7 7 7m-9 2v6h6" />
        </svg>
      ),
      href: "/dealership-dashboard",
    },
    {
      label: "Dealership",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Dealership", href: "/dealership" },
        { label: "Dealership Details", href: "/dealership/dealership-details" },
      ],
    },
    {
      label: "Order",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12H4" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Dealership Order Request", href: "/order/DealershipOrderRequest" },
        { label: "View Order Requests", href: "/order/ViewOrderRequests" },
        { label: "AcceptOrderRequests", href: "/order/AcceptOrderRequests" },
        { label: "Manufacturing Orders", href: "/order/ManufacturingOrders" },
        { label: "Dispatched Orders", href: "/order/DispatchOrder" },
      ],
    },
    {
      label: "Stock",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12H4" />
        </svg>
      ),
      dropdown: true,
      children: [{ label: "Manage Parts Stock", href: "/Stock/ManagePartsStock" }],
    },
    {
      label: "Customer",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Customer Registration", href: "/customer/customer-registration" },
        { label: "All Customer ", href: "/customer/all-customers" },
      ],
    },
    {
      label: "Product",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12H4" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Add Product", href: "/product/add-product" },
        { label: "All Product", href: "/product/all-product" },
        { label: "Add Product Serial Number", href: "/product/add-product-serial-number" },
        { label: "All Product Serial Number", href: "/product/all-product-serial-number" },
        { label: "Add Spare", href: "/product/add-spare" },
        { label: "All Spare", href: "/product/all-spare" },
        { label: "Add Spare Parts Serial Number", href: "/product/add-spare-parts-serial-number" },
        { label: "All Spare Parts Serial Number", href: "/product/all-spare-parts-serial-number" },
        { label: "Create Product", href: "/product/create-product" },
        { label: "All Created Product", href: "/product/all-created-product" },
      ],
    },
    {
      label: "Manage User",
      icon: (
        <svg className="w-5 h-5 stroke-current" fill="none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12H4" />
        </svg>
      ),
      dropdown: true,
      children: [
        { label: "Create Users", href: "/manage-user/create-user" },
        { label: "User List", href: "/manage-user/user-list" },
      ],
    },
    {
      label: "Search Details",
      icon: <CiSearch className="w-5 h-5 " />,
      href: "/search",
    },
  ];

  const getActiveDropdown = () => {
    for (let item of menuItems) {
      if (item.dropdown && item.children?.some((child) => pathname === child.href)) {
        return item.label;
      }
    }
    return null;
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(getActiveDropdown());

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleLogout = () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("adminToken");
      }
    } finally {
      router.replace("/login");
    }
  };

  return (
    <div>
      {/* Mobile topbar */}
      <div className="lg:hidden flex justify-between items-center bg-gray-900 text-white px-4 py-3">
        <div className="font-semibold text-lg">Smart Home</div>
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
                            <a
                              key={childIdx}
                              href={child.href}
                              className={`hover:text-orange-400 ${pathname === child.href ? "text-orange-400 font-semibold" : ""
                                }`}
                            >
                              {child.label}
                            </a>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <a
                      href={item.href}
                      className={`hover:text-orange-400 flex items-center gap-3 ${isActive ? "text-orange-400 font-semibold" : ""
                        }`}
                    >
                      {item.icon}
                      <span className={`${isSidebarOpen ? "inline" : "hidden"} lg:inline`}>
                        {item.label}
                      </span>
                    </a>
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
    </div>
  );
}
