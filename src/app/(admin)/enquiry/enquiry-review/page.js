"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaEdit, FaTrash, FaSearch, FaEye, FaFileExcel, FaFilePdf, FaTimes, FaFileInvoice, FaArrowRight, FaUserPlus, FaClock, FaUser } from "react-icons/fa";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { MdRefresh } from "react-icons/md";
import { states, getCitiesByState } from "@/data/indiaStatesCities";

export default function EnquiryReviewPage() {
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
  const [appliedStatusFilter, setAppliedStatusFilter] = useState("");
  const [appliedEmployeeFilter, setAppliedEmployeeFilter] = useState("");
  const [appliedDateFilter, setAppliedDateFilter] = useState("all");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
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

  const fetchEnquiries = async (filters = null) => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const employeeFilterValue = filters?.employeeFilter ?? appliedEmployeeFilter;
      const dateFilterValue = filters?.dateFilter ?? appliedDateFilter;
      const startDateValue = filters?.startDate ?? appliedStartDate;
      const endDateValue = filters?.endDate ?? appliedEndDate;

      const params = new URLSearchParams();
      if (employeeFilterValue) params.append('employee', employeeFilterValue);
      if (dateFilterValue && dateFilterValue !== 'all') params.append('dateFilter', dateFilterValue);
      if (dateFilterValue === 'custom' && startDateValue) params.append('startDate', startDateValue);
      if (dateFilterValue === 'custom' && endDateValue) params.append('endDate', endDateValue);

      const response = await fetch(`/api/enquiries/review?${params.toString()}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setEnquiries(result.enquiries || []);
        setCurrentPage(1);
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

  const filteredEnquiries = enquiries.filter((enquiry) => {
    const matchesSearch =
      enquiry.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enquiry.enquiryNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enquiry.phone?.includes(searchTerm);

    const matchesStatus = !appliedStatusFilter || enquiry.status === appliedStatusFilter;

    const matchesEmployee = !appliedEmployeeFilter || enquiry.assignedTo?._id === appliedEmployeeFilter;

    // Date matching logic
    let matchesDate = true;
    if (appliedDateFilter !== 'all') {
      const enquiryDate = new Date(enquiry.createdAt);
      enquiryDate.setHours(0, 0, 0, 0);

      const now = new Date();
      now.setHours(0, 0, 0, 0);

      if (appliedDateFilter === 'today') {
        matchesDate = enquiryDate.getTime() === now.getTime();
      } else if (appliedDateFilter === 'week') {
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        matchesDate = enquiryDate >= startOfWeek;
      } else if (appliedDateFilter === 'year') {
        matchesDate = enquiryDate.getFullYear() === now.getFullYear();
      } else if (appliedDateFilter === 'custom' && appliedStartDate && appliedEndDate) {
        const start = new Date(appliedStartDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(appliedEndDate);
        end.setHours(23, 59, 59, 999);
        matchesDate = enquiryDate >= start && enquiryDate <= end;
      }
    }

    return matchesSearch && matchesStatus && matchesEmployee && matchesDate;
  });

  const totalPages = itemsPerPage === 'all'
    ? 1
    : Math.ceil(filteredEnquiries.length / itemsPerPage);

  const paginatedEnquiries = itemsPerPage === 'all'
    ? filteredEnquiries
    : filteredEnquiries.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (value) => {
    setItemsPerPage(value === 'all' ? 'all' : parseInt(value));
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setAppliedStatusFilter(statusFilter);
    setAppliedEmployeeFilter(employeeFilter);
    setAppliedDateFilter(dateFilter);
    setAppliedStartDate(customStartDate);
    setAppliedEndDate(customEndDate);
    setCurrentPage(1);

    fetchEnquiries({
      employeeFilter: employeeFilter,
      dateFilter: dateFilter,
      startDate: customStartDate,
      endDate: customEndDate
    });
  };

  const handleRemoveFilters = () => {
    setStatusFilter("");
    setEmployeeFilter("");
    setDateFilter("all");
    setCustomStartDate("");
    setCustomEndDate("");

    setAppliedStatusFilter("");
    setAppliedEmployeeFilter("");
    setAppliedDateFilter("all");
    setAppliedStartDate("");
    setAppliedEndDate("");

    setCurrentPage(1);

    fetchEnquiries({
      employeeFilter: "",
      dateFilter: "all",
      startDate: "",
      endDate: ""
    });
  };

  const handleView = (enquiry) => {
    setEditingEnquiry(enquiry);
    setViewMode(true);
    setShowModal(true);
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
      email: enquiry.email,
      phone: enquiry.phone,
      address: enquiry.address || "",
      city: enquiry.city || "",
      state: enquiry.state || "",
      pincode: enquiry.pincode || "",
      status: enquiry.status,
      message: enquiry.message,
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
      email: enquiry.email,
      phone: enquiry.phone,
      address: enquiry.address || "",
      city: enquiry.city || "",
      state: enquiry.state || "",
      pincode: enquiry.pincode || "",
      status: enquiry.status,
      message: enquiry.message,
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
    setAvailableCities([]);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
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
        city: '',
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value,
      }));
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

    const discountPercent = basePrice > 0 ? (discountAmountValue / basePrice) * 100 : 0;
    updatedSpares[index].discountPercent = parseFloat(discountPercent.toFixed(2));
    updatedSpares[index].discountAmount = discountAmountValue;
    updatedSpares[index].finalPrice = basePrice - discountAmountValue;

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

  const handleDelete = async (enquiry) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete enquiry from: ' + (enquiry.name || 'this person') + '?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch('/api/enquiries/' + enquiry._id, {
          method: 'DELETE',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Enquiry has been deleted.", "success");
          fetchEnquiries();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete enquiry!", "error");
        }
      } catch (error) {
        console.error('Error deleting enquiry:', error);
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

  const exportToExcel = () => {
    const exportData = filteredEnquiries.map(e => ({
      'Enquiry #': e.enquiryNumber || 'N/A',
      'Name': e.name || 'N/A',
      'Email': e.email || 'N/A',
      'Phone': e.phone || 'N/A',
      'Message': e.message || 'N/A',
      'Status': e.status || 'N/A',
      'Products Count': e.products?.length || 0,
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
      head: [["Enquiry #", "Name", "Email", "Phone", "Status", "Products", "Employee", "Date"]],
      body: filteredEnquiries.map((e) => [
        e.enquiryNumber || 'N/A',
        e.name || 'N/A',
        e.email || 'N/A',
        e.phone || 'N/A',
        e.status || 'N/A',
        e.products?.length || 0,
        e.createdBy?.name || 'N/A',
        new Date(e.createdAt).toLocaleDateString(),
      ]),
      startY: 20,
    });

    doc.save("enquiries.pdf");
  };

  const getStatusBadge = (status) => {
    const statusObj = statusOptions.find(s => s.value === status);
    return statusObj ? statusObj : statusOptions[0];
  };

  const calculateTotal = () => {
    const productsTotal = selectedProducts.reduce((sum, p) => sum + (p.finalPrice * (p.quantity || 1)), 0);
    const sparesTotal = selectedSpares.reduce((sum, s) => sum + (s.finalPrice * (s.quantity || 1)), 0);
    return productsTotal + sparesTotal;
  };

  const canDownload = currentUser?.role === 'admin' || currentUser?.menuPermissions?.includes('EnquiryManagement.DownloadPermissions');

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
        <h1 className="text-3xl font-bold text-orange-600 mb-2">Enquiry Review</h1>
        
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-4">
          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search enquiries..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              {statusOptions.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>

            {currentUser?.role === 'admin' && (
              <select
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              >
                <option value="">All Employees</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            )}

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="year">This Year</option>
              <option value="custom">Custom Range</option>
            </select>

            {/* Custom Date Range */}
            {dateFilter === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="Start Date"
                />
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="End Date"
                />
              </>
            )}

            <button
              onClick={handleApplyFilters}
              className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition font-medium"
            >
              Apply Filter
            </button>
            <button
              onClick={handleRemoveFilters}
              title=" Remove Filter"
              className="flex items-center gap-2 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition font-medium"
            >
              <MdRefresh size={25}/>
            </button>
          </div>

          {canDownload && (
            <div className="flex gap-2">
              <button
                onClick={exportToExcel}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition"
              >
                <FaFileExcel /> Excel
              </button>
              <button
                onClick={exportToPDF}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition"
              >
                <FaFilePdf /> PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Enquiries Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
            <tr>
              {["Enquiry #", "Customer Name", "Products", "Spares", "Phone", "Status", "Items Count", "Total Amount", "Employee", "Date", "Actions"].map((head) => (
                <th key={head} className="px-6 py-4">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedEnquiries.length > 0 ? (
              paginatedEnquiries.map((enquiry, index) => (
                <tr
                  key={enquiry._id}
                  className={(index % 2 === 0 ? "bg-orange-50" : "bg-white") + " border-b hover:bg-orange-100 transition"}
                >
                  <td className="px-6 py-4 font-bold text-orange-600">{enquiry.enquiryNumber || 'N/A'}</td>
                  <td className="px-6 py-4 font-medium text-green-600">{enquiry.name}</td>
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
                  <td className="px-6 py-4">{enquiry.phone}</td>
                  <td className="px-6 py-4">
                    <span className={"inline-block px-3 py-1 rounded-full text-xs font-semibold " + getStatusBadge(enquiry.status).color}>
                      {getStatusBadge(enquiry.status).label}
                    </span>
                  </td>
                  <td className="px-6 py-4">{(enquiry.products?.length || 0) + (enquiry.spares?.length || 0)} items</td>
                  <td className="px-6 py-4 font-semibold text-green-600">
                    ₹{(
                      (enquiry.products?.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0) || 0) +
                      (enquiry.spares?.reduce((sum, s) => sum + ((s.finalPrice || 0) * (s.quantity || 1)), 0) || 0)
                    ).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-purple-600 font-medium">
                      {enquiry.assignedTo
                        ? (enquiry.assignedTo.name || `${enquiry.assignedTo.firstName} ${enquiry.assignedTo.lastName}`)
                        : 'Not Assigned'
                      }
                    </span>
                  </td>
                  <td className="px-6 py-4">{new Date(enquiry.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        className="text-blue-500 hover:text-blue-700 transition transform hover:scale-110"
                        onClick={() => handleView(enquiry)}
                        title="View enquiry"
                      >
                        <FaEye size={18} />
                      </button>
                      <button
                        className="text-teal-500 hover:text-teal-700 transition transform hover:scale-110"
                        onClick={() => router.push(`/enquiry/customer/${encodeURIComponent(enquiry.phone)}`)}
                        title="View Customer Details"
                      >
                        <FaUser size={18} />
                      </button>
                      <button
                        className="text-purple-500 hover:text-purple-700 transition transform hover:scale-110"
                        onClick={() => router.push(`/enquiry/brochure/${enquiry._id}`)}
                        title="Generate Brochure"
                      >
                        <FaFileInvoice size={18} />
                      </button>
                      <button
                        className="text-indigo-500 hover:text-indigo-700 transition transform hover:scale-110"
                        onClick={() => handleOpenScheduleModal(enquiry)}
                        title="Schedule Notification"
                      >
                        <FaClock size={18} />
                      </button>
                      <button
                        className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                        onClick={() => handleEdit(enquiry)}
                        title="Edit enquiry"
                      >
                        <FaEdit size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" className="px-6 py-8 text-center text-gray-500">
                  No enquiries found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredEnquiries.length > 0 && (
        <div className="mt-4 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg shadow">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">Items per page:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => handleItemsPerPageChange(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              <option value="10">10</option>
              <option value="50">50</option>
              <option value="100">100</option>
              <option value="all">All</option>
            </select>
            <span className="text-sm text-gray-600">
              Showing {itemsPerPage === 'all' ? filteredEnquiries.length : Math.min((currentPage - 1) * itemsPerPage + 1, filteredEnquiries.length)} - {itemsPerPage === 'all' ? filteredEnquiries.length : Math.min(currentPage * itemsPerPage, filteredEnquiries.length)} of {filteredEnquiries.length} enquiries
            </span>
          </div>

          {itemsPerPage !== 'all' && totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-3 py-1 rounded-lg ${currentPage === 1
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-orange-500 text-white hover:bg-orange-600'
                  }`}
              >
                Previous
              </button>

              <div className="flex gap-1">
                {[...Array(totalPages)].map((_, i) => {
                  const page = i + 1;
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`px-3 py-1 rounded-lg ${currentPage === page
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                      >
                        {page}
                      </button>
                    );
                  } else if (page === currentPage - 2 || page === currentPage + 2) {
                    return <span key={page} className="px-2">...</span>;
                  }
                  return null;
                })}
              </div>

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-3 py-1 rounded-lg ${currentPage === totalPages
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-orange-500 text-white hover:bg-orange-600'
                  }`}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add/Edit/View Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 w-full max-w-4xl my-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-orange-700 mb-4">
              {viewMode ? `View Enquiry - ${editingEnquiry?.enquiryNumber || ''}` : editingEnquiry ? `Edit Enquiry - ${editingEnquiry?.enquiryNumber || ''}` : 'Add New Enquiry'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Name *</label>
                  <input
                    type="text"
                    name="name"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                    value={formData.name}
                    onChange={handleInputChange}
                    disabled={isSubmitting || viewMode || editingEnquiry}
                    required
                  />
                  {editingEnquiry && !viewMode && (
                    <p className="text-xs text-gray-500 mt-1">Customer info cannot be edited</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                  <input
                    type="text"
                    name="email"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={isSubmitting || viewMode || editingEnquiry}
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Phone *</label>
                  <input
                    type="text"
                    name="phone"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                    value={formData.phone}
                    onChange={handleInputChange}
                    disabled={isSubmitting || viewMode || editingEnquiry}
                    required
                    maxLength="10"
                    pattern="[0-9]{10}"
                    title="Please enter a valid 10-digit phone number"
                  />
                </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">State</label>
                <select
                  name="state"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  value={formData.state}
                  onChange={handleInputChange}
                  disabled={isSubmitting || viewMode || editingEnquiry}
                >
                  <option value="">-- Select State --</option>
                  { (dbStates.length > 0 ? dbStates.map(s => s.name).sort() : states).map((state) => (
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
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  value={formData.city}
                  onChange={handleInputChange}
                  disabled={isSubmitting || viewMode || editingEnquiry || !formData.state}
                >
                  <option value="">-- Select City --</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                {!formData.state && !editingEnquiry && (
                  <p className="text-xs text-gray-500 mt-1">Please select a state first</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Address</label>
                <input
                  type="text"
                  name="address"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  value={formData.address}
                  onChange={handleInputChange}
                  disabled={isSubmitting || viewMode || editingEnquiry}
                  placeholder="Street address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Pincode</label>
                <input
                  type="text"
                  name="pincode"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  value={formData.pincode}
                  onChange={handleInputChange}
                  disabled={isSubmitting || viewMode || editingEnquiry}
                  maxLength="6"
                  pattern="[0-9]{6}"
                  title="Please enter a valid 6-digit pincode"
                />
              </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                  <select
                    name="status"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    value={formData.status}
                    onChange={handleInputChange}
                    disabled={isSubmitting || viewMode || !editingEnquiry}
                  >
                    {(!editingEnquiry ? statusOptions.filter(s => s.value === 'assigned') : statusOptions).map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Message</label>
                <textarea
                  name="message"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  value={formData.message}
                  onChange={handleInputChange}
                  rows="3"
                  disabled={isSubmitting || viewMode || editingEnquiry}
                  placeholder="Optional"
                />
              </div>

              {/* Products Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Products</h3>
                
                {!viewMode && (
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
                )}

                {/* Selected Products List */}
                {selectedProducts.length > 0 ? (
                  <div className="space-y-3">
                    {selectedProducts.map((item, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-800">
                              {item.product?.name || 'Product'}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Category: {item.product?.category?.name || 'N/A'}
                            </p>
                          </div>
                          {!viewMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveProduct(index)}
                              className="text-red-500 hover:text-red-700"
                              disabled={isSubmitting}
                            >
                              <FaTimes />
                            </button>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                          <div>
                            <label className="text-gray-600">Quantity</label>
                            {viewMode ? (
                              <p className="font-semibold text-blue-600">{item.quantity || 1}</p>
                            ) : (
                              <input
                                type="number"
                                min="1"
                                step="1"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.quantity || 1}
                                onChange={(e) => handleProductQuantityChange(index, e.target.value)}
                                disabled={isSubmitting}
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-gray-600">Base Price</label>
                            {viewMode ? (
                              <p className="font-semibold text-green-600">₹{(item.basePrice || 0).toLocaleString()}</p>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.basePrice || ''}
                                onChange={(e) => handleProductBasePriceChange(index, e.target.value)}
                                disabled={isSubmitting}
                                placeholder="0"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-gray-600">Discount %</label>
                            {viewMode ? (
                              <p className="font-semibold text-orange-600">{item.discountPercent}%</p>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.discountPercent || ''}
                                onChange={(e) => handleProductDiscountChange(index, e.target.value)}
                                disabled={isSubmitting}
                                placeholder="0"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-gray-600">Discount Amount</label>
                            {viewMode ? (
                              <p className="font-semibold text-red-600">
                                -₹{(item.discountAmount || 0).toFixed(2)}
                              </p>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                max={item.basePrice}
                                step="0.01"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.discountAmount || ''}
                                onChange={(e) => handleProductDiscountAmountChange(index, e.target.value)}
                                disabled={isSubmitting}
                                placeholder="0"
                              />
                            )}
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

                {!viewMode && (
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
                )}

                {/* Selected Spares List */}
                {selectedSpares.length > 0 ? (
                  <div className="space-y-3">
                    {selectedSpares.map((item, index) => (
                      <div key={index} className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-800">
                              {item.spare?.name || 'Spare'}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Code: {item.spare?.spareCode || 'N/A'} | Product: {item.spare?.product?.name || 'N/A'}
                            </p>
                          </div>
                          {!viewMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSpare(index)}
                              className="text-red-500 hover:text-red-700"
                              disabled={isSubmitting}
                            >
                              <FaTimes />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                          <div>
                            <label className="text-gray-600">Quantity</label>
                            {viewMode ? (
                              <p className="font-semibold text-blue-600">{item.quantity || 1}</p>
                            ) : (
                              <input
                                type="number"
                                min="1"
                                step="1"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.quantity || 1}
                                onChange={(e) => handleSpareQuantityChange(index, e.target.value)}
                                disabled={isSubmitting}
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-gray-600">Base Price</label>
                            {viewMode ? (
                              <p className="font-semibold text-green-600">₹{(item.basePrice || 0).toLocaleString()}</p>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.basePrice || ''}
                                onChange={(e) => handleSpareBasePriceChange(index, e.target.value)}
                                disabled={isSubmitting}
                                placeholder="0"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-gray-600">Discount %</label>
                            {viewMode ? (
                              <p className="font-semibold text-orange-600">{item.discountPercent}%</p>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.discountPercent || ''}
                                onChange={(e) => handleSpareDiscountChange(index, e.target.value)}
                                disabled={isSubmitting}
                                placeholder="0"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-gray-600">Discount Amount</label>
                            {viewMode ? (
                              <p className="font-semibold text-red-600">
                                -₹{(item.discountAmount || 0).toFixed(2)}
                              </p>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                max={item.basePrice}
                                step="0.01"
                                className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                value={item.discountAmount || ''}
                                onChange={(e) => handleSpareDiscountAmountChange(index, e.target.value)}
                                disabled={isSubmitting}
                                placeholder="0"
                              />
                            )}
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
                        disabled={isSubmitting || viewMode}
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
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  {viewMode ? 'Close' : 'Cancel'}
                </button>
                {!viewMode && (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={"flex-1 px-6 py-2 rounded-lg text-white transition flex items-center justify-center gap-2 " + (isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700')}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        {editingEnquiry ? 'Updating...' : 'Adding...'}
                      </>
                    ) : (
                      <>
                        <FaPlus />
                        {editingEnquiry ? 'Update Enquiry' : 'Add Enquiry'}
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-orange-700 mb-4">
              Assign Enquiry - {assigningEnquiry?.enquiryNumber}
            </h2>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">
                <strong>Customer:</strong> {assigningEnquiry?.name}
              </p>
              <p className="text-sm text-gray-600 mb-4">
                <strong>Phone:</strong> {assigningEnquiry?.phone}
              </p>
              
              <label className="block text-sm font-medium text-gray-600 mb-2">
                Assign to Employee *
              </label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              >
                <option value="">-- Select Employee --</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} - {emp.email}
                  </option>
                ))}
              </select>
              
              {assigningEnquiry?.assignedTo && (
                <p className="text-xs text-gray-500 mt-2">
                  Currently assigned to: {assigningEnquiry.assignedTo.firstName} {assigningEnquiry.assignedTo.lastName}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCloseAssignModal}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAssignEnquiry}
                className="flex-1 px-6 py-2 rounded-lg text-white bg-orange-600 hover:bg-orange-700 transition"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Notification Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-indigo-700 mb-4">
              Schedule Notification - {schedulingEnquiry?.enquiryNumber}
            </h2>
            
            <div className="mb-4 space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Customer:</strong> {schedulingEnquiry?.name}
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  <strong>Phone:</strong> {schedulingEnquiry?.phone}
                </p>
              </div>
              
              {currentUser?.role === 'admin' && (
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">
                    Notify Employee *
                  </label>
                  <select
                    value={scheduleEmployee}
                    onChange={(e) => setScheduleEmployee(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">-- Myself / Assigned Employee --</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} - {emp.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              
              {currentUser?.role !== 'admin' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> You are scheduling a reminder for yourself.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">
                  Schedule Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">
                  Notification Title
                </label>
                <input
                  type="text"
                  value={scheduleTitle}
                  onChange={(e) => setScheduleTitle(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter notification title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-2">
                  Notification Message
                </label>
                <textarea
                  value={scheduleMessage}
                  onChange={(e) => setScheduleMessage(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter notification message"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCloseScheduleModal}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleScheduleNotification}
                className="flex-1 px-6 py-2 rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 transition"
              >
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
