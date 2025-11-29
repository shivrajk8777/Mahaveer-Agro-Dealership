"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import { FaArrowLeft, FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt, FaUserTie, FaEdit, FaFileInvoice, FaEye, FaPlus, FaTimes } from "react-icons/fa";
import { statesAndCities } from '@/data/indiaStatesCities';

export default function CustomerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const phone = decodeURIComponent(params.phone);

  const [customer, setCustomer] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState("");

  // Edit customer modal states
  const [showEditCustomerModal, setShowEditCustomerModal] = useState(false);
  const [editCustomerData, setEditCustomerData] = useState({
    name: "",
    email: "",
    alternativePhone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [editAvailableCities, setEditAvailableCities] = useState([]);
  const [isUpdatingCustomer, setIsUpdatingCustomer] = useState(false);

  // Enquiry creation modal states
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [products, setProducts] = useState([]);
  const [spares, setSpares] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedSpares, setSelectedSpares] = useState([]);
  const [selectedSpareProduct, setSelectedSpareProduct] = useState("");
  const [availableCities, setAvailableCities] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    status: "assigned",
    message: "",
    advancePayment: 0,
  });

  const statusOptions = [
    { value: "assigned", label: "Assigned", color: "bg-cyan-100 text-cyan-800" },
    { value: "pending", label: "Pending", color: "bg-yellow-100 text-yellow-800" },
    { value: "under-review", label: "Under Review", color: "bg-purple-100 text-purple-800" },
    { value: "inprocess", label: "Inprocess", color: "bg-blue-100 text-blue-800" },
    { value: "deal-done", label: "Deal Done", color: "bg-green-100 text-green-800" },
    { value: "closed", label: "Closed", color: "bg-gray-100 text-gray-800" },
  ];

  useEffect(() => {
    fetchCurrentUser();
    fetchCustomerDetails();
    fetchEmployees();
    fetchProducts();
    fetchSpares();
  }, [phone]);

  // Helper functions for states and cities
  const states = Object.keys(statesAndCities);

  const getCitiesByState = (stateName) => {
    return statesAndCities[stateName] || [];
  };

  const fetchCurrentUser = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/auth', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setCurrentUser(result.user);
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/employees', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setEmployees(result.employees || []);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchCustomerDetails = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`/api/enquiry-customers/${encodeURIComponent(phone)}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setCustomer(result.customer);
        setEnquiries(result.enquiries || []);
        setSelectedEmployee(result.customer?.assignedEmployee?._id || "");
      } else {
        Swal.fire("Error", result.message || "Failed to fetch customer details!", "error");
      }
    } catch (error) {
      console.error('Error fetching customer details:', error);
      Swal.fire("Error", "Something went wrong while fetching customer details!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/products/for-enquiry', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setProducts(result.products || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchSpares = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/spares', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setSpares(result.spares || []);
      }
    } catch (error) {
      console.error('Error fetching spares:', error);
    }
  };

  const handleReassignCustomer = async () => {
    if (!selectedEmployee) {
      Swal.fire("Error", "Please select an employee!", "error");
      return;
    }

    try {
      const token = localStorage.getItem("adminToken");
      const response = await fetch(`/api/enquiry-customers/${encodeURIComponent(phone)}/reassign`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ newEmployeeId: selectedEmployee }),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Customer reassigned successfully!", "success");
        setShowReassignModal(false);
        fetchCustomerDetails();
      } else {
        Swal.fire("Error", result.message || "Failed to reassign customer!", "error");
      }
    } catch (error) {
      console.error('Error reassigning customer:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    }
  };

  // Edit Customer Modal Handlers
  const handleOpenEditCustomerModal = () => {
    setEditCustomerData({
      name: customer?.name || "",
      email: customer?.email || "",
      alternativePhone: customer?.alternativePhone || "",
      address: customer?.address || "",
      city: customer?.city || "",
      state: customer?.state || "",
      pincode: customer?.pincode || "",
    });
    if (customer?.state) {
      setEditAvailableCities(getCitiesByState(customer.state));
    }
    setShowEditCustomerModal(true);
  };

  const handleCloseEditCustomerModal = () => {
    setShowEditCustomerModal(false);
  };

  const handleEditCustomerInputChange = (e) => {
    const { name, value } = e.target;
    setEditCustomerData(prev => ({ ...prev, [name]: value }));

    if (name === 'state') {
      setEditAvailableCities(getCitiesByState(value));
      setEditCustomerData(prev => ({ ...prev, city: '' }));
    }
  };

  const handleUpdateCustomer = async (e) => {
    e.preventDefault();

    if (!editCustomerData.name.trim()) {
      Swal.fire("Error", "Name is required!", "error");
      return;
    }

    setIsUpdatingCustomer(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      const response = await fetch(`/api/enquiry-customers/${encodeURIComponent(phone)}`, {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editCustomerData),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Customer updated successfully!", "success");
        handleCloseEditCustomerModal();
        fetchCustomerDetails();
      } else {
        Swal.fire("Error", result.message || "Failed to update customer!", "error");
      }
    } catch (error) {
      console.error('Error updating customer:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsUpdatingCustomer(false);
    }
  };

  // Enquiry Modal Handlers
  const handleOpenEnquiryModal = () => {
    setShowEnquiryModal(true);
    // Pre-fill customer data
    setFormData({
      name: customer?.name || "",
      email: customer?.email || "",
      phone: customer?.phone || phone,
      address: customer?.address || "",
      city: customer?.city || "",
      state: customer?.state || "",
      pincode: customer?.pincode || "",
      status: "assigned",
      message: "",
      advancePayment: 0,
    });
    if (customer?.state) {
      setAvailableCities(getCitiesByState(customer.state));
    }
    setSelectedProducts([]);
    setSelectedSpares([]);
    setSelectedSpareProduct("");
  };

  const handleCloseEnquiryModal = () => {
    setShowEnquiryModal(false);
    setSelectedProducts([]);
    setSelectedSpares([]);
    setSelectedSpareProduct("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Handle state change to update cities
    if (name === 'state') {
      setAvailableCities(getCitiesByState(value));
      setFormData(prev => ({ ...prev, city: '' }));
    }
  };

  const calculateTotal = () => {
    const productsTotal = selectedProducts.reduce((sum, p) => sum + (p.finalPrice * (p.quantity || 1)), 0);
    const sparesTotal = selectedSpares.reduce((sum, s) => sum + (s.finalPrice * (s.quantity || 1)), 0);
    return productsTotal + sparesTotal;
  };

  const handleAddProduct = (productId) => {
    const product = products.find(p => p._id === productId);
    if (!product) return;

    const alreadyAdded = selectedProducts.find(p => p.product._id === productId || p.product === productId);
    if (alreadyAdded) {
      Swal.fire("Info", "Product already added!", "info");
      return;
    }

    const basePrice = product.customerPrice || 0;
    const discountPercent = product.customerDiscount || 0;
    const discountAmount = (basePrice * discountPercent / 100);
    const finalPrice = product.customerDiscountPrice || basePrice;

    const newProduct = {
      product: product,
      quantity: 1,
      basePrice: basePrice,
      discountPercent: discountPercent,
      discountAmount: discountAmount,
      finalPrice: finalPrice,
    };

    setSelectedProducts([...selectedProducts, newProduct]);
  };

  const handleRemoveProduct = (index) => {
    setSelectedProducts(selectedProducts.filter((_, i) => i !== index));
  };

  const handleProductQuantityChange = (index, quantity) => {
    const updatedProducts = [...selectedProducts];
    const quantityValue = parseInt(quantity) || 1;

    if (quantityValue < 1) {
      Swal.fire("Error", "Quantity must be at least 1", "error");
      return;
    }

    updatedProducts[index].quantity = quantityValue;
    setSelectedProducts(updatedProducts);
  };

  const handleProductDiscountChange = (index, discount) => {
    const updatedProducts = [...selectedProducts];
    const discountValue = parseFloat(discount) || 0;

    if (discountValue < 0 || discountValue > 100) {
      Swal.fire("Error", "Discount must be between 0 and 100%", "error");
      return;
    }

    updatedProducts[index].discountPercent = discountValue;
    const basePrice = updatedProducts[index].basePrice;
    const discountAmount = (basePrice * discountValue / 100);
    updatedProducts[index].discountAmount = discountAmount;
    updatedProducts[index].finalPrice = basePrice - discountAmount;

    setSelectedProducts(updatedProducts);
  };

  const handleProductDiscountAmountChange = (index, discountAmount) => {
    const updatedProducts = [...selectedProducts];
    const discountAmountValue = parseFloat(discountAmount) || 0;
    const basePrice = updatedProducts[index].basePrice;

    if (discountAmountValue < 0 || discountAmountValue > basePrice) {
      Swal.fire("Error", "Discount amount cannot be negative or greater than base price", "error");
      return;
    }

    const discountPercent = basePrice > 0 ? (discountAmountValue / basePrice) * 100 : 0;
    updatedProducts[index].discountPercent = parseFloat(discountPercent.toFixed(2));
    updatedProducts[index].discountAmount = discountAmountValue;
    updatedProducts[index].finalPrice = basePrice - discountAmountValue;

    setSelectedProducts(updatedProducts);
  };

  const handleAddSpare = (spareId) => {
    const spare = spares.find(s => s._id === spareId);
    if (!spare) return;

    const alreadyAdded = selectedSpares.find(s => s.spare._id === spareId || s.spare === spareId);
    if (alreadyAdded) {
      Swal.fire("Info", "Spare already added!", "info");
      return;
    }

    const basePrice = spare.customerPrice || 0;
    const discountPercent = spare.customerDiscount || 0;
    const discountAmount = (basePrice * discountPercent / 100);
    const finalPrice = spare.customerDiscountPrice || basePrice;

    const newSpare = {
      spare: spare,
      quantity: 1,
      basePrice: basePrice,
      discountPercent: discountPercent,
      discountAmount: discountAmount,
      finalPrice: finalPrice,
    };

    setSelectedSpares([...selectedSpares, newSpare]);
  };

  const handleRemoveSpare = (index) => {
    setSelectedSpares(selectedSpares.filter((_, i) => i !== index));
  };

  const handleSpareQuantityChange = (index, quantity) => {
    const updatedSpares = [...selectedSpares];
    const quantityValue = parseInt(quantity) || 1;

    if (quantityValue < 1) {
      Swal.fire("Error", "Quantity must be at least 1", "error");
      return;
    }

    updatedSpares[index].quantity = quantityValue;
    setSelectedSpares(updatedSpares);
  };

  const handleSpareDiscountChange = (index, discount) => {
    const updatedSpares = [...selectedSpares];
    const discountValue = parseFloat(discount) || 0;

    if (discountValue < 0 || discountValue > 100) {
      Swal.fire("Error", "Discount must be between 0 and 100%", "error");
      return;
    }

    updatedSpares[index].discountPercent = discountValue;
    const basePrice = updatedSpares[index].basePrice;
    const discountAmount = (basePrice * discountValue / 100);
    updatedSpares[index].discountAmount = discountAmount;
    updatedSpares[index].finalPrice = basePrice - discountAmount;

    setSelectedSpares(updatedSpares);
  };

  const handleSpareDiscountAmountChange = (index, discountAmount) => {
    const updatedSpares = [...selectedSpares];
    const discountAmountValue = parseFloat(discountAmount) || 0;
    const basePrice = updatedSpares[index].basePrice;

    if (discountAmountValue < 0 || discountAmountValue > basePrice) {
      Swal.fire("Error", "Discount amount cannot be negative or greater than base price", "error");
      return;
    }

    const discountPercent = basePrice > 0 ? (discountAmountValue / basePrice) * 100 : 0;
    updatedSpares[index].discountPercent = parseFloat(discountPercent.toFixed(2));
    updatedSpares[index].discountAmount = discountAmountValue;
    updatedSpares[index].finalPrice = basePrice - discountAmountValue;

    setSelectedSpares(updatedSpares);
  };

  const handleSubmitEnquiry = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.phone.trim()) {
      Swal.fire("Error", "Please fill all required fields (Name and Phone)!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      const productsData = selectedProducts.map(p => ({
        product: p.product._id || p.product,
        quantity: p.quantity || 1,
        basePrice: p.basePrice,
        discountPercent: p.discountPercent,
        finalPrice: p.finalPrice,
      }));

      const sparesData = selectedSpares.map(s => ({
        spare: s.spare._id || s.spare,
        quantity: s.quantity || 1,
        basePrice: s.basePrice,
        discountPercent: s.discountPercent,
        finalPrice: s.finalPrice,
      }));

      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          products: productsData,
          spares: sparesData,
        }),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Enquiry created successfully!", "success");
        handleCloseEnquiryModal();
        fetchCustomerDetails(); // Refresh enquiries list
      } else {
        Swal.fire("Error", result.message || "Failed to create enquiry!", "error");
      }
    } catch (error) {
      console.error('Error creating enquiry:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusObj = statusOptions.find(s => s.value === status);
    return statusObj ? statusObj : statusOptions[0];
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading customer details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-gray-600">Customer not found</p>
          <button
            onClick={() => router.back()}
            className="mt-4 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition"
          >
            <FaArrowLeft /> Back
          </button>
          <h1 className="text-2xl font-bold text-orange-600">Customer Details</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleOpenEnquiryModal}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition"
          >
            <FaPlus /> Create Enquiry
          </button>
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setShowReassignModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
            >
              <FaEdit /> Reassign Employee
            </button>
          )}
        </div>
      </div>

      {/* Customer Info Card */}
      <div className="bg-white rounded-xl shadow-xl border border-orange-200 p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-orange-700">Customer Information</h2>
          <button
            onClick={handleOpenEditCustomerModal}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition text-sm"
          >
            <FaEdit /> Edit Customer
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <FaUser className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-500">Name</p>
              <p className="font-semibold text-gray-800">{customer.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FaPhone className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="font-semibold text-gray-800">{customer.phone}</p>
            </div>
          </div>
          {customer.alternativePhone && (
            <div className="flex items-center gap-3">
              <FaPhone className="text-orange-500" size={20} />
              <div>
                <p className="text-sm text-gray-500">Alternative Phone</p>
                <p className="font-semibold text-gray-800">{customer.alternativePhone}</p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <FaEnvelope className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-semibold text-gray-800">{customer.email || 'N/A'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FaUserTie className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-500">Assigned Employee</p>
              <p className="font-semibold text-purple-600">
                {customer.assignedEmployee
                  ? `${customer.assignedEmployee.firstName} ${customer.assignedEmployee.lastName}`
                  : 'Not Assigned'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FaMapMarkerAlt className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-500">City</p>
              <p className="font-semibold text-gray-800">{customer.city || 'N/A'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FaMapMarkerAlt className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-500">State</p>
              <p className="font-semibold text-gray-800">{customer.state || 'N/A'}</p>
            </div>
          </div>
          {customer.address && (
            <div className="flex items-start gap-3 md:col-span-2">
              <FaMapMarkerAlt className="text-orange-500 mt-1" size={20} />
              <div>
                <p className="text-sm text-gray-500">Address</p>
                <p className="font-semibold text-gray-800">
                  {customer.address}
                  {customer.pincode && ` - ${customer.pincode}`}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Enquiries List */}
      <div className="bg-white rounded-xl shadow-xl border border-orange-200 p-6">
        <h2 className="text-xl font-bold text-orange-700 mb-4">
          Enquiry History ({enquiries.length})
        </h2>

        {enquiries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm text-gray-700">
              <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
                <tr>
                  {["Enquiry #", "Products", "Spares", "Status", "Total Amount", "Created By", "Date", "Actions"].map((head) => (
                    <th key={head} className="px-6 py-4">{head}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enquiry, index) => (
                  <tr
                    key={enquiry._id}
                    className={(index % 2 === 0 ? "bg-orange-50" : "bg-white") + " border-b hover:bg-orange-100 transition"}
                  >
                    <td className="px-6 py-4 font-bold text-orange-600">{enquiry.enquiryNumber || 'N/A'}</td>
                    <td className="px-6 py-4">
                      {enquiry.products && enquiry.products.length > 0
                        ? enquiry.products.map((p) => (p.product?.name || 'Product')).join(', ')
                        : 'No products'}
                    </td>
                    <td className="px-6 py-4">
                      {enquiry.spares && enquiry.spares.length > 0
                        ? enquiry.spares.map((s) => (s.spare?.name || 'Spare')).join(', ')
                        : 'No spares'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={"inline-block px-3 py-1 rounded-full text-xs font-semibold " + getStatusBadge(enquiry.status).color}>
                        {getStatusBadge(enquiry.status).label}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-green-600">
                      ₹{(
                        (enquiry.products?.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0) || 0) +
                        (enquiry.spares?.reduce((sum, s) => sum + ((s.finalPrice || 0) * (s.quantity || 1)), 0) || 0)
                      ).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-purple-600 font-medium">
                        {enquiry.createdBy?.name ||
                          (enquiry.createdBy?.firstName && enquiry.createdBy?.lastName
                            ? `${enquiry.createdBy.firstName} ${enquiry.createdBy.lastName}`
                            : 'N/A')}
                      </span>
                    </td>
                    <td className="px-6 py-4">{new Date(enquiry.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          className="text-blue-500 hover:text-blue-700 transition transform hover:scale-110"
                          onClick={() => router.push(`/enquiry/enquiry-list?view=${enquiry._id}`)}
                          title="View enquiry"
                        >
                          <FaEye size={18} />
                        </button>
                        <button
                          className="text-purple-500 hover:text-purple-700 transition transform hover:scale-110"
                          onClick={() => router.push(`/enquiry/brochure/${enquiry._id}`)}
                          title="Generate Brochure"
                        >
                          <FaFileInvoice size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No enquiries found for this customer.
          </div>
        )}
      </div>

      {/* Reassign Modal */}
      {showReassignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-orange-700 mb-4">Reassign Customer</h2>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select New Employee
              </label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              >
                <option value="">Select Employee</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleReassignCustomer}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
              >
                Reassign
              </button>
              <button
                onClick={() => setShowReassignModal(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {showEditCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl">
            <h2 className="text-xl font-bold text-orange-700 mb-4">Edit Customer Information</h2>

            <form onSubmit={handleUpdateCustomer} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Name *</label>
                  <input
                    type="text"
                    name="name"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.name}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                  <input
                    type="text"
                    name="email"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.email}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer}
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Alternative Phone</label>
                  <input
                    type="text"
                    name="alternativePhone"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.alternativePhone}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer}
                    maxLength="10"
                    pattern="[0-9]{10}"
                    title="Please enter a valid 10-digit phone number"
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">State</label>
                  <select
                    name="state"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.state}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer}
                  >
                    <option value="">-- Select State --</option>
                    {states.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">City</label>
                  <select
                    name="city"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.city}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer || !editCustomerData.state}
                  >
                    <option value="">-- Select City --</option>
                    {editAvailableCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {!editCustomerData.state && (
                    <p className="text-xs text-gray-500 mt-1">Please select a state first</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Address</label>
                  <input
                    type="text"
                    name="address"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.address}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Pincode</label>
                  <input
                    type="text"
                    name="pincode"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={editCustomerData.pincode}
                    onChange={handleEditCustomerInputChange}
                    disabled={isUpdatingCustomer}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseEditCustomerModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  disabled={isUpdatingCustomer}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingCustomer}
                  className={"flex-1 px-6 py-2 rounded-lg text-white transition flex items-center justify-center gap-2 " + (isUpdatingCustomer ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700')}
                >
                  {isUpdatingCustomer ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <FaEdit />
                      Update Customer
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enquiry Creation Modal */}
      {showEnquiryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl my-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-orange-700 mb-4">
              Create New Enquiry for {customer?.name}
            </h2>

            <form onSubmit={handleSubmitEnquiry} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Message</label>
                <textarea
                  name="message"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.message}
                  onChange={handleInputChange}
                  rows="3"
                  disabled={isSubmitting}
                  placeholder="Optional message or notes"
                />
              </div>

              {/* Products Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Products</h3>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-600 mb-1">Add Product</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddProduct(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    disabled={isSubmitting}
                  >
                    <option value="">-- Select Product --</option>
                    {products.map((product) => (
                      <option key={product._id} value={product._id}>
                        {product.name} - ₹{product.customerDiscountPrice || product.customerPrice}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProducts.length > 0 ? (
                  <div className="space-y-3">
                    {selectedProducts.map((item, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-800">{item.product?.name || 'Product'}</h4>
                            <p className="text-sm text-gray-600">Category: {item.product?.category?.name || 'N/A'}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveProduct(index)}
                            className="text-red-500 hover:text-red-700"
                            disabled={isSubmitting}
                          >
                            <FaTimes />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                          <div>
                            <label className="text-gray-600">Quantity</label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                              value={item.quantity || 1}
                              onChange={(e) => handleProductQuantityChange(index, e.target.value)}
                              disabled={isSubmitting}
                            />
                          </div>
                          <div>
                            <label className="text-gray-600">Base Price</label>
                            <p className="font-semibold text-green-600">₹{item.basePrice.toLocaleString()}</p>
                          </div>
                          <div>
                            <label className="text-gray-600">Discount %</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                              value={item.discountPercent}
                              onChange={(e) => handleProductDiscountChange(index, e.target.value)}
                              disabled={isSubmitting}
                            />
                          </div>
                          <div>
                            <label className="text-gray-600">Discount Amount</label>
                            <input
                              type="number"
                              min="0"
                              max={item.basePrice}
                              step="0.01"
                              className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                              value={item.discountAmount || 0}
                              onChange={(e) => handleProductDiscountAmountChange(index, e.target.value)}
                              disabled={isSubmitting}
                            />
                          </div>
                          <div>
                            <label className="text-gray-600">Unit Price</label>
                            <p className="font-semibold text-blue-600">₹{item.finalPrice.toFixed(2)}</p>
                          </div>
                          <div>
                            <label className="text-gray-600">Total</label>
                            <p className="font-semibold text-purple-600">₹{(item.finalPrice * (item.quantity || 1)).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No products added</p>
                )}
              </div>

              {/* Spares Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Spares</h3>

                <div className="mb-4 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Select Product First</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      value={selectedSpareProduct}
                      onChange={(e) => setSelectedSpareProduct(e.target.value)}
                      disabled={isSubmitting}
                    >
                      <option value="">-- Select Product --</option>
                      {products.map((product) => (
                        <option key={product._id} value={product._id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Add Spare</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddSpare(e.target.value);
                          e.target.value = "";
                        }
                      }}
                      disabled={isSubmitting || !selectedSpareProduct}
                    >
                      <option value="">-- Select Spare --</option>
                      {spares
                        .filter(spare => !selectedSpareProduct || spare.product?._id === selectedSpareProduct)
                        .map((spare) => (
                          <option key={spare._id} value={spare._id}>
                            {spare.name} - ₹{spare.customerDiscountPrice || spare.customerPrice}
                          </option>
                        ))}
                    </select>
                    {!selectedSpareProduct && (
                      <p className="text-xs text-gray-500 mt-1">Please select a product first</p>
                    )}
                  </div>
                </div>

                {selectedSpares.length > 0 ? (
                  <div className="space-y-3">
                    {selectedSpares.map((item, index) => (
                      <div key={index} className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-800">{item.spare?.name || 'Spare'}</h4>
                            <p className="text-sm text-gray-600">Code: {item.spare?.spareCode || 'N/A'} | Product: {item.spare?.product?.name || 'N/A'}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSpare(index)}
                            className="text-red-500 hover:text-red-700"
                            disabled={isSubmitting}
                          >
                            <FaTimes />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                          <div>
                            <label className="text-gray-600">Quantity</label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                              value={item.quantity || 1}
                              onChange={(e) => handleSpareQuantityChange(index, e.target.value)}
                              disabled={isSubmitting}
                            />
                          </div>
                          <div>
                            <label className="text-gray-600">Base Price</label>
                            <p className="font-semibold text-green-600">₹{item.basePrice.toLocaleString()}</p>
                          </div>
                          <div>
                            <label className="text-gray-600">Discount %</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                              value={item.discountPercent}
                              onChange={(e) => handleSpareDiscountChange(index, e.target.value)}
                              disabled={isSubmitting}
                            />
                          </div>
                          <div>
                            <label className="text-gray-600">Discount Amount</label>
                            <input
                              type="number"
                              min="0"
                              max={item.basePrice}
                              step="0.01"
                              className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                              value={item.discountAmount || 0}
                              onChange={(e) => handleSpareDiscountAmountChange(index, e.target.value)}
                              disabled={isSubmitting}
                            />
                          </div>
                          <div>
                            <label className="text-gray-600">Unit Price</label>
                            <p className="font-semibold text-blue-600">₹{item.finalPrice.toFixed(2)}</p>
                          </div>
                          <div>
                            <label className="text-gray-600">Total</label>
                            <p className="font-semibold text-purple-600">₹{(item.finalPrice * (item.quantity || 1)).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No spares added</p>
                )}
              </div>

              {/* Total Amount Section */}
              {(selectedProducts.length > 0 || selectedSpares.length > 0) && (
                <div className="border-t pt-4">
                  <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-lg font-semibold text-gray-800">Total Amount:</span>
                      <span className="text-2xl font-bold text-orange-600">
                        ₹{calculateTotal().toFixed(2)}
                      </span>
                    </div>

                    <div className="border-t border-orange-300 pt-3 mt-3">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Advance Payment Received
                      </label>
                      <input
                        type="number"
                        name="advancePayment"
                        min="0"
                        max={calculateTotal()}
                        step="0.01"
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={formData.advancePayment}
                        onChange={handleInputChange}
                        disabled={isSubmitting}
                        placeholder="Enter advance amount"
                      />
                    </div>

                    {formData.advancePayment > 0 && (
                      <div className="flex justify-between items-center mt-3 pt-3 border-t border-orange-300">
                        <span className="text-sm font-semibold text-gray-700">Remaining Amount:</span>
                        <span className="text-lg font-bold text-green-600">
                          ₹{(calculateTotal() - (parseFloat(formData.advancePayment) || 0)).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseEnquiryModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={"flex-1 px-6 py-2 rounded-lg text-white transition flex items-center justify-center gap-2 " + (isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700')}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <FaPlus />
                      Create Enquiry
                    </>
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
