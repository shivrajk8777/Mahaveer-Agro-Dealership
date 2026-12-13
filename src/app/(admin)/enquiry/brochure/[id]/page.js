"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import {
  FaArrowLeft, FaEdit, FaSave, FaPrint, FaFileContract, FaShieldAlt, FaPercent
} from "react-icons/fa";
import { useReactToPrint } from "react-to-print";
import Image from 'next/image';

function numberToWordsRupees(amount) {
  if (!amount || isNaN(amount) || amount === 0) return "Zero Rupees Only";
  const num = Math.floor(Math.abs(amount));
  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function inWords(n) {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + a[n % 10] : "");
    if (n < 1000) return a[Math.floor(n / 100)] + " Hundred" + (n % 100 !== 0 ? " " + inWords(n % 100) : "");
    if (n < 100000) return inWords(Math.floor(n / 1000)) + " Thousand" + (n % 1000 !== 0 ? " " + inWords(n % 1000) : "");
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + " Lakh" + (n % 100000 !== 0 ? " " + inWords(n % 100000) : "");
    return inWords(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 !== 0 ? " " + inWords(n % 10000000) : "");
  }

  return `${inWords(num).toUpperCase()} RUPEES ONLY`;
}

export default function BrochurePage() {
  const router = useRouter();
  const params = useParams();
  const brochureRef = useRef(null);

  const [enquiry, setEnquiry] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isEditingTerms, setIsEditingTerms] = useState(false);
  const [customDescriptions, setCustomDescriptions] = useState({});
  const [editingItemIdx, setEditingItemIdx] = useState(null);

  const [validityDays, setValidityDays] = useState(15);
  const [termsAndConditions, setTermsAndConditions] = useState([
    "Subject to our Jaipur Jurisdiction.",
    "Our Responsibility Ceases as soon as goods leaves our Premises.",
    "Goods once sold will not taken back.",
    "Delivery Ex-Premises.",
    "Quotation validity: 15 Days from the date of issue."
  ]);

  const calculateValidUntil = (days) => {
    const numDays = parseInt(days, 10);
    if (isNaN(numDays) || numDays <= 0) return "N/A";
    const date = new Date();
    date.setDate(date.getDate() + numDays);
    return date.toLocaleDateString('en-GB');
  };

  const [companyInfo] = useState({
    name: "MAHAVEER AGRO ENGINEERS",
    address: "3/852/3, Adarsh Nagar, Rampura Dabri Amer, Jaipur, Rajasthan - 303704",
    gst: "08AIOPJ6531D1Z9",
    pan: "AIOPJ6531D",
    phone: "9509449046",
    email: "sales@mahaveeragro.in",
    website: "https://www.mahaveeragro.in",
    paymentMethod: {
      accountNo: "920300348477777",
      accountName: "Mahaveer Agro Engineers",
      branchName: "Chomu, Jaipur, Rajasthan",
      ifsc: "UTIB0003458",
      bankName: "Axis Bank Ltd"
    }
  });

  useEffect(() => {
    fetchEnquiry();
    if (params.id) {
      try {
        const saved = localStorage.getItem(`quotation_desc_${params.id}`);
        if (saved) {
          setCustomDescriptions(JSON.parse(saved));
        }
      } catch (e) {
        console.error('Error reading saved quotation descriptions:', e);
      }
    }
  }, [params.id]);

  const handleUpdateDescription = (itemKey, value) => {
    setCustomDescriptions(prev => {
      const updated = { ...prev, [itemKey]: value };
      try {
        localStorage.setItem(`quotation_desc_${params.id}`, JSON.stringify(updated));
      } catch (e) {
        console.error('Error saving quotation descriptions:', e);
      }
      return updated;
    });
  };

  const handleResetDescription = (itemKey, defaultDesc) => {
    setCustomDescriptions(prev => {
      const updated = { ...prev, [itemKey]: defaultDesc };
      try {
        localStorage.setItem(`quotation_desc_${params.id}`, JSON.stringify(updated));
      } catch (e) {
        console.error('Error resetting quotation descriptions:', e);
      }
      return updated;
    });
  };

  const fetchEnquiry = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`/api/enquiries/${params.id}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setEnquiry(result.enquiry);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch enquiry!", "error");
        router.push("/enquiry/enquiry-list");
      }
    } catch (error) {
      console.error('Error fetching enquiry:', error);
      Swal.fire("Error", "Something went wrong!", "error");
      router.push("/enquiry/enquiry-list");
    } finally {
      setIsLoading(false);
    }
  };

  const calculateTotal = () => {
    const productsTotal = enquiry?.products?.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0) || 0;
    const sparesTotal = enquiry?.spares?.reduce((sum, s) => sum + ((s.finalPrice || 0) * (s.quantity || 1)), 0) || 0;
    return productsTotal + sparesTotal;
  };

  const calculateAdvance = () => {
    return enquiry?.advancePayment || 0;
  };

  const calculateRemaining = () => {
    return calculateTotal() - calculateAdvance();
  };

  // Itemized Calculations - Dynamic GST Rate per Product/Spare
  const getItemDetails = (item, isSpare = false, idx = 0) => {
    const qty = Number(item.quantity) || 1;
    const gstRate = Number(
      item.gstPercent ??
      item.gst ??
      (isSpare ? item.spare?.gst : item.product?.gst) ??
      5
    );

    const catalogPrice = Number(isSpare ? item.spare?.customerPrice : item.product?.customerPrice) || 0;
    const itemBasePrice = Number(item.basePrice) || catalogPrice || Number(item.finalPrice) || 0;
    const finalPricePerUnit = Number(item.finalPrice) || 0;

    let discountAmountPerUnit = Number(item.discountAmount) || 0;
    if (!discountAmountPerUnit && itemBasePrice > finalPricePerUnit && finalPricePerUnit > 0) {
      discountAmountPerUnit = itemBasePrice - finalPricePerUnit;
    }

    const basePrice = itemBasePrice > 0 ? itemBasePrice : (finalPricePerUnit + discountAmountPerUnit);
    const lineBaseTotal = basePrice * qty;
    const lineDiscountTotal = discountAmountPerUnit * qty;
    const totalAmount = finalPricePerUnit * qty;

    const taxableValue = Math.round((totalAmount / (1 + (gstRate / 100))) * 100) / 100;
    const totalTax = Math.round((totalAmount - taxableValue) * 100) / 100;
    const cgstAmount = Math.round((totalTax / 2) * 100) / 100;
    const sgstAmount = Math.round((totalTax - cgstAmount) * 100) / 100;
    const unitRate = Math.round((taxableValue / qty) * 100) / 100;
    const hsnCode = (isSpare ? (item.spare?.hsnCode || item.spare?.hsn) : (item.product?.hsnCode || item.product?.hsn)) || "84368090";
    const defaultDescription = (isSpare ? item.spare?.description : item.product?.description) || item.notes || "";
    const itemKey = `${isSpare ? 'spare' : 'prod'}_${idx}_${isSpare ? (item.spare?._id || idx) : (item.product?._id || idx)}`;
    const description = customDescriptions[itemKey] !== undefined ? customDescriptions[itemKey] : defaultDescription;

    return {
      itemKey,
      name: isSpare ? item.spare?.name : item.product?.name,
      image: isSpare ? item.spare?.image : item.product?.image,
      description,
      defaultDescription,
      hsn: hsnCode,
      qty,
      basePrice,
      lineBaseTotal,
      lineDiscountTotal,
      unitRate,
      taxableValue,
      gstRate,
      cgstPercent: `${(gstRate / 2).toFixed(2)}%`,
      cgstAmount,
      sgstPercent: `${(gstRate / 2).toFixed(2)}%`,
      sgstAmount,
      totalTax,
      totalAmount
    };
  };

  const allItems = [
    ...(enquiry?.products?.map((p, idx) => getItemDetails(p, false, idx)) || []),
    ...(enquiry?.spares?.map((s, idx) => getItemDetails(s, true, idx)) || [])
  ];

  const totalQty = allItems.reduce((sum, item) => sum + item.qty, 0);
  const totalBaseAmount = Math.round((allItems.reduce((sum, item) => sum + item.lineBaseTotal, 0)) * 100) / 100;
  const grandTotal = calculateTotal();
  const calculatedDiscountSum = Math.round((allItems.reduce((sum, item) => sum + item.lineDiscountTotal, 0)) * 100) / 100;
  const totalDiscountAmount = calculatedDiscountSum > 0 ? calculatedDiscountSum : Math.max(0, Math.round((totalBaseAmount - grandTotal) * 100) / 100);
  const grandTaxableValue = Math.round((allItems.reduce((sum, item) => sum + item.taxableValue, 0)) * 100) / 100;
  const grandCgstAmount = Math.round((allItems.reduce((sum, item) => sum + item.cgstAmount, 0)) * 100) / 100;
  const grandSgstAmount = Math.round((allItems.reduce((sum, item) => sum + item.sgstAmount, 0)) * 100) / 100;
  const grandTotalTax = grandCgstAmount + grandSgstAmount;

  // Group items by HSN & GST Rate for GST TAX SUMMARY Table
  const gstSummaryMap = new Map();
  allItems.forEach(item => {
    const key = `${item.hsn}_${item.gstRate}`;
    if (gstSummaryMap.has(key)) {
      const existing = gstSummaryMap.get(key);
      existing.taxableValue = Math.round((existing.taxableValue + item.taxableValue) * 100) / 100;
      existing.cgstAmount = Math.round((existing.cgstAmount + item.cgstAmount) * 100) / 100;
      existing.sgstAmount = Math.round((existing.sgstAmount + item.sgstAmount) * 100) / 100;
      existing.totalTax = Math.round((existing.totalTax + item.totalTax) * 100) / 100;
    } else {
      gstSummaryMap.set(key, {
        hsn: item.hsn,
        gstRate: item.gstRate,
        taxableValue: item.taxableValue,
        cgstPercent: item.cgstPercent,
        cgstAmount: item.cgstAmount,
        sgstPercent: item.sgstPercent,
        sgstAmount: item.sgstAmount,
        totalTax: item.totalTax
      });
    }
  });
  const gstSummaryList = Array.from(gstSummaryMap.values());

  const handleDownloadPDF = useReactToPrint({
    contentRef: brochureRef,
    documentTitle: `Quotation_${enquiry?.enquiryNumber || 'Document'}`,
    onBeforeGetContent: () => {
      setIsDownloading(true);
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsDownloading(false);
      Swal.fire("Success", "Quotation is ready to print / save as PDF!", "success");
    },
    onPrintError: (error) => {
      console.error('Error generating PDF:', error);
      setIsDownloading(false);
      Swal.fire("Error", "Failed to generate PDF!", "error");
    },
    pageStyle: `
      @page {
        size: A4 portrait;
        margin: 5mm 6mm;
      }
      @media print {
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
          box-sizing: border-box !important;
        }
        html, body {
          width: 100% !important;
          height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
        }
        .no-print {
          display: none !important;
        }
        .print-only {
          display: block !important;
        }
        .print-content {
          box-shadow: none !important;
          margin: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          min-height: auto !important;
          border: none !important;
          padding: 0 !important;
        }
        table {
          width: 100% !important;
          page-break-inside: auto;
        }
        tr {
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        thead {
          display: table-header-group !important;
        }
        tfoot {
          display: table-footer-group !important;
        }
        .avoid-break {
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        img {
          max-width: 100% !important;
          page-break-inside: avoid !important;
        }
      }
    `
  });

  const handleAddTerm = () => {
    setTermsAndConditions([...termsAndConditions, ""]);
  };

  const handleUpdateTerm = (index, value) => {
    const updated = [...termsAndConditions];
    updated[index] = value;
    setTermsAndConditions(updated);
  };

  const handleRemoveTerm = (index) => {
    setTermsAndConditions(termsAndConditions.filter((_, i) => i !== index));
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-slate-100 min-h-screen flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0e6231] mx-auto"></div>
          <p className="mt-4 text-slate-700 font-bold text-sm">Loading Quotation...</p>
        </div>
      </div>
    );
  }

  if (!enquiry) {
    return (
      <div className="p-6 bg-slate-100 min-h-screen flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
          <p className="text-slate-600 font-semibold">Enquiry not found</p>
          <button
            onClick={() => router.push("/enquiry/enquiry-list")}
            className="mt-4 px-5 py-2.5 bg-[#0e6231] text-white rounded-xl font-bold hover:bg-[#0b4d27] transition"
          >
            Back to List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-200 min-h-screen font-sans">
      {/* Top Action Toolbar */}
      <div className="max-w-5xl mx-auto mb-6 flex flex-wrap justify-between items-center bg-white p-4 rounded-2xl shadow-lg border border-slate-200 no-print">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl transition font-bold text-xs uppercase tracking-wider shadow"
        >
          <FaArrowLeft /> Back
        </button>
        <div className="flex gap-3">
          <button
            onClick={() => {
              if (isEditingTerms) {
                Swal.fire({
                  icon: "success",
                  title: "Quotation details saved!",
                  toast: true,
                  position: "top-end",
                  showConfirmButton: false,
                  timer: 2000
                });
              }
              setIsEditingTerms(!isEditingTerms);
            }}
            className="flex items-center gap-2 bg-[#ea580c] hover:bg-[#c2410c] text-white px-5 py-2.5 rounded-xl transition font-bold text-xs uppercase tracking-wider shadow"
          >
            {isEditingTerms ? <><FaSave /> Save Changes</> : <><FaEdit /> Edit Quotation / Terms</>}
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            className="flex items-center gap-2 bg-[#0e6231] hover:bg-[#0b4d27] text-white px-6 py-2.5 rounded-xl transition font-bold text-xs uppercase tracking-wider shadow disabled:opacity-50"
          >
            <FaPrint /> {isDownloading ? 'Preparing PDF...' : 'Print / Save PDF'}
          </button>
        </div>
      </div>

      {/* Printable Invoice & Quotation Container */}
      <div
        ref={brochureRef}
        className="shadow-2xl mx-auto print-content relative flex flex-col justify-between border-2 border-[#0e6231] p-5"
        style={{ width: '210mm', minHeight: '297mm', backgroundColor: '#ffffff', color: '#0f172a' }}
      >
        <style jsx>{`
          .print-only {
            display: none;
          }
          @media print {
            .print-only {
              display: block !important;
            }
            .print-content {
              box-shadow: none !important;
              margin: 0 !important;
              width: 100% !important;
              border: none !important;
            }
          }
        `}</style>

        <div>
          {/* Top Logo Theme Accent Bar */}
          <div className="flex h-2 mb-4 rounded-t overflow-hidden">
            <div className="bg-[#0e6231] w-3/4"></div>
            <div className="bg-[#ea580c] w-1/4"></div>
          </div>

          {/* Header Section */}
          <div className="flex justify-between items-center mb-5 pb-4 border-b border-gray-300">
            {/* Left: Official Full Brand Logo Image + Address */}
            <div className="max-w-[60%]">
              <img
                src="/images/logo.png"
                alt="MAHAVEER AGRO ENGINEERS"
                className="h-16 w-auto object-contain mb-1.5"
              />
              <p className="text-[11px] text-gray-700 font-medium leading-tight">
                {companyInfo.address}
              </p>
              <div className="flex items-center gap-3 text-[11px] font-semibold mt-1 text-gray-800">
                <span className="text-[#0e6231] font-bold">GSTIN: <span className="text-gray-900 font-black">{companyInfo.gst}</span></span>
              </div>
              <p className="text-[10px] text-gray-600 font-medium mt-0.5">
                Phone: {companyInfo.phone} &nbsp;|&nbsp; Email: {companyInfo.email}
              </p>
              <p className="text-[10px] text-gray-600 font-medium">
                Website: {companyInfo.website}
              </p>
            </div>

            {/* Right: Document Title & Aligned Metadata Box */}
            <div className="text-right flex flex-col items-end">
              <h2 className="text-2xl font-black text-[#0e6231] uppercase tracking-wider mb-2">
                QUOTATION
              </h2>
              <div className="text-xs space-y-1 font-semibold text-gray-800 bg-[#f8fafc] px-3.5 py-2 rounded-lg border border-gray-200 min-w-[230px]">
                <div className="flex justify-between gap-2">
                  <span className="text-gray-600">Quotation No.</span>
                  <span>: <strong className="text-[#ea580c]">{enquiry.enquiryNumber}</strong></span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-600">Quotation Date</span>
                  <span>: <strong>{new Date().toLocaleDateString('en-GB')}</strong></span>
                </div>
                <div className="flex justify-between gap-2 items-center">
                  <span className="text-gray-600">Validity</span>
                  <span>: {isEditingTerms ? (
                    <span className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        value={validityDays}
                        onChange={(e) => {
                          const val = e.target.value;
                          setValidityDays(val);
                          setTermsAndConditions(prev => prev.map(t =>
                            t.toLowerCase().includes("quotation validity")
                              ? `Quotation validity: ${val || 0} Days from the date of issue.`
                              : t
                          ));
                        }}
                        className="w-14 px-1 py-0.5 border border-gray-300 rounded text-xs font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#0e6231]"
                        min="1"
                      />
                      <span className="text-xs font-bold">Days</span>
                    </span>
                  ) : (
                    <strong className="text-gray-900">{validityDays} Days</strong>
                  )}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-600">Valid Until</span>
                  <span>: <strong className="text-[#0e6231]">{calculateValidUntil(validityDays)}</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Two Side-by-Side Cards: Bill To / Customer Details & Sales Executive Details */}
          <div className="grid grid-cols-12 gap-3 mb-4 avoid-break">
            {/* Left Card: Bill To / Customer Details */}
            <div className="col-span-7 rounded-sm border border-[#a7f3d0] overflow-hidden bg-white shadow-2xs">
              <div className="bg-[#e8f5e9] px-3 py-1.5 border-b border-[#a7f3d0]">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#065f46]">
                  BILL TO / CUSTOMER DETAILS
                </h3>
              </div>
              <div className="p-2.5 text-xs space-y-1">
                <div className="grid grid-cols-12">
                  <span className="col-span-3 font-semibold text-gray-700">Name</span>
                  <span className="col-span-1 text-center font-bold">:</span>
                  <span className="col-span-8 font-black text-slate-900">{enquiry.name?.toUpperCase()}</span>
                </div>
                <div className="grid grid-cols-12">
                  <span className="col-span-3 font-semibold text-gray-700">Address</span>
                  <span className="col-span-1 text-center font-bold">:</span>
                  <span className="col-span-8 text-gray-800 leading-tight">
                    {enquiry.address ? enquiry.address.toUpperCase() : '-'}
                    {enquiry.city ? `, ${enquiry.city.toUpperCase()}` : ''}
                    {enquiry.state ? `, ${enquiry.state.toUpperCase()}` : ''}
                    {enquiry.pincode ? ` - ${enquiry.pincode}` : ''}
                  </span>
                </div>
                <div className="grid grid-cols-12">
                  <span className="col-span-3 font-semibold text-gray-700">Mobile</span>
                  <span className="col-span-1 text-center font-bold">:</span>
                  <span className="col-span-8 font-bold text-gray-900">{enquiry.phone || '-'}</span>
                </div>
                <div className="grid grid-cols-12">
                  <span className="col-span-3 font-semibold text-gray-700">GSTIN</span>
                  <span className="col-span-1 text-center font-bold">:</span>
                  <span className="col-span-8 font-semibold text-gray-800">{enquiry.gstin || enquiry.customerGstin || '-'}</span>
                </div>
                {enquiry.email && (
                  <div className="grid grid-cols-12">
                    <span className="col-span-3 font-semibold text-gray-700">Email</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-8 font-semibold text-gray-800 truncate">{enquiry.email}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Card: Sales Executive Details */}
            <div className="col-span-5 rounded-sm border border-[#fed7aa] overflow-hidden bg-white shadow-2xs">
              <div className="bg-[#fff7ed] px-3 py-1.5 border-b border-[#fed7aa]">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#c2410c]">
                  SALES EXECUTIVE DETAILS
                </h3>
              </div>
              <div className="p-2.5 text-xs space-y-1">
                <div className="grid grid-cols-12">
                  <span className="col-span-5 font-semibold text-gray-700">Executive</span>
                  <span className="col-span-1 text-center font-bold">:</span>
                  <span className="col-span-6 font-bold text-slate-900">
                    {(enquiry.assignedTo?.name || (enquiry.createdBy?.firstName ? `${enquiry.createdBy.firstName} ${enquiry.createdBy.lastName || ''}`.trim() : enquiry.createdBy?.name) || 'Mahaveer Agro Team').toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-12">
                  <span className="col-span-5 font-semibold text-gray-700">Mobile No.</span>
                  <span className="col-span-1 text-center font-bold">:</span>
                  <span className="col-span-6 font-black text-[#ea580c]">
                    {enquiry.assignedTo?.phoneNumber || enquiry.assignedTo?.phone || enquiry.assignedTo?.mobile || enquiry.createdBy?.phoneNumber || enquiry.createdBy?.phone || enquiry.createdBy?.mobile || companyInfo.phone}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Product Items Table (Dynamic GST Rate Per Product) */}
          <div className="overflow-hidden border border-gray-400 mb-4 shadow-sm">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#0e6231] text-white text-[10px] font-bold uppercase tracking-wider">
                  <th className="p-2 text-center border-r border-[#0b4d27] w-10">SR NO</th>
                  <th className="p-2 text-center border-r border-[#0b4d27] w-16">IMAGE</th>
                  <th className="p-2 text-left border-r border-[#0b4d27]">PRODUCT NAME & DESCRIPTION</th>
                  <th className="p-2 text-center border-r border-[#0b4d27] w-14">QTY</th>
                  <th className="p-2 text-right border-r border-[#0b4d27] w-24">RATE</th>
                  <th className="p-2 text-center border-r border-[#0b4d27] w-16">GST RATE</th>
                  <th className="p-2 text-right border-r border-[#0b4d27] w-24">GST AMOUNT</th>
                  <th className="p-2 text-right w-24">TOTAL (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-300">
                {allItems.map((item, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? "bg-white" : "bg-[#f0fdf4]"}>
                    <td className="p-2 text-center font-medium border-r border-gray-300">{idx + 1}</td>
                    <td className="p-2 text-center border-r border-gray-300">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-10 object-cover rounded border border-gray-300 mx-auto"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-[9px] text-gray-400 font-bold mx-auto">
                          No Img
                        </div>
                      )}
                    </td>
                    <td className="p-2 border-r border-gray-300">
                      <div className="font-extrabold text-slate-900 text-xs">{item.name?.toUpperCase() || 'N/A'}</div>

                      {/* Description View & Edit */}
                      {(isEditingTerms || editingItemIdx === item.itemKey) ? (
                        <div className="mt-1 space-y-1 no-print">
                          <textarea
                            value={item.description}
                            onChange={(e) => handleUpdateDescription(item.itemKey, e.target.value)}
                            placeholder="Enter product description / specifications..."
                            rows={2}
                            className="w-full text-[10px] p-1.5 border border-emerald-400 focus:border-[#0e6231] rounded bg-emerald-50/50 text-gray-800 leading-tight focus:outline-none focus:ring-1 focus:ring-[#0e6231]"
                          />
                          <div className="flex items-center justify-between text-[9px]">
                            <button
                              type="button"
                              onClick={() => handleResetDescription(item.itemKey, item.defaultDescription)}
                              className="text-gray-500 hover:text-red-600 underline font-medium"
                              title="Restore original database description"
                            >
                              Reset to default
                            </button>
                            {editingItemIdx === item.itemKey && !isEditingTerms && (
                              <button
                                type="button"
                                onClick={() => setEditingItemIdx(null)}
                                className="px-2 py-0.5 bg-[#0e6231] hover:bg-[#0b4d27] text-white rounded text-[9px] font-bold"
                              >
                                Done
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        item.description ? (
                          <div className="group relative">
                            <p className="text-[10px] text-gray-600 font-normal leading-tight mt-0.5 max-w-[340px] whitespace-pre-wrap break-words">
                              {item.description}
                              <button
                                type="button"
                                onClick={() => setEditingItemIdx(item.itemKey)}
                                className="no-print inline-flex items-center ml-1.5 text-gray-400 hover:text-[#0e6231] transition-colors"
                                title="Click to edit description"
                              >
                                <FaEdit className="w-2.5 h-2.5 inline" />
                              </button>
                            </p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingItemIdx(item.itemKey)}
                            className="no-print block text-[9px] text-[#0e6231] hover:underline mt-0.5 font-semibold"
                          >
                            + Add Description
                          </button>
                        )
                      )}

                      {/* Print only description: displayed cleanly in PDF/Print even if edit mode was open on screen */}
                      {(isEditingTerms || editingItemIdx === item.itemKey) && item.description && (
                        <p className="print-only text-[10px] text-gray-600 font-normal leading-tight mt-0.5 whitespace-pre-wrap break-words">
                          {item.description}
                        </p>
                      )}

                      <div className="text-[10px] font-semibold text-[#0e6231] mt-0.5">HSN Code: {item.hsn}</div>
                    </td>
                    <td className="p-2 text-center font-bold border-r border-gray-300">{item.qty.toFixed(2)} PCS</td>
                    <td className="p-2 text-right font-medium border-r border-gray-300">{item.unitRate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-2 text-center font-bold border-r border-gray-300 text-[#ea580c]">
                      {item.gstRate.toFixed(2)}%
                    </td>
                    <td className="p-2 text-right font-medium border-r border-gray-300">{item.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-2 text-right font-bold text-[#0e6231]">{item.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
              {/* Summary Total Row */}
              <tfoot>
                <tr className="bg-emerald-50 border-t-2 border-[#0e6231] font-bold text-[10px]">
                  <td colSpan="3" className="p-2 text-left border-r border-emerald-200 font-black text-[#0e6231]">TOTAL SUMMARY</td>
                  <td className="p-2 text-center border-r border-emerald-200 font-black text-slate-900">{totalQty.toFixed(2)}</td>
                  <td className="p-2 text-right border-r border-emerald-200 font-black text-slate-900">{grandTaxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-2 text-center border-r border-emerald-200 font-black text-[#ea580c]">-</td>
                  <td className="p-2 text-right border-r border-emerald-200 font-black text-slate-900">{grandTotalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-2 text-right font-black text-[#0e6231]">{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* GST TAX SUMMARY TABLE (Placed directly after Product Table) */}
          <div className="overflow-hidden border border-[#a7f3d0] rounded-sm mb-4 shadow-2xs avoid-break">
            <div className="bg-[#e8f5e9] px-3 py-1.5 border-b border-[#a7f3d0] flex items-center justify-between">
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#065f46] flex items-center gap-1">
                <FaPercent className="text-[#0e6231]" /> GST TAX SUMMARY
              </h3>
              <span className="text-[10px] font-bold text-[#0e6231]">GSTIN: {companyInfo.gst}</span>
            </div>
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr className="bg-emerald-100/70 text-[#065f46] font-bold text-center border-b border-[#a7f3d0]">
                  <th className="p-1.5 border-r border-[#a7f3d0]">HSN/SAC</th>
                  <th className="p-1.5 border-r border-[#a7f3d0]">TAXABLE VALUE (₹)</th>
                  <th className="p-1.5 border-r border-[#a7f3d0]">CGST RATE</th>
                  <th className="p-1.5 border-r border-[#a7f3d0]">CGST AMOUNT (₹)</th>
                  <th className="p-1.5 border-r border-[#a7f3d0]">SGST RATE</th>
                  <th className="p-1.5 border-r border-[#a7f3d0]">SGST AMOUNT (₹)</th>
                  <th className="p-1.5">TOTAL TAX (₹)</th>
                </tr>
              </thead>
              <tbody>
                {gstSummaryList.map((row, idx) => (
                  <tr key={idx} className="text-center font-medium bg-white border-b border-gray-100">
                    <td className="p-1.5 border-r border-gray-200">{row.hsn}</td>
                    <td className="p-1.5 border-r border-gray-200 font-semibold">{row.taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-1.5 border-r border-gray-200">{row.cgstPercent}</td>
                    <td className="p-1.5 border-r border-gray-200">{row.cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-1.5 border-r border-gray-200">{row.sgstPercent}</td>
                    <td className="p-1.5 border-r border-gray-200">{row.sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="p-1.5 font-bold text-[#0e6231]">{row.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#e8f5e9] font-black text-[#065f46] text-center border-t border-[#a7f3d0]">
                  <td className="p-1.5 border-r border-[#a7f3d0]">TOTAL SUMMARY</td>
                  <td className="p-1.5 border-r border-[#a7f3d0]">{grandTaxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-1.5 border-r border-[#a7f3d0]">-</td>
                  <td className="p-1.5 border-r border-[#a7f3d0]">{grandCgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-1.5 border-r border-[#a7f3d0]">-</td>
                  <td className="p-1.5 border-r border-[#a7f3d0]">{grandSgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td className="p-1.5 text-[#0e6231]">{grandTotalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Two Side-by-Side Cards (Bank Details & Amount Details) */}
          <div className="grid grid-cols-12 gap-3 mb-5 avoid-break">
            {/* Left Card: Bank Details & Amount in Words */}
            <div className="col-span-7 rounded-sm border border-[#a7f3d0] overflow-hidden bg-white shadow-2xs flex flex-col justify-between">
              <div>
                <div className="bg-[#e8f5e9] px-3 py-1.5 border-b border-[#a7f3d0] flex items-center justify-between">
                  <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#065f46]">
                    BANK DETAILS
                  </h3>
                  <span className="text-[10px] font-bold text-[#0e6231]">UPI / RTGS / NEFT</span>
                </div>
                <div className="p-2.5 text-xs space-y-1">
                  <div className="grid grid-cols-12 mb-1.5">
                    <span className="col-span-4 font-bold text-gray-800">Total in Words</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-7 font-black text-[#0e6231] uppercase leading-tight">
                      {numberToWordsRupees(grandTotal)}
                    </span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 font-semibold text-gray-700">Bank Name</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-7 font-semibold text-gray-800">{companyInfo.paymentMethod.bankName}</span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 font-semibold text-gray-700">A/C No.</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-7 font-black text-slate-900">{companyInfo.paymentMethod.accountNo}</span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 font-semibold text-gray-700">Account Name</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-7 font-semibold text-gray-800">{companyInfo.paymentMethod.accountName}</span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 font-semibold text-gray-700">IFSC Code</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-7 font-bold text-[#ea580c]">{companyInfo.paymentMethod.ifsc}</span>
                  </div>
                  <div className="grid grid-cols-12">
                    <span className="col-span-4 font-semibold text-gray-700">Branch</span>
                    <span className="col-span-1 text-center font-bold">:</span>
                    <span className="col-span-7 font-medium text-gray-800">{companyInfo.paymentMethod.branchName}</span>
                  </div>
                </div>
              </div>

              {/* QR Code inside Bank Details */}
              <div className="p-2 border-t border-emerald-200 bg-[#f0fdf4] flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[#065f46] font-extrabold">
                    Scan QR code for instant UPI payment
                  </div>
                  <div className="text-[9px] text-emerald-700 font-medium mt-0.5">
                    Google Pay • PhonePe • Paytm • BHIM UPI
                  </div>
                </div>
                <div className="bg-white p-1 rounded border border-emerald-400 shadow-2xs flex items-center justify-center">
                  <Image
                    src="/images/paymet-qrcode.png"
                    alt="payment-qrcode"
                    width={55}
                    height={55}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Right Card: Amount Details */}
            <div className="col-span-5 rounded-sm border border-[#fef08a] overflow-hidden bg-white shadow-2xs flex flex-col justify-between">
              <div>
                <div className="bg-[#fffbe6] px-3 py-1.5 border-b border-[#fef08a]">
                  <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#b45309]">
                    AMOUNT DETAILS
                  </h3>
                </div>
                <div className="p-2.5 text-xs space-y-1.5 font-medium">
                  <div className="flex justify-between items-center text-gray-700">
                    <span>Subtotal / Base Price</span>
                    <span className="font-semibold text-gray-900">₹ {totalBaseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between items-center text-emerald-700 font-semibold">
                    <span>Discount Amount (-)</span>
                    <span className="font-bold text-emerald-700">- ₹ {totalDiscountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between items-center text-gray-700">
                    <span>Taxable Amount</span>
                    <span className="font-semibold text-gray-900">₹ {grandTaxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between items-center text-gray-700">
                    <span>Total GST Amount</span>
                    <span className="font-semibold text-gray-900">₹ {grandTotalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between items-center pt-1 border-t border-gray-200 font-bold text-gray-900">
                    <span>Grand Total</span>
                    <span>₹ {grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between items-center text-[#ea580c] font-bold">
                    <span>Advance Received (-)</span>
                    <span>- ₹ {calculateAdvance().toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              {/* BALANCE REMAINING HIGHLIGHT BANNER */}
              <div className="p-2.5 bg-[#0e6231] text-white flex justify-between items-center gap-2 mt-2">
                <span className="font-black text-xs uppercase tracking-wider whitespace-nowrap">
                  BALANCE REMAINING
                </span>
                <span className="font-black text-base text-[#fef08a] whitespace-nowrap">
                  ₹ {calculateRemaining().toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>



          {/* GST DECLARATION SECTION */}
          <div className="rounded-sm border border-[#a7f3d0] overflow-hidden bg-white mb-4 shadow-2xs avoid-break">
            <div className="bg-[#e8f5e9] px-3 py-1.5 border-b border-[#a7f3d0] flex items-center justify-between">
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#065f46] flex items-center gap-1.5">
                <FaShieldAlt className="text-[#0e6231]" /> GST DECLARATION & CERTIFICATE
              </h3>
              <span className="text-[10px] font-bold text-[#0e6231]">GSTIN: {companyInfo.gst} </span>
            </div>
            <div className="p-2.5 text-[11px] text-gray-800 space-y-1">
              <p className="font-medium leading-relaxed">
                We declare that this quotation shows the actual price of the goods described and that all particulars are true and correct. Prices include applicable GST unless specified otherwise. Goods once sold will not be taken back.
              </p>
              <p className="text-[10px] text-gray-500 font-bold italic">
                * All disputes subject to CHOMU / JAIPUR Jurisdiction.
              </p>
            </div>
          </div>

          {/* Terms and Conditions Section */}
          <div className="rounded-sm border border-[#a7f3d0] overflow-hidden bg-white mb-4 shadow-2xs avoid-break">
            <div className="bg-[#e8f5e9] px-3 py-1 border-b border-[#a7f3d0] flex items-center justify-between">
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#065f46] flex items-center gap-1.5">
                <FaFileContract className="text-[#0e6231]" /> TERMS AND CONDITIONS
              </h3>
            </div>
            <div className="p-2.5 text-[11px] text-gray-800">
              {isEditingTerms ? (
                <div className="space-y-1.5">
                  {termsAndConditions.map((term, index) => (
                    <div key={index} className="flex gap-2">
                      <span className="text-xs font-bold text-gray-500">{index + 1}.</span>
                      <input
                        type="text"
                        value={term}
                        onChange={(e) => handleUpdateTerm(index, e.target.value)}
                        className="flex-1 rounded px-2 py-0.5 text-xs border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#0e6231]"
                      />
                      <button
                        onClick={() => handleRemoveTerm(index)}
                        className="text-red-500 hover:text-red-700 px-2 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={handleAddTerm}
                    className="text-[#0e6231] hover:text-[#0b4d27] text-xs font-bold mt-1"
                  >
                    + Add Term
                  </button>
                </div>
              ) : (
                <div className="space-y-0.5 leading-relaxed font-semibold text-slate-800">
                  {termsAndConditions.map((term, index) => (
                    <p key={index}>{term}</p>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Declaration & Signature Box */}
          <div className="rounded-sm border border-gray-400 p-3 bg-white mb-3 grid grid-cols-12 gap-3 text-[11px] avoid-break">
            <div className="col-span-8 space-y-1 text-gray-700">
              <p className="font-black text-[#0e6231]">(E & O.E.)</p>
              <p className="font-medium text-slate-800">
                Certified that the particulars given above are true and correct.
              </p>
            </div>

            <div className="col-span-4 flex flex-col justify-between items-end text-right">
              <p className="font-bold text-gray-900">For {companyInfo.name}</p>
              <div className="flex flex-col items-center">
                <img
                  src="/images/authorised-seal.png"
                  alt="Authorised Seal"
                  className="h-24 w-auto object-contain my-1"
                />
                <p className="font-bold text-gray-900 border-t border-gray-400 pt-0.5 px-4">
                  Authorised Signatory
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Accent Bar */}
        <div>
          <div className="text-center text-[11px] font-bold italic text-slate-700 py-1">
            Thank you for your business!
          </div>
          <div className="flex gap-2">
            <div className="h-2 bg-[#0e6231] flex-1 rounded-sm"></div>
            <div className="h-2 bg-[#ea580c] w-24 rounded-sm"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
