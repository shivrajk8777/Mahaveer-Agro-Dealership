"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import { FaDownload, FaArrowLeft, FaEdit, FaSave, FaPrint } from "react-icons/fa";
import { useReactToPrint } from "react-to-print";

export default function BrochurePage() {
  const router = useRouter();
  const params = useParams();
  const brochureRef = useRef(null);
  
  const [enquiry, setEnquiry] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isEditingTerms, setIsEditingTerms] = useState(false);
  
  const [termsAndConditions, setTermsAndConditions] = useState([
    "Including Packing and All Prices Are Ex-Factory.",
    "Payments In 100% Advance Only.",
    "If Require Technician for Installation / Maintenance Blade Sharpening/ To and FRO Expenses as Per Actual, Per Day Technician Charge.",
    "All Machines \"Chaff Cutter\" & Agriculturer Machines GST @ 5% Is Including.",
    "Delivery as Per Proforma Invoice, And Stock Machines Will Take At Least 4 To 5 Days to Dispatch."
  ]);

  const [companyInfo] = useState({
    name: "MAHAVEER AGRO ENGINEERS",
    tagline: "Manufacturer & Exporter",
    gst: "08AIOPJ6531D1Z9",
    website: "www.mahaveeragroexports.com",
    phone: "+91 8605197666",
    aadhar: "3646 0009 6499",
    paymentMethod: {
      accountNo: "920300348477777",
      accountName: "MAHAVEER AGRO ENGINEERS",
      branchName: "Chomu, Jaipur, Rajasthan",
      ifsc: "UTIB0003458",
      bankName: "Axis Bank Ltd"
    }
  });

  useEffect(() => {
    fetchEnquiry();
  }, [params.id]);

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
    if (!enquiry?.products) return 0;
    return enquiry.products.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0);
  };

  const calculateAdvance = () => {
    return calculateTotal() * 0.30; // 30% advance
  };

  const calculateRemaining = () => {
    return calculateTotal() - calculateAdvance();
  };

  const handleDownloadPDF = useReactToPrint({
    contentRef: brochureRef,
    documentTitle: `Quotation_${enquiry?.enquiryNumber || 'Document'}`,
    onBeforeGetContent: () => {
      setIsDownloading(true);
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsDownloading(false);
      Swal.fire("Success", "Brochure is ready to save as PDF!", "success");
    },
    onPrintError: (error) => {
      console.error('Error generating PDF:', error);
      setIsDownloading(false);
      Swal.fire("Error", "Failed to generate PDF!", "error");
    },
    pageStyle: `
      @page {
        size: A4;
        margin: 0;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
          color-adjust: exact;
        }
        .no-print {
          display: none !important;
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
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading brochure...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!enquiry) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-gray-600">Enquiry not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      {/* Action Buttons */}
      <div className="mb-6 flex justify-between items-center no-print">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition"
        >
          <FaArrowLeft /> Back
        </button>
        <div className="flex gap-3">
          <button
            onClick={() => setIsEditingTerms(!isEditingTerms)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
          >
            {isEditingTerms ? <><FaSave /> Save Terms</> : <><FaEdit /> Edit Terms</>}
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-50"
          >
            <FaPrint /> {isDownloading ? 'Preparing...' : 'Print / Save as PDF'}
          </button>
        </div>
      </div>

      {/* Brochure Content */}
      <div ref={brochureRef} className="shadow-2xl mx-auto print-content" style={{ width: '210mm', minHeight: '297mm', backgroundColor: '#ffffff' }}>
        <style jsx>{`
          @media print {
            .print-content {
              box-shadow: none !important;
              margin: 0 !important;
            }
          }
        `}</style>
        {/* Header */}
        <div className="p-6" style={{ backgroundColor: '#000000', color: '#ffffff' }}>
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="px-3 py-1 text-sm font-bold" style={{ backgroundColor: '#f97316' }}>
                  {companyInfo.tagline}
                </div>
              </div>
              <h1 className="text-3xl font-bold">{companyInfo.name}</h1>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">GSTIN: {companyInfo.gst}</p>
              <p>{companyInfo.website}</p>
            </div>
          </div>
        </div>

        {/* Quotation Title */}
        <div className="p-4" style={{ backgroundColor: '#ffffff', borderBottom: '4px solid #f97316' }}>
          <div className="flex items-center">
            <h2 className="text-2xl font-bold" style={{ color: '#1f2937' }}>QUOTATION</h2>
            <div className="ml-auto w-0 h-0" style={{ backgroundColor: '#f97316', borderTop: '40px solid transparent', borderLeft: '60px solid #f97316', borderBottom: '40px solid transparent' }}></div>
          </div>
        </div>

        {/* Date and Customer Details */}
        <div className="p-6">
          <div className="mb-6">
            <p className="text-sm"><strong>DATE:</strong> {new Date().toLocaleDateString('en-GB')}</p>
            <p className="text-sm"><strong>ENQUIRY NO:</strong> {enquiry.enquiryNumber}</p>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* Customer Details */}
            <div>
              <h3 className="font-bold mb-3 text-sm" style={{ color: '#f97316' }}>CUSTOMER DETAILS</h3>
              <div className="text-sm space-y-1">
                <p className="font-semibold">{enquiry.name?.toUpperCase()}</p>
                {enquiry.address && <p>ADDRESS: {enquiry.address?.toUpperCase()}</p>}
                {enquiry.city && enquiry.state && enquiry.pincode && (
                  <p>{enquiry.city?.toUpperCase()}, {enquiry.state?.toUpperCase()} - {enquiry.pincode}</p>
                )}
                <p>CONTACT NO.: {enquiry.phone}</p>
                {enquiry.email && <p>EMAIL: {enquiry.email}</p>}
              </div>
            </div>

            {/* Payment Method */}
            <div className="p-4" style={{ border: '2px solid #d1d5db' }}>
              <h3 className="font-bold mb-2 text-sm">Payment Method</h3>
              <div className="text-xs space-y-1">
                <p><strong>Account No:</strong> {companyInfo.paymentMethod.accountNo}</p>
                <p><strong>Account Name:</strong> {companyInfo.paymentMethod.accountName}</p>
                <p><strong>Branch Name:</strong> {companyInfo.paymentMethod.branchName}</p>
                <p><strong>Ifsc code:</strong> {companyInfo.paymentMethod.ifsc}</p>
                <p><strong>Bank Name:</strong> {companyInfo.paymentMethod.bankName}</p>
              </div>
            </div>
          </div>

          {/* Products Table */}
          <table className="w-full border-collapse mb-6">
            <thead>
              <tr style={{ backgroundColor: '#1f2937', color: '#ffffff' }}>
                <th className="p-3 text-left text-sm" style={{ border: '1px solid #9ca3af' }}>NO.</th>
                <th className="p-3 text-left text-sm" style={{ border: '1px solid #9ca3af' }}>IMAGE</th>
                <th className="p-3 text-left text-sm" style={{ border: '1px solid #9ca3af' }}>PRODUCT DESCRIPTION</th>
                <th className="p-3 text-center text-sm" style={{ border: '1px solid #9ca3af' }}>QTY</th>
                <th className="p-3 text-right text-sm" style={{ border: '1px solid #9ca3af' }}>PRICE</th>
                <th className="p-3 text-right text-sm" style={{ border: '1px solid #9ca3af' }}>TOTAL</th>
              </tr>
            </thead>
            <tbody>
              {enquiry.products?.map((item, index) => (
                <tr key={index}>
                  <td className="p-3 text-sm align-middle" style={{ border: '1px solid #9ca3af' }}>{index + 1}</td>
                  <td className="p-2 align-middle" style={{ border: '1px solid #9ca3af' }}>
                    {item.product?.image ? (
                      <img 
                        src={item.product.image} 
                        alt={item.product?.name || 'Product'}
                        className="w-20 h-20 object-cover rounded"
                        crossOrigin="anonymous"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded flex items-center justify-center text-xs" style={{ backgroundColor: '#e5e7eb', color: '#6b7280' }}>
                        No Image
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-sm font-semibold align-middle" style={{ border: '1px solid #9ca3af' }}>
                    {item.product?.name?.toUpperCase() || 'N/A'}
                  </td>
                  <td className="p-3 text-center text-sm align-middle" style={{ border: '1px solid #9ca3af' }}>
                    {item.quantity || 1} Nos.
                  </td>
                  <td className="p-3 text-right text-sm align-middle" style={{ border: '1px solid #9ca3af' }}>
                    {item.finalPrice?.toLocaleString('en-IN')}/-
                  </td>
                  <td className="p-3 text-right text-sm align-middle" style={{ border: '1px solid #9ca3af' }}>
                    {((item.finalPrice || 0) * (item.quantity || 1)).toLocaleString('en-IN')}/-
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Terms & Conditions */}
          <div className="mb-6">
            <h3 className="font-bold mb-3 text-sm">TERMS & CONDITIONS</h3>
            {isEditingTerms ? (
              <div className="space-y-2">
                {termsAndConditions.map((term, index) => (
                  <div key={index} className="flex gap-2">
                    <span className="text-sm mt-2">{index + 1}.</span>
                    <input
                      type="text"
                      value={term}
                      onChange={(e) => handleUpdateTerm(index, e.target.value)}
                      className="flex-1 rounded px-2 py-1 text-sm"
                      style={{ border: '1px solid #d1d5db' }}
                    />
                    <button
                      onClick={() => handleRemoveTerm(index)}
                      className="text-red-500 hover:text-red-700 px-2"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  onClick={handleAddTerm}
                  className="text-blue-500 hover:text-blue-700 text-sm"
                >
                  + Add Term
                </button>
              </div>
            ) : (
              <ol className="list-decimal list-inside space-y-1 text-sm">
                {termsAndConditions.map((term, index) => (
                  <li key={index}>{term}</li>
                ))}
              </ol>
            )}
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2 text-sm">
              <div className="flex justify-between border-t pt-2">
                <span className="font-semibold">TOTAL:</span>
                <span className="font-semibold">{calculateTotal().toLocaleString('en-IN')}/-</span>
              </div>
              <div className="flex justify-between">
                <span>ADVANCE RECEIVE:</span>
                <span>{calculateAdvance().toLocaleString('en-IN')}/-</span>
              </div>
              <div className="flex justify-between p-2" style={{ backgroundColor: '#1f2937', color: '#ffffff' }}>
                <span className="font-bold">REMAINING:</span>
                <span className="font-bold">{calculateRemaining().toLocaleString('en-IN')}/-</span>
              </div>
            </div>
          </div>

          {/* Thank You */}
          <div className="text-center mt-8 mb-4">
            <p className="font-bold text-sm">THANK YOU FOR YOUR BUSINESS</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 mt-auto" style={{ backgroundColor: '#000000', color: '#ffffff' }}>
          <div className="text-center text-xs">
            <p className="font-bold">{companyInfo.name}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
