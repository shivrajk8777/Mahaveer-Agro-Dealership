"use client";
import Image from 'next/image';
import { useEffect, useState } from 'react';
import Link from 'next/link';


const Dashboard = () => {
  const [dealerStatus, setDealerStatus] = useState(null);
  const [role, setRole] = useState(null);
  const [dealerInfo, setDealerInfo] = useState(null);
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalRevenue: 0
  });
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    totalDealers: 0,
    totalProducts: 0,
    totalOrders: 0,
    pendingDealers: 0,
    totalRevenue: 0
  });
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    const run = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
        if (!token) return;
        const res = await fetch('/api/dealers/status', { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        if (res.ok && data.success) setDealerStatus(data.status);
      } catch {}
    };
    run();
  }, []);

  useEffect(() => {
    const fetchRole = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
        if (!token) return;
        const r = await fetch('/api/auth', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        const json = await r.json();
        if (json?.success) {
          setRole((json.user?.role || '').toLowerCase());
          setUserInfo(json.user);
        }
      } catch {}
    };
    fetchRole();
  }, []);

  // Fetch dealer information and products for dealer/distributor roles
  useEffect(() => {
    const fetchDealerData = async () => {
      if (role !== 'dealer' && role !== 'distributor') return;
      
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
        if (!token) return;

        // Fetch dealer info
        const dealerRes = await fetch('/api/dealers/me', { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        if (dealerRes.ok) {
          const dealerData = await dealerRes.json();
          if (dealerData.success) setDealerInfo(dealerData.dealer);
        }

        // Fetch products
        const productsRes = await fetch('/api/dealers/products', { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        if (productsRes.ok) {
          const productsData = await productsRes.json();
          if (productsData.success) {
            setProducts(productsData.products);
            setStats(prev => ({ ...prev, totalProducts: productsData.products.length }));
          }
        }
      } catch (error) {
        console.error('Error fetching dealer data:', error);
      }
    };

    fetchDealerData();
  }, [role]);

  // Fetch admin statistics for admin/subadmin/manager roles
  useEffect(() => {
    const fetchAdminStats = async () => {
      if (!['admin', 'subadmin', 'manager'].includes(role)) return;
      
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
        if (!token) return;

        // Fetch all statistics in parallel
        const [usersRes, dealersRes, productsRes, ordersRes] = await Promise.all([
          fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/dealers', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/products', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } })
        ]);

        let totalUsers = 0;
        let totalDealers = 0;
        let totalProducts = 0;
        let totalOrders = 0;
        let pendingDealers = 0;
        let totalRevenue = 0;

        // Process users data
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          if (usersData.success) {
            totalUsers = usersData.total || 0;
          }
        }

        // Process dealers data
        if (dealersRes.ok) {
          const dealersData = await dealersRes.json();
          if (dealersData.success) {
            totalDealers = dealersData.total || 0;
            // Count pending dealers
            pendingDealers = dealersData.dealers?.filter(d => d.status === 'pending').length || 0;
          }
        }

        // Process products data
        if (productsRes.ok) {
          const productsData = await productsRes.json();
          if (productsData.success) {
            totalProducts = productsData.products?.length || 0;
          }
        }

        // Process orders data
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          if (ordersData.success) {
            totalOrders = ordersData.pagination?.totalRecords || 0;
            // Calculate total revenue from orders
            if (ordersData.orders) {
              totalRevenue = ordersData.orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
            }
          }
        }

        setAdminStats({
          totalUsers,
          totalDealers,
          totalProducts,
          totalOrders,
          pendingDealers,
          totalRevenue
        });
      } catch (error) {
        console.error('Error fetching admin stats:', error);
      }
    };

    fetchAdminStats();
  }, [role]);

  return (
    <div className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 gap-8">
      {/* Dealer/Distributor Dashboard */}
      {(role === 'dealer' || role === 'distributor') ? (
        <>
          {/* Status Banner */}
          {dealerStatus && dealerStatus !== 'approved' ? (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
              Your application is <strong>pending approval</strong>. You will be notified once approved.
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
              Welcome! Your account is <strong>active</strong>. You can now access all dealer features.
            </div>
          )}

          {/* Welcome Section */}
          <div className="bg-white rounded-xl p-6 shadow flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
              {dealerInfo?.name?.charAt(0) || 'D'}
            </div>
            <div className="text-gray-600">
              <h2 className="text-xl font-bold text-gray-700 mb-1">
                Welcome {dealerInfo?.name || 'Dealer'}!
              </h2>
              <p className="text-sm">
                {role === 'dealer' ? 'Dealer' : 'Distributor'} • {dealerInfo?.company || 'Company'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {dealerInfo?.city && dealerInfo?.state ? `${dealerInfo.city}, ${dealerInfo.state}` : 'Location not specified'}
              </p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Products */}
            <div className="bg-white rounded-xl p-6 shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Total Products</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalProducts}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Pending Orders */}
            <div className="bg-white rounded-xl p-6 shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Pending Orders</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.pendingOrders}</p>
                </div>
                <div className="p-3 bg-orange-100 rounded-full">
                  <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Completed Orders */}
            <div className="bg-white rounded-xl p-6 shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Completed Orders</p>
                  <p className="text-2xl font-bold text-green-600">{stats.completedOrders}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Total Revenue */}
            <div className="bg-white rounded-xl p-6 shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Total Revenue</p>
                  <p className="text-2xl font-bold text-purple-600">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              <Link href="/product-range" className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="p-2 bg-blue-100 rounded-lg mr-3">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900">My Product Range</p>
                  <p className="text-sm text-gray-500">View your assigned products</p>
                </div>
              </Link>

              <Link href="/product-range/new-product-request" className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="p-2 bg-green-100 rounded-lg mr-3">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Request New Product</p>
                  <p className="text-sm text-gray-500">Add products to your range</p>
                </div>
              </Link>

              <Link href="/profile" className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="p-2 bg-purple-100 rounded-lg mr-3">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Profile Settings</p>
                  <p className="text-sm text-gray-500">Manage your account</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Recent Products */}
          {products.length > 0 && (
            <div className="bg-white rounded-xl p-6 shadow">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Your Product Range</h3>
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {products.slice(0, 6).map((product) => (
                  <div key={product.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-gray-900 text-sm">{product.name}</h4>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {product.category}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{product.description}</p>
                    <p className="text-sm font-semibold text-green-600">₹{product.basePrice?.toLocaleString()}</p>
                  </div>
                ))}
              </div>
              {products.length > 6 && (
                <div className="mt-4 text-center">
                  <Link href="/product-range" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                    View All Products ({products.length})
                  </Link>
                </div>
              )}
            </div>
          )}
        </>
      ) : null}
      {/* Search & Date Row */}
      {(role !== 'dealer' && role !== 'distributor') && (
      <div className="flex flex-wrap justify-between gap-4 items-center">
        {/* Search */}
        <div className="flex items-center flex-1 bg-gray-100 rounded-xl px-4 py-2 shadow">
          <input
            type="text"
            placeholder="Search"
            className="w-full bg-transparent placeholder-gray-500 outline-none text-sm md:text-base p-2"
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        {/* Date */}
        <div className="text-sm md:text-base text-gray-600 whitespace-nowrap">
          Friday, <span className="font-semibold">25 July 2025</span>
        </div>
      </div>
      )}

      {/* Admin Statistics Cards */}
      {(role !== 'dealer' && role !== 'distributor') && (
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {/* Total Users */}
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{adminStats.totalUsers}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Dealers */}
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Total Dealers</p>
              <p className="text-2xl font-bold text-green-600">{adminStats.totalDealers}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Products */}
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Total Products</p>
              <p className="text-2xl font-bold text-purple-600">{adminStats.totalProducts}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Total Orders</p>
              <p className="text-2xl font-bold text-orange-600">{adminStats.totalOrders}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
            </div>
          </div>
        </div>

        {/* Pending Dealers */}
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Pending Dealers</p>
              <p className="text-2xl font-bold text-yellow-600">{adminStats.pendingDealers}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Total Revenue</p>
              <p className="text-2xl font-bold text-indigo-600">₹{adminStats.totalRevenue.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-indigo-100 rounded-full">
              <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Welcome Card */}
      {(role !== 'dealer' && role !== 'distributor') && (
      <div className="bg-white rounded-xl p-6 shadow flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
          {userInfo?.name?.charAt(0) || 'A'}
        </div>
        <div className="text-gray-600">
          <h2 className="text-xl font-bold text-gray-700 mb-1">
            Welcome {userInfo?.name || 'Admin'}!
          </h2>
          <p className="text-sm">
            {role === 'admin' ? 'System Administrator' : 
             role === 'subadmin' ? 'Sub Administrator' : 
             role === 'manager' ? 'Manager' : 'User'} • You're all set up.
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Last login: {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>
      )}

    </div>
  );
};

export default Dashboard;
