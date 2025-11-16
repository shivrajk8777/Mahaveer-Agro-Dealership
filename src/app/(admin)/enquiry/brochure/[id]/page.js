"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Swal from "sweetalert2";
import { FaDownload, FaArrowLeft, FaEdit, FaSave, FaPrint } from "react-icons/fa";
import { useReactToPrint } from "react-to-print";
import Image from 'next/image'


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
      accountName: "Mahaveer Agro Engineers",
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

  const calculateSubtotal = () => {
    const productsSubtotal = enquiry?.products?.reduce((sum, p) => sum + ((p.basePrice || 0) * (p.quantity || 1)), 0) || 0;
    const sparesSubtotal = enquiry?.spares?.reduce((sum, s) => sum + ((s.basePrice || 0) * (s.quantity || 1)), 0) || 0;
    return productsSubtotal + sparesSubtotal;
  };

  const calculateTotalDiscount = () => {
    const productsDiscount = enquiry?.products?.reduce((sum, p) => sum + ((p.discountAmount || 0) * (p.quantity || 1)), 0) || 0;
    const sparesDiscount = enquiry?.spares?.reduce((sum, s) => sum + ((s.discountAmount || 0) * (s.quantity || 1)), 0) || 0;
    return productsDiscount + sparesDiscount;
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

  const handleDownloadPDF = useReactToPrint({
    contentRef: brochureRef,
    documentTitle: `Quotation_${enquiry?.enquiryNumber || 'Document'}`,
    onBeforeGetContent: () => {
      setIsDownloading(true);
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsDownloading(false);
      Swal.fire("Success", "Quotation is ready to save as PDF!", "success");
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
            <p className="mt-4 text-gray-600">Loading Quotation...</p>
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
        <div className="p-0">
          <Image
            src="/images/svg/quotation-header.svg"
            alt="quotation-header"
            width={500}
            height={300}
            className="w-full"
          />
        
        </div>

  

        {/* Date and Customer Details */}
        <div className="p-6">
          <div className="mb-6 flex justify-between items-center">
            <p className="text-sm">
              <strong>DATE:</strong> {new Date().toLocaleDateString('en-GB')}
            </p>
            <p className="text-sm">
              <strong>ENQUIRY NO:</strong> {enquiry.enquiryNumber}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* Customer Details */}
            <div className="font-bold">
              <h3 className="font-bold mb-3 text-sm" style={{ color: '#f97316' }}>Customer Details</h3>
              <div className="text-sm space-y-1 text-[12px]">
                <p className="font-semibold"><strong>{enquiry.name?.toUpperCase()}</strong></p>
                {enquiry.address && <p><strong>ADDRESS: {enquiry.address?.toUpperCase()}</strong></p>}
                {enquiry.city && enquiry.state && enquiry.pincode && (
                  <p><strong>{enquiry.city?.toUpperCase()}, {enquiry.state?.toUpperCase()} - {enquiry.pincode} </strong></p>
                )}
                <p><strong>CONTACT NO.: {enquiry.phone}</strong></p>
                {/* {enquiry.email && <p>EMAIL: {enquiry.email}</p>} */}
              </div>
            </div>

            {/* Payment Method */}
            <div className="p-0 flex items-start gap-4">
              {/* Left side - QR code image */}
              <div className="flex-shrink-0">
                <Image
                  src="/images/paymet-qrcode.png"
                  alt="payment-qrcode"
                  width={80}
                  height={150}
                  className="rounded-md mt-2"
                />
              </div>

              {/* Right side - Payment details */}
              <div>
                <h3 className="font-bold mb-2 text-sm" style={{ color: '#f97316' }}>Payment Method</h3>
                <div className="text-xs space-y-1 font-bold text-[12px]">
                  <h6><strong>Account No: {companyInfo.paymentMethod.accountNo}</strong></h6>
                  <h6><strong>AC Name: {companyInfo.paymentMethod.accountName}</strong></h6>
                  <h6><strong>Branch Name: {companyInfo.paymentMethod.branchName}</strong></h6>
                  <h6><strong>IFSC Code: {companyInfo.paymentMethod.ifsc}</strong></h6>
                  <h6><strong>Bank Name: {companyInfo.paymentMethod.bankName}</strong></h6>
                </div>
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
                <tr key={`product-${index}`}>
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
                    {item.discountAmount > 0 && (
                      <div className="text-xs text-red-600 mt-1">
                        Discount: -{item.discountAmount?.toLocaleString('en-IN')}/- ({item.discountPercent}%)
                      </div>
                    )}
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
              {enquiry.spares?.map((item, index) => (
                <tr key={`spare-${index}`}>
                  <td className="p-3 text-sm align-middle" style={{ border: '1px solid #9ca3af' }}>{(enquiry.products?.length || 0) + index + 1}</td>
                  <td className="p-2 align-middle" style={{ border: '1px solid #9ca3af' }}>
                    {item.spare?.image ? (
                      <img
                        src={item.spare.image}
                        alt={item.spare?.name || 'Spare'}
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
                    {item.spare?.name?.toUpperCase() || 'N/A'}
                    <div className="text-xs text-gray-600 mt-1">Code: {item.spare?.spareCode || 'N/A'}</div>
                    {item.discountAmount > 0 && (
                      <div className="text-xs text-red-600 mt-1">
                        Discount: -{item.discountAmount?.toLocaleString('en-IN')}/- ({item.discountPercent}%)
                      </div>
                    )}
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
                <span className="font-semibold">SUBTOTAL:</span>
                <span className="font-semibold">{calculateSubtotal().toLocaleString('en-IN')}/-</span>
              </div>
              {calculateTotalDiscount() > 0 && (
                <div className="flex justify-between" style={{ color: '#dc2626' }}>
                  <span className="font-semibold">DISCOUNT:</span>
                  <span className="font-semibold">-{calculateTotalDiscount().toLocaleString('en-IN')}/-</span>
                </div>
              )}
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
          <div className="text-right mt-8 mb-4">
            <p className="font-bold text-sm">THANK YOU FOR YOUR BUSINESS</p>
          </div>
        </div>

        {/* Footer */}
        <div className=" w-full">
          <Image
            src="/images/svg/quotation-footer.svg"
            alt="quotation-footer"
            width={500}
            height={300}
            className="w-full h-auto bottom-0  "
          />
        </div>

      </div>
    </div>
  );
}
