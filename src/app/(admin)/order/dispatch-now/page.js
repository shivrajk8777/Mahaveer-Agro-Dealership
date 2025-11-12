"use client";
import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

export default function DispatchNowPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [products, setProducts] = useState({});
  const [createdProducts, setCreatedProducts] = useState([]);
  const [dispatchedSerials, setDispatchedSerials] = useState([]);

  // Form data
  const [transportName, setTransportName] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverMobile, setDriverMobile] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [lrNumber, setLrNumber] = useState("");
  const [distance, setDistance] = useState("");
  const [ewayBillNumber, setEwayBillNumber] = useState("");
  const [generateEwayBill, setGenerateEwayBill] = useState(false);
  const [generatingEwayBill, setGeneratingEwayBill] = useState(false);
  const [productSerials, setProductSerials] = useState({});

  useEffect(() => {
    if (orderId) {
      fetchOrderData();
    } else {
      Swal.fire({
        icon: 'error',
        title: 'No Order Selected',
        text: 'Please select an order to dispatch.',
        confirmButtonColor: '#ea580c'
      }).then(() => {
        router.push('/order/accept-order-requests');
      });
    }
  }, [orderId, router]);

  const fetchOrderData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }

      // Fetch order details
      const orderResponse = await fetch(`/api/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!orderResponse.ok) {
        throw new Error('Failed to fetch order details');
      }

      const orderData = await orderResponse.json();
      setOrder(orderData.order);

      // Initialize product serials based on order items
      const initialSerials = {};
      orderData.order.items.forEach(item => {
        initialSerials[item.productId] = Array(item.quantity).fill("");
      });
      setProductSerials(initialSerials);

      // Fetch products data
      const productsResponse = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (productsResponse.ok) {
        const productsData = await productsResponse.json();
        const productsMap = {};
        productsData.products.forEach(product => {
          productsMap[product._id] = product;
        });
        setProducts(productsMap);
      }

      // Fetch created products
      const createdProductsResponse = await fetch('/api/created-products', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (createdProductsResponse.ok) {
        const createdProductsData = await createdProductsResponse.json();
        setCreatedProducts(createdProductsData.data || []);
      }

      // Fetch dispatched serials (from orders that are dispatched)
      const dispatchedResponse = await fetch('/api/orders?status=dispatched', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (dispatchedResponse.ok) {
        const dispatchedData = await dispatchedResponse.json();
        const dispatchedSerialsList = [];
        dispatchedData.orders.forEach(dispatchedOrder => {
          if (dispatchedOrder.productSerials) {
            dispatchedSerialsList.push(...dispatchedOrder.productSerials);
          }
        });
        setDispatchedSerials(dispatchedSerialsList);
      }

    } catch (error) {
      console.error('Error fetching order data:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to load order data. Please try again.',
        confirmButtonColor: '#ea580c'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSerialChange = (productId, index, value) => {
    setProductSerials(prev => ({
      ...prev,
      [productId]: prev[productId].map((serial, i) => i === index ? value : serial)
    }));
  };

  // Remove real-time validation - we'll validate on submit

  const handleDispatch = async (e) => {
    e.preventDefault();

    if (!transportName || !driverName || !driverMobile || !vehicleNumber) {
      Swal.fire({
        icon: 'error',
        title: 'Missing Information',
        text: 'Please fill all transporter details!',
        confirmButtonColor: '#ea580c'
      });
      return;
    }

    // Collect all serial numbers for validation
    const allSerials = [];
    order.items.forEach(item => {
      const serials = productSerials[item.productId] || [];
      serials.forEach((serial, index) => {
        if (!serial || !serial.trim()) {
          Swal.fire({
            icon: 'error',
            title: 'Missing Serial Numbers',
            text: `Please enter serial number ${index + 1} for ${item.productName}`,
            confirmButtonColor: '#ea580c'
          });
          return;
        }
        allSerials.push({
          serial: serial.trim().toUpperCase(),
          productId: item.productId,
          productName: item.productName,
          index: index + 1
        });
      });
    });

    // Check for duplicate serials in the same dispatch
    const duplicateSerials = allSerials.filter((item, index) => 
      allSerials.findIndex(s => s.serial === item.serial) !== index
    );

    if (duplicateSerials.length > 0) {
      Swal.fire({
        icon: 'error',
        title: 'Duplicate Serial Numbers',
        text: `The following serial numbers are duplicated: ${duplicateSerials.map(d => d.serial).join(', ')}`,
        confirmButtonColor: '#ea580c'
      });
      return;
    }

    // Confirm dispatch
    const confirmResult = await Swal.fire({
      title: 'Confirm Dispatch',
      html: `
        <div class="text-left">
          <p><strong>Order ID:</strong> ${order.orderId}</p>
          <p><strong>Dealer:</strong> ${order.dealerName}</p>
          <p><strong>Products:</strong></p>
          <ul class="list-disc list-inside ml-4">
            ${order.items.map(item => `<li>${item.productName} - Qty: ${item.quantity}</li>`).join('')}
          </ul>
          <p><strong>Total Serial Numbers:</strong> ${allSerials.length}</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Dispatch Now',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#ea580c'
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setSubmitting(true);
      const token = localStorage.getItem('adminToken');

      let ewbNo = ewayBillNumber;

      // Generate E-way bill if requested
      if (generateEwayBill && !ewayBillNumber) {
        setGeneratingEwayBill(true);
        
        const ewayBillResponse = await fetch('/api/ewaybill/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            orderId: orderId,
            dispatchDetails: {
              transportName,
              driverName,
              driverMobile,
              vehicleNumber,
              lrNumber,
              distance: distance || '100'
            }
          })
        });

        const ewayBillResult = await ewayBillResponse.json();
        
        if (ewayBillResult.success) {
          ewbNo = ewayBillResult.ewayBill.ewbNo;
          
          await Swal.fire({
            title: "✅ E-way Bill Generated",
            html: `
              <div class="text-left">
                <p><strong>E-way Bill No:</strong> ${ewayBillResult.ewayBill.ewbNo}</p>
                <p><strong>Date:</strong> ${ewayBillResult.ewayBill.ewbDate}</p>
                <p><strong>Valid Upto:</strong> ${ewayBillResult.ewayBill.validUpto}</p>
              </div>
            `,
            icon: "success",
            confirmButtonColor: '#ea580c'
          });
        } else {
          // E-way bill generation failed, but allow dispatch to continue
          await Swal.fire({
            title: "E-way Bill Generation Failed",
            text: ewayBillResult.error || 'Failed to generate E-way bill. You can continue with dispatch and add E-way bill later.',
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: 'Continue Dispatch',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#ea580c'
          }).then((result) => {
            if (!result.isConfirmed) {
              throw new Error('Dispatch cancelled');
            }
          });
        }
        
        setGeneratingEwayBill(false);
      }

      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'dispatch',
          remarks: `Dispatched via ${transportName}. Driver: ${driverName} (${driverMobile}). Vehicle: ${vehicleNumber}${ewbNo ? `. E-Way Bill: ${ewbNo}` : ''}`,
          dispatchDetails: {
            transportName,
            driverName,
            driverMobile,
            vehicleNumber,
            lrNumber,
            distance,
            productSerials: allSerials
          },
          ewayBillNumber: ewbNo
        })
      });

      const result = await response.json();

      if (response.ok) {
        Swal.fire({
          title: "✅ Dispatch Confirmed",
          text: "Products have been dispatched successfully!",
          icon: "success",
          confirmButtonColor: '#ea580c'
        }).then(() => {
          router.push('/order/DispatchOrder');
        });
      } else {
        throw new Error(result.message || 'Failed to dispatch order');
      }

    } catch (error) {
      console.error('Error dispatching order:', error);
      Swal.fire({
        icon: 'error',
        title: 'Dispatch Failed',
        text: error.message || 'Failed to dispatch order. Please try again.',
        confirmButtonColor: '#ea580c'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading order data...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <p className="text-lg text-gray-600">Order not found</p>
          <button
            onClick={() => router.push('/order/accept-order-requests')}
            className="mt-4 px-6 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
          >
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-orange-700 p-8 text-center">
          <h1 className="text-4xl font-extrabold text-white drop-shadow-lg">
            🚚 Dispatch Now
          </h1>
          <p className="text-orange-100 mt-2 text-lg">
            Order ID: <span className="font-bold">{order.orderId}</span>
          </p>
          <p className="text-orange-100 text-sm">
            Dealer: {order.dealerName} | {order.dealerLocation}
          </p>
        </div>

        <form onSubmit={handleDispatch} className="p-10 space-y-10">
          {/* Order Products */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gray-50 p-6 rounded-2xl shadow-md"
          >
            <h2 className="text-2xl font-bold text-orange-800 mb-6">
              📦 Ordered Products
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                <thead className="bg-orange-700 text-white">
                  <tr>
                    <th className="py-3 px-4 text-left">Product Name</th>
                    <th className="py-3 px-4 text-center">Quantity</th>
                    <th className="py-3 px-4 text-left">Serial Numbers</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => {
                    const product = products[item.productId];
                    const serials = productSerials[item.productId] || [];
                    
                    return (
                      <tr key={item.productId} className="border-b hover:bg-gray-100">
                        <td className="py-3 px-4 font-medium">
                          <div>
                            <div>{item.productName}</div>
                            {product && (
                              <div className="text-sm text-gray-500">₹{item.totalPrice.toLocaleString()}</div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-orange-600">
                          {item.quantity}
                        </td>
                        <td className="py-3 px-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {serials.map((serial, index) => (
                              <input
                                key={index}
                                type="text"
                                value={serial}
                                onChange={(e) => handleSerialChange(item.productId, index, e.target.value)}
                                placeholder={`Serial #${index + 1}`}
                                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                              />
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>

          {/* Transporter Details */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-gray-50 p-6 rounded-2xl shadow-md"
          >
            <h2 className="text-2xl font-bold text-orange-800 mb-6">
              🚛 Transporter Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Transport Name *
                </label>
                <input
                  type="text"
                  value={transportName}
                  onChange={(e) => setTransportName(e.target.value)}
                  placeholder="Enter Transport Name"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Driver Name *
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Enter Driver Name"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Driver Mobile *
                </label>
                <input
                  type="tel"
                  value={driverMobile}
                  onChange={(e) => setDriverMobile(e.target.value)}
                  placeholder="Enter Driver Mobile"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Vehicle Number *
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="Enter Vehicle Number"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  LR Number (Optional)
                </label>
                <input
                  type="text"
                  value={lrNumber}
                  onChange={(e) => setLrNumber(e.target.value)}
                  placeholder="Enter LR Number"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Distance (KM)
                </label>
                <input
                  type="number"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  placeholder="Enter Distance in KM"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-400 outline-none"
                />
              </div>
            </div>
          </motion.div>

          {/* E-Way Bill Section */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-blue-50 p-6 rounded-2xl shadow-md border-2 border-blue-200"
          >
            <h2 className="text-2xl font-bold text-blue-800 mb-6">
              📄 E-Way Bill Details
            </h2>
            
            {/* Auto-generate E-way Bill Option */}
            <div className="mb-6">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={generateEwayBill}
                  onChange={(e) => {
                    setGenerateEwayBill(e.target.checked);
                    if (e.target.checked) {
                      setEwayBillNumber(''); // Clear manual entry
                    }
                  }}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-gray-700 font-medium">
                  Auto-generate E-way Bill (GST Portal Integration)
                </span>
              </label>
              <p className="text-sm text-gray-500 ml-8 mt-1">
                System will automatically generate E-way bill using GST portal API
              </p>
            </div>

            {/* Manual E-way Bill Entry */}
            {!generateEwayBill && (
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  E-Way Bill Number (Optional - Manual Entry)
                </label>
                <input
                  type="text"
                  value={ewayBillNumber}
                  onChange={(e) => setEwayBillNumber(e.target.value)}
                  placeholder="Enter E-Way Bill Number (if already generated)"
                  className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Enter if you have already generated E-way bill manually
                </p>
              </div>
            )}

            {/* E-way Bill Info */}
            <div className="mt-4 bg-blue-100 border border-blue-300 rounded-lg p-4">
              <h3 className="font-semibold text-blue-800 mb-2">ℹ️ E-way Bill Information</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Required for goods transportation worth more than ₹50,000</li>
                <li>• Valid for specific distance and time period</li>
                <li>• Auto-generation uses official GST E-way Bill API</li>
                <li>• Can be updated/cancelled if needed</li>
              </ul>
            </div>
          </motion.div>

          {/* Submit */}
          <div className="flex justify-center gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
            >
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              disabled={submitting || generatingEwayBill}
              className="px-8 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {generatingEwayBill ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Generating E-way Bill...
                </>
              ) : submitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Dispatching...
                </>
              ) : (
                <>
                  🚚 Dispatch Now
                </>
              )}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}