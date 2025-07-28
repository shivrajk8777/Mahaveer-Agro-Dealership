"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";
import { jsPDF } from "jspdf";
import Image from 'next/image';


const dealership = {
  fullName: "Shivraj Khinchi",
  email: "shivraj@example.com",
  mobile: "9876543210",
  country: "India",
  state: "Rajasthan",
  city: "Jaipur",
  pincode: "302001",
  address: "123 Mahaveer Street, Jaipur",
  applyAs: "Dealer",
  companyName: "Mahaveer Agro Engineers",
  gstNumber: "29ABCDE1234F1Z5",
  panNumber: "ABCDE1234F",
  aadharNumber: "1234 5678 9012",
  documents: [
    { label: "Aadhar Card", file: "aadhar.jpg" },
    { label: "PAN Card", file: "pan.jpg" },
    { label: "GST Certificate", file: "gst.pdf" },
    { label: "Shop Image", file: "shop.jpg" },
  ],
};

export default function DealershipDetailsView() {
  const [previewFile, setPreviewFile] = useState(null);
  const [certificateURL, setCertificateURL] = useState(null);

  const handlePreview = (file) => setPreviewFile(file);
  const closePreview = () => setPreviewFile(null);
  const closeCertificate = () => setCertificateURL(null);

  const handleVerify = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(30, 30, 120);
    doc.text("Mahaveer Agro Engineers", 105, 20, { align: "center" });
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text("123 Mahaveer Street, Jaipur, Rajasthan - 302001, India", 105, 27, { align: "center" });
    doc.text("Email: support@mahaveeragro.com | Phone: +91-9876543210", 105, 33, { align: "center" });
    doc.setDrawColor(100);
    doc.setLineWidth(0.5);
    doc.line(15, 37, 195, 37);

    doc.setTextColor(220, 220, 220);
    doc.setFontSize(80);
    doc.setFont("helvetica", "bold");
    doc.text("M R", 105, 150, { align: "center", angle: 45 });

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("times", "normal");

    let y = 50;
    const lines = [
      `Date: ${new Date().toLocaleDateString()}`,
      ``,
      `To,`,
      `${dealership.fullName},`,
      `${dealership.address},`,
      `${dealership.city}, ${dealership.state}, ${dealership.pincode}`,
      ``,
      `Subject: Dealership Verification Confirmation`,
      ``,
      `Dear ${dealership.fullName},`,
      ``,
      `We are pleased to inform you that your application for a dealership with`,
      `Mahaveer Agro Engineers has been successfully verified. Based on your`,
      `submitted details and supporting documents, you are now officially recognized`,
      `as a verified ${dealership.applyAs} partner.`,
      ``,
      `Company / Shop Name: ${dealership.companyName}`,
      `GST Number: ${dealership.gstNumber}`,
      `PAN Number: ${dealership.panNumber}`,
      `Aadhar Number: ${dealership.aadharNumber}`,
      ``,
      `Thank you for partnering with us. We look forward to a successful collaboration.`,
      ``,
      `Sincerely,`,
      ``,
      `Authorized Signatory`,
    ];

    lines.forEach((line) => {
      doc.text(line, 20, y);
      y += 7;
    });

    doc.line(130, y - 10, 190, y - 10);
    const pdfBlob = doc.output("blob");
    const blobURL = URL.createObjectURL(pdfBlob);
    setCertificateURL(blobURL);
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto bg-white shadow-xl rounded-2xl p-8 space-y-12">
        <div>
          <h1 className="text-2xl font-extrabold text-indigo-700">Dealership Details</h1>
          <p className="text-sm text-gray-500 mt-1">Submitted dealership registration</p>
        </div>

        <section className="bg-white border border-indigo-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-indigo-100 text-indigo-700 p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 15c2.137 0 4.15.498 5.879 1.379M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h2 className="text-1xl font-bold text-indigo-700 tracking-wide">Personal Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              { label: "Full Name", value: dealership.fullName },
              { label: "Email", value: dealership.email },
              { label: "Mobile Number", value: dealership.mobile },
              { label: "Apply As", value: dealership.applyAs },
              { label: "Country", value: dealership.country },
              { label: "State", value: dealership.state },
              { label: "City", value: dealership.city },
              { label: "Pincode", value: dealership.pincode },
              { label: "Address", value: dealership.address, span: true },
            ].map((detail, idx) => (
              <div key={idx} className={`${detail.span ? "sm:col-span-2" : ""}`}>
                <div className="p-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 transition border border-indigo-200">
                  <label className="block text-sm font-semibold text-indigo-600 mb-1">{detail.label}</label>
                  <p className="text-gray-800 text-base font-medium">{detail.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>


        <section className="bg-white border border-indigo-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-indigo-100 text-indigo-700 p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h18M3 12h18M3 17h18" />
              </svg>
            </div>
            <h2 className="text-1xl font-bold text-indigo-700 tracking-wide">Business Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {[
              { label: "Company / Shop Name", value: dealership.companyName },
              { label: "GST Number", value: dealership.gstNumber },
              { label: "PAN Card Number", value: dealership.panNumber },
              { label: "Aadhar Card Number", value: dealership.aadharNumber },
            ].map((detail, idx) => (
              <div key={idx} className="col-span-1">
                <div className="p-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 transition border border-indigo-200">
                  <label className="block text-sm font-semibold text-indigo-600 mb-1">{detail.label}</label>
                  <p className="text-gray-800 text-base font-medium">{detail.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-indigo-100 p-8 rounded-3xl shadow-lg transition hover:shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="bg-indigo-100 text-indigo-700 p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4a1 1 0 011-1h8a1 1 0 011 1v12M7 16l-2 2m0 0l2 2m-2-2h12" />
              </svg>
            </div>
            <h2 className="text-1xl font-bold text-indigo-700 tracking-wide">Uploaded Documents</h2>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            {dealership.documents.map((doc, idx) => {
              const isImage = /\.(jpg|jpeg|png|gif)$/i.test(doc.file);
              const fileUrl = `/uploads/${doc.file}`;

              return (
                <div
                  key={idx}
                  onClick={() => handlePreview({ ...doc, url: fileUrl })}
                  className="cursor-pointer bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl p-4 shadow-md transition flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-indigo-700">{doc.label}</h3>
                    <span className="text-xs text-gray-500">{isImage ? "Image" : "PDF"}</span>
                  </div>

                  <div className="relative w-full h-40 overflow-hidden rounded-md border bg-white">
                    {isImage ? (
                      <Image
                      fill
                        src={fileUrl}
                        alt={doc.label}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100 text-sm font-medium">
                        PDF Preview
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 mt-1 truncate text-center">{doc.file}</p>
                </div>
              );
            })}
          </div>
        </section>


        <div className="flex justify-end gap-4 pt-2">
          <button className="px-6 py-2 rounded bg-red-500 text-white hover:bg-red-600" onClick={() => alert("Cancelled")}>Cancel</button>
          <button className="px-6 py-2 rounded bg-green-600 text-white hover:bg-green-700" onClick={handleVerify}>Verify & Generate Letterhead</button>
        </div>
      </div>

      {previewFile && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-xl p-6 max-w-3xl w-full relative shadow-lg">
            <button onClick={closePreview} className="absolute top-2 right-2 text-gray-600 hover:text-red-500 text-xl">&times;</button>
            <h2 className="text-xl font-semibold mb-4 text-indigo-700">{previewFile.label}</h2>
            {previewFile.url.match(/\.(jpg|jpeg|png|gif)$/i) ? (
              <img src={previewFile.url} alt={previewFile.label} className="w-full max-h-[70vh] object-contain rounded" />
            ) : (
              <iframe src={previewFile.url} className="w-full h-[70vh] border rounded" />
            )}
          </div>
        </div>
      )}

      {certificateURL && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-xl p-6 max-w-4xl w-full relative shadow-lg">
            <button onClick={closeCertificate} className="absolute top-2 right-2 text-gray-600 hover:text-red-500 text-xl">&times;</button>
            <h2 className="text-xl font-semibold mb-4 text-indigo-700">Generated Letterhead</h2>
            <iframe src={certificateURL} className="w-full h-[70vh] border rounded mb-4" />
            <div className="flex justify-end">
              <button className="px-6 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700" onClick={() => {
                Swal.fire("Submitted!", "Dealership has been verified.", "success");
                closeCertificate();
              }}>
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const Detail = ({ label, value, span }) => (
  <div className={span ? "md:col-span-2" : ""}>
    <label className="text-gray-600 font-medium">{label}</label>
    <p className="text-lg">{value}</p>
  </div>
);
