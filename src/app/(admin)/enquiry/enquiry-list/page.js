"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { states, getCitiesByState } from "@/data/indiaStatesCities";

import EnquiryPageHeader from "./components/EnquiryPageHeader";
import EnquiryFilters from "./components/EnquiryFilters";
import EnquiryTable from "./components/EnquiryTable";
import EnquiryFormModal from "./components/EnquiryFormModal";
import AssignEmployeeModal from "./components/AssignEmployeeModal";
import ScheduleModal from "./components/ScheduleModal";

export default function EnquiryListPage() {
  const router = useRouter();

  const [enquiries, setEnquiries] = useState([]);
  const [products, setProducts] = useState([]);
  const [spares, setSpares] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("all"); // all, today, week, year, custom
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  // Applied filters (actual filters being used)
  const [appliedStatusFilter, setAppliedStatusFilter] = useState("");
  const [appliedEmployeeFilter, setAppliedEmployeeFilter] = useState("");
  const [appliedDateFilter, setAppliedDateFilter] = useState("all");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [viewMode, setViewMode] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningEnquiry, setAssigningEnquiry] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [schedulingEnquiry, setSchedulingEnquiry] = useState(null);
  const [scheduleEmployee, setScheduleEmployee] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTitle, setScheduleTitle] = useState("");
  const [scheduleMessage, setScheduleMessage] = useState("");
  const [phoneValidation, setPhoneValidation] = useState({ isChecking: false, message: "", isValid: true, exists: false });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    alternativePhone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    status: "assigned",
    message: "",
    notes: "",
    advancePayment: 0,
  });

  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedSpares, setSelectedSpares] = useState([]);
  const [selectedSpareProduct, setSelectedSpareProduct] = useState("");
  const [availableCities, setAvailableCities] = useState([]);
  const [dbStates, setDbStates] = useState([]);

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
    fetchEnquiries();
    fetchProducts();
    fetchSpares();
    fetchEmployees();
    fetchDbStates();
  }, []);

  const fetchDbStates = async () => {
    try {
      const response = await fetch('/api/states');
      const data = await response.json();
      if (data.success) {
        setDbStates(data.states || []);
      }
    } catch (error) {
      console.error('Error fetching database states:', error);
    }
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

  const fetchEnquiries = async (filters = null, page = currentPage, limit = itemsPerPage, search = searchTerm) => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      // Use passed filters or current applied filters
      const employeeFilterValue = filters?.employeeFilter ?? appliedEmployeeFilter;
      const statusFilterValue = filters?.statusFilter ?? appliedStatusFilter;
      const dateFilterValue = filters?.dateFilter ?? appliedDateFilter;
      const startDateValue = filters?.startDate ?? appliedStartDate;
      const endDateValue = filters?.endDate ?? appliedEndDate;

      // Build query parameters using applied filters
      const params = new URLSearchParams();
      if (employeeFilterValue) params.append('employee', employeeFilterValue);
      if (statusFilterValue) params.append('status', statusFilterValue);
      if (dateFilterValue && dateFilterValue !== 'all') params.append('dateFilter', dateFilterValue);
      if (dateFilterValue === 'custom' && startDateValue) params.append('startDate', startDateValue);
      if (dateFilterValue === 'custom' && endDateValue) params.append('endDate', endDateValue);

      params.append('page', page);
      params.append('limit', limit);
      if (search) params.append('search', search);

      const response = await fetch(`/api/enquiries?${params.toString()}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setEnquiries(result.enquiries || []);
        if (result.pagination) {
          setTotalItems(result.pagination.total);
          setTotalPages(result.pagination.totalPages);
          setCurrentPage(result.pagination.page);
        }
      } else {
        Swal.fire("Error", result.message || "Failed to fetch enquiries!", "error");
      }
    } catch (error) {
      console.error('Error fetching enquiries:', error);
      Swal.fire("Error", "Something went wrong while fetching enquiries!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyFilters = () => {
    setAppliedStatusFilter(statusFilter);
    setAppliedEmployeeFilter(employeeFilter);
    setAppliedDateFilter(dateFilter);
    setAppliedStartDate(customStartDate);
    setAppliedEndDate(customEndDate);
    setCurrentPage(1);

    // Pass filter values directly to avoid state update delay
    fetchEnquiries({
      employeeFilter: employeeFilter,
      statusFilter: statusFilter,
      dateFilter: dateFilter,
      startDate: customStartDate,
      endDate: customEndDate
    }, 1, itemsPerPage, searchTerm);
  };

  const handleRemoveFilters = () => {
    // Reset filter selections
    setStatusFilter("");
    setEmployeeFilter("");
    setDateFilter("all");
    setCustomStartDate("");
    setCustomEndDate("");

    // Reset applied filters
    setAppliedStatusFilter("");
    setAppliedEmployeeFilter("");
    setAppliedDateFilter("all");
    setAppliedStartDate("");
    setAppliedEndDate("");

    setCurrentPage(1);

    // Fetch all enquiries with empty filters
    fetchEnquiries({
      employeeFilter: "",
      statusFilter: "",
      dateFilter: "all",
      startDate: "",
      endDate: ""
    });
  };

  // Pagination logic handled server-side now
  // filteredEnquiries is deprecated, using enquiries directly
  // paginatedEnquiries is deprecated, using enquiries directly

  const handlePageChange = (page) => {
    setCurrentPage(page);
    fetchEnquiries(null, page, itemsPerPage, searchTerm);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (value) => {
    const limit = parseInt(value);
    setItemsPerPage(limit);
    setCurrentPage(1);
    fetchEnquiries(null, 1, limit, searchTerm);
  };

  const handleOpenAddModal = () => {
    setShowModal(true);
    setViewMode(false);
    setEditingEnquiry(null);
    resetForm();
  };

  const handleView = (enquiry) => {
    setEditingEnquiry(enquiry);
    setViewMode(true);
    setShowModal(true);

    // Set available cities if state exists
    if (enquiry.state) {
      // Try to find cities in database states first
      const dbState = dbStates.find(s => s.name === enquiry.state);
      if (dbState) {
        setAvailableCities(dbState.cities.map(c => c.name).sort());
      } else {
        // Fallback to hardcoded cities
        setAvailableCities(getCitiesByState(enquiry.state));
      }
    }

    setFormData({
      name: enquiry.name,
      email: enquiry.email || "",
      phone: enquiry.phone,
      alternativePhone: enquiry.alternativePhone || "",
      address: enquiry.address || "",
      city: enquiry.city || "",
      state: enquiry.state || "",
      pincode: enquiry.pincode || "",
      status: enquiry.status,
      message: enquiry.message || "",
      notes: enquiry.notes || "",
      advancePayment: enquiry.advancePayment || 0,
    });
    setSelectedProducts(enquiry.products || []);
    setSelectedSpares(enquiry.spares || []);
  };

  const handleEdit = (enquiry) => {
    setEditingEnquiry(enquiry);
    setViewMode(false);
    setShowModal(true);

    // Set available cities if state exists
    if (enquiry.state) {
      // Try to find cities in database states first
      const dbState = dbStates.find(s => s.name === enquiry.state);
      if (dbState) {
        setAvailableCities(dbState.cities.map(c => c.name).sort());
      } else {
        // Fallback to hardcoded cities
        setAvailableCities(getCitiesByState(enquiry.state));
      }
    }

    setFormData({
      name: enquiry.name,
      email: enquiry.email || "",
      phone: enquiry.phone,
      alternativePhone: enquiry.alternativePhone || "",
      address: enquiry.address || "",
      city: enquiry.city || "",
      state: enquiry.state || "",
      pincode: enquiry.pincode || "",
      status: enquiry.status,
      message: enquiry.message || "",
      notes: enquiry.notes || "",
      advancePayment: enquiry.advancePayment || 0,
    });
    setSelectedProducts(enquiry.products || []);
    setSelectedSpares(enquiry.spares || []);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setViewMode(false);
    setEditingEnquiry(null);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      alternativePhone: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      status: "assigned",
      message: "",
      notes: "",
      advancePayment: 0,
    });
    setSelectedProducts([]);
    setSelectedSpares([]);
    setSelectedSpareProduct("");
    setPhoneValidation({ isChecking: false, message: "", isValid: true, exists: false });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // If state changes, update available cities and reset city
    if (name === 'state') {
      // Try to find cities in database states first
      const dbState = dbStates.find(s => s.name === value);
      let cities = [];
      
      if (dbState) {
        cities = dbState.cities.map(c => c.name).sort();
      } else {
        // Fallback to hardcoded cities
        cities = getCitiesByState(value);
      }
      
      setAvailableCities(cities);
      setFormData(prev => ({
        ...prev,
        state: value,
        city: '', // Reset city when state changes
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value,
      }));
    }

    // Validate phone number when it changes (only for new enquiries)
    if (name === 'phone' && !editingEnquiry) {
      if (value.length === 10) {
        handlePhoneValidation(value);
      } else {
        // Reset validation when phone is incomplete
        setPhoneValidation({ isChecking: false, message: "", isValid: true, exists: false });
      }
    }
  };

  const handlePhoneValidation = async (phone) => {
    if (!phone || phone.length !== 10) return;

    setPhoneValidation({ isChecking: true, message: "", isValid: true, exists: false });

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch(`/api/enquiries/check-phone?phone=${phone}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();

      if (result.success) {
        if (result.exists) {
          // Phone number has existing enquiry or customer
          setPhoneValidation({
            isChecking: false,
            message: result.message,
            isValid: false,
            exists: true
          });
        } else {
          // Phone number is available
          setPhoneValidation({
            isChecking: false,
            message: "",
            isValid: true,
            exists: false
          });
        }
      }
    } catch (error) {
      console.error('Error validating phone:', error);
      setPhoneValidation({ isChecking: false, message: "", isValid: true, exists: false });
    }
  };

  const handleAddProduct = (productId) => {
    const product = products.find(p => p._id === productId);
    if (!product) return;

    const alreadyAdded = selectedProducts.find(p => p.product._id === productId || p.product === productId);
    if (alreadyAdded) {
      Swal.fire("Info", "Product already added!", "info");
      return;
    }

    // Use customer price as base, pre-populate with product's discount %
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

  const handleProductBasePriceChange = (index, newBasePrice) => {
    const updatedProducts = [...selectedProducts];
    const basePriceValue = newBasePrice === '' ? 0 : parseFloat(newBasePrice);

    if (isNaN(basePriceValue) || basePriceValue < 0) {
      Swal.fire("Error", "Base price cannot be negative", "error");
      return;
    }

    updatedProducts[index].basePrice = basePriceValue;
    const discountPercent = parseFloat(updatedProducts[index].discountPercent) || 0;
    const discountAmount = parseFloat(((basePriceValue * discountPercent) / 100).toFixed(2));
    updatedProducts[index].discountAmount = discountAmount;
    updatedProducts[index].finalPrice = parseFloat((basePriceValue - discountAmount).toFixed(2));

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

    // Calculate discount percentage from amount
    const discountPercent = basePrice > 0 ? (discountAmountValue / basePrice) * 100 : 0;
    updatedProducts[index].discountPercent = parseFloat(discountPercent.toFixed(2));
    updatedProducts[index].discountAmount = discountAmountValue;
    updatedProducts[index].finalPrice = basePrice - discountAmountValue;

    setSelectedProducts(updatedProducts);
  };

  const handleProductPriceChange = (index, newPrice) => {
    const updatedProducts = [...selectedProducts];
    const priceValue = parseFloat(newPrice) || 0;
    const basePrice = updatedProducts[index].basePrice;

    if (priceValue < 0) {
      Swal.fire("Error", "Price cannot be negative", "error");
      return;
    }

    updatedProducts[index].finalPrice = priceValue;

    // Adjust discount/markup logic
    if (basePrice > 0) {
      if (priceValue < basePrice) {
        // It's a discount
        const discountAmount = basePrice - priceValue;
        updatedProducts[index].discountAmount = discountAmount;
        updatedProducts[index].discountPercent = parseFloat(((discountAmount / basePrice) * 100).toFixed(2));
      } else {
        // It's a markup or same price
        updatedProducts[index].discountAmount = 0;
        updatedProducts[index].discountPercent = 0;
      }
    }

    setSelectedProducts(updatedProducts);
  };

  // Spare handling functions
  const handleAddSpare = (spareId) => {
    const spare = spares.find(s => s._id === spareId);
    if (!spare) return;

    const alreadyAdded = selectedSpares.find(s => s.spare._id === spareId || s.spare === spareId);
    if (alreadyAdded) {
      Swal.fire("Info", "Spare already added!", "info");
      return;
    }

    // Use customer price as base, pre-populate with spare's discount %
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

  const handleSpareBasePriceChange = (index, newBasePrice) => {
    const updatedSpares = [...selectedSpares];
    const basePriceValue = newBasePrice === '' ? 0 : parseFloat(newBasePrice);

    if (isNaN(basePriceValue) || basePriceValue < 0) {
      Swal.fire("Error", "Base price cannot be negative", "error");
      return;
    }

    updatedSpares[index].basePrice = basePriceValue;
    const discountPercent = parseFloat(updatedSpares[index].discountPercent) || 0;
    const discountAmount = parseFloat(((basePriceValue * discountPercent) / 100).toFixed(2));
    updatedSpares[index].discountAmount = discountAmount;
    updatedSpares[index].finalPrice = parseFloat((basePriceValue - discountAmount).toFixed(2));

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

    // Calculate discount percentage from amount
    const discountPercent = basePrice > 0 ? (discountAmountValue / basePrice) * 100 : 0;
    updatedSpares[index].discountPercent = parseFloat(discountPercent.toFixed(2));
    updatedSpares[index].discountAmount = discountAmountValue;
    updatedSpares[index].finalPrice = basePrice - discountAmountValue;

    setSelectedSpares(updatedSpares);
  };

  const handleSparePriceChange = (index, newPrice) => {
    const updatedSpares = [...selectedSpares];
    const priceValue = parseFloat(newPrice) || 0;
    const basePrice = updatedSpares[index].basePrice;

    if (priceValue < 0) {
      Swal.fire("Error", "Price cannot be negative", "error");
      return;
    }

    updatedSpares[index].finalPrice = priceValue;

    // Adjust discount/markup logic
    if (basePrice > 0) {
      if (priceValue < basePrice) {
        // It's a discount
        const discountAmount = basePrice - priceValue;
        updatedSpares[index].discountAmount = discountAmount;
        updatedSpares[index].discountPercent = parseFloat(((discountAmount / basePrice) * 100).toFixed(2));
      } else {
        // It's a markup or same price
        updatedSpares[index].discountAmount = 0;
        updatedSpares[index].discountPercent = 0;
      }
    }

    setSelectedSpares(updatedSpares);
  };

  const handleSubmit = async (e) => {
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
        discountAmount: p.discountAmount || 0,
        finalPrice: p.finalPrice,
      }));

      const sparesData = selectedSpares.map(s => ({
        spare: s.spare._id || s.spare,
        quantity: s.quantity || 1,
        basePrice: s.basePrice,
        discountPercent: s.discountPercent,
        discountAmount: s.discountAmount || 0,
        finalPrice: s.finalPrice,
      }));

      const url = editingEnquiry ? '/api/enquiries/' + editingEnquiry._id : '/api/enquiries';
      const method = editingEnquiry ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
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
        Swal.fire("Success", "Enquiry " + (editingEnquiry ? 'updated' : 'added') + " successfully!", "success");
        handleCloseModal();
        fetchEnquiries();
      } else {
        Swal.fire("Error", result.message || "Failed to " + (editingEnquiry ? 'update' : 'add') + " enquiry!", "error");
      }
    } catch (error) {
      console.error('Error submitting enquiry:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForwardToReview = async (enquiry) => {
    const result = await Swal.fire({
      title: 'Forward to Review?',
      text: 'Forward enquiry from: ' + (enquiry.name || 'this person') + ' to review?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, forward it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch('/api/enquiries/' + enquiry._id + '/forward-review', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const forwardResult = await response.json();

        if (forwardResult.success) {
          Swal.fire("Forwarded!", "Enquiry has been forwarded to review.", "success");
          fetchEnquiries();
        } else {
          Swal.fire("Error", forwardResult.message || "Failed to forward enquiry!", "error");
        }
      } catch (error) {
        console.error('Error forwarding enquiry:', error);
        Swal.fire("Error", "Something went wrong. Please try again!", "error");
      }
    }
  };

  const handleOpenAssignModal = (enquiry) => {
    setAssigningEnquiry(enquiry);
    setSelectedEmployee(enquiry.assignedTo?._id || "");
    setShowAssignModal(true);
  };

  const handleCloseAssignModal = () => {
    setShowAssignModal(false);
    setAssigningEnquiry(null);
    setSelectedEmployee("");
  };

  const handleAssignEnquiry = async () => {
    if (!selectedEmployee) {
      Swal.fire("Error", "Please select an employee!", "error");
      return;
    }

    try {
      const token = localStorage.getItem("adminToken");
      const response = await fetch(`/api/enquiries/${assigningEnquiry._id}/assign`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ employeeId: selectedEmployee }),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Enquiry assigned successfully!", "success");
        handleCloseAssignModal();
        fetchEnquiries();
      } else {
        Swal.fire("Error", result.message || "Failed to assign enquiry!", "error");
      }
    } catch (error) {
      console.error('Error assigning enquiry:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    }
  };

  const handleOpenScheduleModal = (enquiry) => {
    setSchedulingEnquiry(enquiry);
    setScheduleEmployee("");
    setScheduleDate("");
    setScheduleTitle("Scheduled Enquiry Reminder");
    setScheduleMessage(`Follow up on enquiry #${enquiry.enquiryNumber} from ${enquiry.name}`);
    setShowScheduleModal(true);
  };

  const handleCloseScheduleModal = () => {
    setShowScheduleModal(false);
    setSchedulingEnquiry(null);
    setScheduleEmployee("");
    setScheduleDate("");
    setScheduleTitle("");
    setScheduleMessage("");
  };

  const handleScheduleNotification = async () => {
    // Only require employee selection for admin
    if (currentUser?.role === 'admin' && !scheduleEmployee) {
      Swal.fire("Error", "Please select an employee!", "error");
      return;
    }
    if (!scheduleDate) {
      Swal.fire("Error", "Please select a date!", "error");
      return;
    }

    try {
      const token = localStorage.getItem("adminToken");
      const response = await fetch('/api/notifications/schedule', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          enquiryId: schedulingEnquiry._id,
          employeeId: scheduleEmployee || undefined, // undefined for employees scheduling for themselves
          scheduledDate: new Date(scheduleDate).toISOString(),
          title: scheduleTitle,
          message: scheduleMessage,
        }),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Notification scheduled successfully!", "success");
        handleCloseScheduleModal();
      } else {
        Swal.fire("Error", result.message || "Failed to schedule notification!", "error");
      }
    } catch (error) {
      console.error('Error scheduling notification:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    }
  };

  const exportToExcel = () => {
    const exportData = enquiries.map(e => ({
      'Enquiry #': e.enquiryNumber || 'N/A',
      'Name': e.name || 'N/A',
      'Email': e.email || 'N/A',
      'Phone': e.phone || 'N/A',
      'Message': e.message || 'N/A',
      'Status': e.status || 'N/A',
      'Products': e.products?.map(p => p.product?.name).join(', ') || 'None',
      'Spares': e.spares?.map(s => s.spare?.name).join(', ') || 'None',
      'Total Items': (e.products?.length || 0) + (e.spares?.length || 0),
      'Total Amount': (e.products?.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0) || 0) + (e.spares?.reduce((sum, s) => sum + ((s.finalPrice || 0) * (s.quantity || 1)), 0) || 0),
      'Employee': e.assignedTo ? (e.assignedTo.name || `${e.assignedTo.firstName} ${e.assignedTo.lastName}`) : (e.createdBy?.name || 'N/A'),
      'Created At': new Date(e.createdAt).toLocaleString(),
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Enquiries");
    XLSX.writeFile(wb, "enquiries.xlsx");
  };

  const exportToPDF = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    doc.text("Enquiry List", 14, 10);

    autoTable(doc, {
      head: [["Enquiry #", "Name", "Phone", "Status", "Products", "Spares", "Items", "Total", "Employee", "Date"]],
      body: enquiries.map((e) => [
        e.enquiryNumber || 'N/A',
        e.name || 'N/A',
        e.phone || 'N/A',
        e.status || 'N/A',
        e.products?.length || 0,
        e.spares?.length || 0,
        (e.products?.length || 0) + (e.spares?.length || 0),
        '₹' + ((e.products?.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0) || 0) + (e.spares?.reduce((sum, s) => sum + ((s.finalPrice || 0) * (s.quantity || 1)), 0) || 0)).toLocaleString(),
        e.createdBy?.name || 'N/A',
        new Date(e.createdAt).toLocaleDateString(),
      ]),
      startY: 20,
    });

    doc.save("enquiries.pdf");
  };

  const calculateTotal = () => {
    const productsTotal = selectedProducts.reduce((sum, p) => sum + (p.finalPrice * (p.quantity || 1)), 0);
    const sparesTotal = selectedSpares.reduce((sum, s) => sum + (s.finalPrice * (s.quantity || 1)), 0);
    return productsTotal + sparesTotal;
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading enquiries...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <EnquiryPageHeader
          onOpenAddModal={handleOpenAddModal}
          onExportExcel={exportToExcel}
          onExportPDF={exportToPDF}
          canDownload={currentUser?.role === 'admin' || currentUser?.menuPermissions?.includes('EnquiryManagement.DownloadPermissions')}
        />

        <EnquiryFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          employeeFilter={employeeFilter}
          setEmployeeFilter={setEmployeeFilter}
          dateFilter={dateFilter}
          setDateFilter={setDateFilter}
          customStartDate={customStartDate}
          setCustomStartDate={setCustomStartDate}
          customEndDate={customEndDate}
          setCustomEndDate={setCustomEndDate}
          statusOptions={statusOptions}
          employees={employees}
          currentUser={currentUser}
          onApplyFilters={handleApplyFilters}
          onRemoveFilters={handleRemoveFilters}
        />
      </div>

      <EnquiryTable
        paginatedEnquiries={enquiries}
        filteredEnquiries={enquiries}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        statusOptions={statusOptions}
        onPageChange={handlePageChange}
        onItemsPerPageChange={handleItemsPerPageChange}
        onView={handleView}
        onSchedule={handleOpenScheduleModal}
        onForwardToReview={handleForwardToReview}
        onEdit={handleEdit}
        limitedActions={true}
      />

      <EnquiryFormModal
        showModal={showModal}
        viewMode={viewMode}
        editingEnquiry={editingEnquiry}
        formData={formData}
        handleInputChange={handleInputChange}
        handleSubmit={handleSubmit}
        handleCloseModal={handleCloseModal}
        isSubmitting={isSubmitting}
        states={dbStates.length > 0 ? dbStates.map(s => s.name).sort() : states}
        availableCities={availableCities}
        statusOptions={statusOptions}
        products={products}
        selectedProducts={selectedProducts}
        handleAddProduct={handleAddProduct}
        handleRemoveProduct={handleRemoveProduct}
        handleProductQuantityChange={handleProductQuantityChange}
        handleProductBasePriceChange={handleProductBasePriceChange}
        handleProductDiscountChange={handleProductDiscountChange}
        handleProductDiscountAmountChange={handleProductDiscountAmountChange}
        handleProductPriceChange={handleProductPriceChange}
        spares={spares}
        selectedSpares={selectedSpares}
        selectedSpareProduct={selectedSpareProduct}
        setSelectedSpareProduct={setSelectedSpareProduct}
        handleAddSpare={handleAddSpare}
        handleRemoveSpare={handleRemoveSpare}
        handleSpareQuantityChange={handleSpareQuantityChange}
        handleSpareBasePriceChange={handleSpareBasePriceChange}
        handleSpareDiscountChange={handleSpareDiscountChange}
        handleSpareDiscountAmountChange={handleSpareDiscountAmountChange}
        handleSparePriceChange={handleSparePriceChange}
        phoneValidation={phoneValidation}
        calculateTotal={calculateTotal}
      />

      <AssignEmployeeModal
        showAssignModal={showAssignModal}
        onClose={handleCloseAssignModal}
        onAssign={handleAssignEnquiry}
        selectedEmployee={selectedEmployee}
        setSelectedEmployee={setSelectedEmployee}
        employees={employees}
        assigningEnquiry={assigningEnquiry}
      />

      <ScheduleModal
        showScheduleModal={showScheduleModal}
        onClose={handleCloseScheduleModal}
        onSchedule={handleScheduleNotification}
        schedulingEnquiry={schedulingEnquiry}
        scheduleEmployee={scheduleEmployee}
        setScheduleEmployee={setScheduleEmployee}
        scheduleDate={scheduleDate}
        setScheduleDate={setScheduleDate}
        scheduleTitle={scheduleTitle}
        setScheduleTitle={setScheduleTitle}
        scheduleMessage={scheduleMessage}
        setScheduleMessage={setScheduleMessage}
        employees={employees}
        currentUser={currentUser}
      />
    </div>
  );
}
