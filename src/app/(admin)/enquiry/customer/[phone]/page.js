"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import { FaArrowLeft, FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt, FaUserTie, FaEdit, FaPlus } from "react-icons/fa";
import { statesAndCities } from '@/data/indiaStatesCities';

// Import shared components
import EnquiryTable from "../../enquiry-list/components/EnquiryTable";
import EnquiryFormModal from "../../enquiry-list/components/EnquiryFormModal";
import ScheduleModal from "../../enquiry-list/components/ScheduleModal";

export default function CustomerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const phone = decodeURIComponent(params.phone);

  const [customer, setCustomer] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Customer Reassign Modal State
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
  const [dbStates, setDbStates] = useState([]);

  // Shared Component States
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [viewMode, setViewMode] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Schedule Modal State
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [schedulingEnquiry, setSchedulingEnquiry] = useState(null);
  const [scheduleEmployee, setScheduleEmployee] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTitle, setScheduleTitle] = useState("");
  const [scheduleMessage, setScheduleMessage] = useState("");

  // Form Data for Enquiry Modal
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
    advancePayment: 0,
  });

  const [products, setProducts] = useState([]);
  const [spares, setSpares] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedSpares, setSelectedSpares] = useState([]);
  const [selectedSpareProduct, setSelectedSpareProduct] = useState("");
  const [availableCities, setAvailableCities] = useState([]);

  // Phone validation state (needed for EnquiryFormModal prop, though we know phone is valid here)
  const [phoneValidation, setPhoneValidation] = useState({
    isValid: true,
    isChecking: false,
    message: "",
    exists: false,
    customerName: "",
    assignedEmployee: null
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
    fetchDbStates();
  }, [phone]);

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
      const dbState = dbStates.find(s => s.name === customer.state);
      if (dbState) {
        setEditAvailableCities(dbState.cities.map(c => c.name).sort());
      } else {
        setEditAvailableCities(getCitiesByState(customer.state));
      }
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
      const dbState = dbStates.find(s => s.name === value);
      let cities = [];
      if (dbState) {
        cities = dbState.cities.map(c => c.name).sort();
      } else {
        cities = getCitiesByState(value);
      }
      setEditAvailableCities(cities);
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

  // --- Enquiry Modal Handlers (Adapted from page.js) ---

  const handleOpenAddModal = () => {
    setViewMode(false);
    setEditingEnquiry(null);
    setFormData({
      name: customer?.name || "",
      email: customer?.email || "",
      phone: customer?.phone || phone,
      alternativePhone: customer?.alternativePhone || "",
      address: customer?.address || "",
      city: customer?.city || "",
      state: customer?.state || "",
      pincode: customer?.pincode || "",
      status: "assigned",
      message: "",
      advancePayment: 0,
    });
    if (customer?.state) {
      const dbState = dbStates.find(s => s.name === customer.state);
      if (dbState) {
        setAvailableCities(dbState.cities.map(c => c.name).sort());
      } else {
        setAvailableCities(getCitiesByState(customer.state));
      }
    }
    setSelectedProducts([]);
    setSelectedSpares([]);
    setSelectedSpareProduct("");
    setPhoneValidation({ isValid: true, isChecking: false, message: "", exists: false });
    setShowEnquiryModal(true);
  };

  const handleView = (enquiry) => {
    setViewMode(true);
    setEditingEnquiry(enquiry);
    populateFormData(enquiry);
    setShowEnquiryModal(true);
  };

  const handleEdit = (enquiry) => {
    setViewMode(false);
    setEditingEnquiry(enquiry);
    populateFormData(enquiry);
    setShowEnquiryModal(true);
  };

  const populateFormData = (enquiry) => {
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
      advancePayment: enquiry.advancePayment || 0,
    });

    if (enquiry.state) {
      const dbState = dbStates.find(s => s.name === enquiry.state);
      if (dbState) {
        setAvailableCities(dbState.cities.map(c => c.name).sort());
      } else {
        setAvailableCities(getCitiesByState(enquiry.state));
      }
    }

    // Populate products
    if (enquiry.products) {
      setSelectedProducts(enquiry.products.map(p => ({
        product: p.product,
        quantity: p.quantity,
        basePrice: p.basePrice,
        discountPercent: p.discountPercent,
        discountAmount: (p.basePrice * p.discountPercent / 100),
        finalPrice: p.finalPrice
      })));
    } else {
      setSelectedProducts([]);
    }

    // Populate spares
    if (enquiry.spares) {
      setSelectedSpares(enquiry.spares.map(s => ({
        spare: s.spare,
        quantity: s.quantity,
        basePrice: s.basePrice,
        discountPercent: s.discountPercent,
        discountAmount: (s.basePrice * s.discountPercent / 100),
        finalPrice: s.finalPrice
      })));
    } else {
      setSelectedSpares([]);
    }
  };

  const handleCloseModal = () => {
    setShowEnquiryModal(false);
    setEditingEnquiry(null);
    setViewMode(false);
    setSelectedProducts([]);
    setSelectedSpares([]);
    setSelectedSpareProduct("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'state') {
      const dbState = dbStates.find(s => s.name === value);
      let cities = [];
      if (dbState) {
        cities = dbState.cities.map(c => c.name).sort();
      } else {
        cities = getCitiesByState(value);
      }
      setAvailableCities(cities);
      setFormData(prev => ({ ...prev, city: '' }));
    }
  };

  // Product/Spare Handlers (Same as page.js)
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

  const handleProductPriceChange = (index, newPrice) => {
    const updatedProducts = [...selectedProducts];
    const priceValue = parseFloat(newPrice) || 0;
    const basePrice = updatedProducts[index].basePrice;
    if (priceValue < 0) {
      Swal.fire("Error", "Price cannot be negative", "error");
      return;
    }
    updatedProducts[index].finalPrice = priceValue;
    if (basePrice > 0) {
      if (priceValue < basePrice) {
        const discountAmount = basePrice - priceValue;
        updatedProducts[index].discountAmount = discountAmount;
        updatedProducts[index].discountPercent = parseFloat(((discountAmount / basePrice) * 100).toFixed(2));
      } else {
        updatedProducts[index].discountAmount = 0;
        updatedProducts[index].discountPercent = 0;
      }
    }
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

  const handleSparePriceChange = (index, newPrice) => {
    const updatedSpares = [...selectedSpares];
    const priceValue = parseFloat(newPrice) || 0;
    const basePrice = updatedSpares[index].basePrice;
    if (priceValue < 0) {
      Swal.fire("Error", "Price cannot be negative", "error");
      return;
    }
    updatedSpares[index].finalPrice = priceValue;
    if (basePrice > 0) {
      if (priceValue < basePrice) {
        const discountAmount = basePrice - priceValue;
        updatedSpares[index].discountAmount = discountAmount;
        updatedSpares[index].discountPercent = parseFloat(((discountAmount / basePrice) * 100).toFixed(2));
      } else {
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

    if (selectedProducts.length === 0) {
      Swal.fire("Error", "Please add at least one product to the enquiry!", "error");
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

      const payload = {
        ...formData,
        products: productsData,
        spares: sparesData,
      };

      let url = '/api/enquiries';
      let method = 'POST';

      if (editingEnquiry) {
        url = `/api/enquiries/${editingEnquiry._id}`;
        method = 'PUT';
      }

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", `Enquiry ${editingEnquiry ? 'updated' : 'created'} successfully!`, "success");
        handleCloseModal();
        fetchCustomerDetails();
      } else {
        Swal.fire("Error", result.message || `Failed to ${editingEnquiry ? 'update' : 'create'} enquiry!`, "error");
      }
    } catch (error) {
      console.error(`Error ${editingEnquiry ? 'updating' : 'creating'} enquiry:`, error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Schedule Modal Handlers
  const handleSchedule = (enquiry) => {
    setSchedulingEnquiry(enquiry);
    setScheduleEmployee("");
    setScheduleDate("");
    setScheduleTitle("Scheduled Enquiry Reminder");
    setScheduleMessage(`Follow up on enquiry #${enquiry?.enquiryNumber || ''} from ${enquiry?.name || ''}`);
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
    if (!scheduleDate) {
      Swal.fire("Error", "Please select a date & time!", "error");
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
          enquiryId: schedulingEnquiry?._id,
          employeeId: scheduleEmployee || undefined,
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
    try {
      const result = await Swal.fire({
        title: 'Are you sure?',
        text: "You want to forward this enquiry to review?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, forward it!'
      });

      if (result.isConfirmed) {
        const token = localStorage.getItem("adminToken");
        const response = await fetch(`/api/enquiries/${enquiry._id}/forward-review`, {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const data = await response.json();

        if (data.success) {
          Swal.fire('Forwarded!', 'Enquiry has been forwarded to review.', 'success');
          fetchCustomerDetails();
        } else {
          Swal.fire('Error!', data.message || 'Failed to forward enquiry.', 'error');
        }
      }
    } catch (error) {
      console.error('Error forwarding enquiry:', error);
      Swal.fire('Error!', 'Something went wrong.', 'error');
    }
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
            onClick={handleOpenAddModal}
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
      <h2 className="text-xl font-bold text-orange-700 mb-4">
        Enquiry History ({enquiries.length})
      </h2>

      <EnquiryTable
        paginatedEnquiries={enquiries}
        filteredEnquiries={enquiries}
        itemsPerPage="all" // Show all for customer view or implement pagination if needed
        currentPage={1}
        totalPages={1}
        statusOptions={statusOptions}
        onPageChange={() => { }}
        onItemsPerPageChange={() => { }}
        onView={handleView}
        onSchedule={handleSchedule}
        onForwardToReview={handleForwardToReview}
        onEdit={handleEdit}
        hideCustomerColumns={true}
        hideViewCustomerButton={true}
      />

      {/* Modals */}
      <EnquiryFormModal
        showModal={showEnquiryModal}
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
        hideCustomerDetails={!viewMode && !editingEnquiry} // Hide only when adding new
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

      {/* Reassign Customer Modal (Kept local as it's specific to customer reassign) */}
      {showReassignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-orange-700 mb-4">Reassign Customer</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-600 mb-1">Select New Employee</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                <option value="">-- Select Employee --</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowReassignModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReassignCustomer}
                className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition"
              >
                Reassign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal (Kept local) */}
      {showEditCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl">
            <h2 className="text-xl font-bold text-orange-700 mb-4">Edit Customer Details</h2>
            <form onSubmit={handleUpdateCustomer}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Name *</label>
                  <input
                    type="text"
                    name="name"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.name}
                    onChange={handleEditCustomerInputChange}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                  <input
                    type="text"
                    name="email"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.email}
                    onChange={handleEditCustomerInputChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Alternative Phone</label>
                  <input
                    type="text"
                    name="alternativePhone"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.alternativePhone}
                    onChange={handleEditCustomerInputChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">State</label>
                  <select
                    name="state"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.state}
                    onChange={handleEditCustomerInputChange}
                  >
                    <option value="">-- Select State --</option>
                    {states.map((state) => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">City</label>
                  <select
                    name="city"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.city}
                    onChange={handleEditCustomerInputChange}
                  >
                    <option value="">-- Select City --</option>
                    {editAvailableCities.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Pincode</label>
                  <input
                    type="text"
                    name="pincode"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.pincode}
                    onChange={handleEditCustomerInputChange}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-600 mb-1">Address</label>
                  <input
                    type="text"
                    name="address"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    value={editCustomerData.address}
                    onChange={handleEditCustomerInputChange}
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseEditCustomerModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingCustomer}
                  className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition"
                >
                  {isUpdatingCustomer ? 'Updating...' : 'Update Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
