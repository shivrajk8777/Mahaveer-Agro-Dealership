"use client";
import React from "react";

export default function InvoicePage() {
  const invoice = {
    company: {
      name: "MAHAVEER AGRO ENGINEERS",
      address:
        "3/852/3, ADARSH NAGAR, RAMPURA DABRI AMER, JAIPUR RAJASTHAN -303704",
      gst: "08AIOPJ6531D1Z9",
      stateName: "Rajasthan",
      stateCode: "08",
      email: "jangidrajat0@gmail.com",
      pan: "AIOPJ6531D",
    },
    buyer: {
      name: "Macro Paints Private Ltd",
      address: "Jhotwara",
      gst: "08AAMCM0147P1ZZ",
      stateName: "Rajasthan",
      stateCode: "08",
      contact: "9610123002,9314513335",
    },
    invoiceNo: "MAE/208/25-26",
    date: "13-Aug-25",
    ewayBillNo: "RJ41GA1953",
    ewayBillDate: "13-Aug-25",
    deliveryNote: "",
    termsOfPayment: "",
    referenceNo: "",
    otherReferences: "",
    dispatchDocNo: "",
    deliveryNoteDate: "",
    dispatchedThrough: "RJ41GA1953",
    destination: "",
    vesselNo: "RJ41GA1953",
    receiptPlace: "",
    portLoading: "",
    portDischarge: "",
    termsOfDelivery: "",
    products: [
      {
        id: 1,
        description: "OIL PAINT\nPu Enamel Golden Yellow",
        hsn: "320820",
        qty: "100",
        rateIncl: 265.5,
        rate: 225,
        per: "LTR",
        amount: 22500,
      },
      {
        id: 2,
        description: "OIL PAINT\nPu Enamel Golden Yellow",
        hsn: "320820",
        qty: "100 ",
        rateIncl: 265.5,
        rate: 225,
        per: "LTR",
        amount: 22500,
      },
      {
        id: 3,
        description: "OIL PAINT\nPu Enamel Golden Yellow",
        hsn: "320820",
        qty: "100",
        rateIncl: 265.5,
        rate: 225,
        per: "LTR",
        amount: 22500,
      },
      {
        id: 4,
        description: "OIL PAINT\nPu Enamel Golden Yellow",
        hsn: "320820",
        qty: "100 ",
        rateIncl: 265.5,
        rate: 225,
        per: "LTR",
        amount: 22500,
      },
     
     
    ],
    cgstRate: 9,
    sgstRate: 9,
  };

  const totalAmount = invoice.products.reduce((sum, p) => sum + p.amount, 0);
  const cgstAmount = (totalAmount * invoice.cgstRate) / 100;
  const sgstAmount = (totalAmount * invoice.sgstRate) / 100;
  const roundOff = 0;
  const grandTotal = totalAmount + cgstAmount + sgstAmount + roundOff;

  const handleSubmit = () => {
    alert("✅ Invoice submitted successfully!");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* ===== Print Only CSS ===== */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #invoice,
          #invoice * {
            visibility: visible;
          }
          #invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>

      <div className="min-h-screen bg-white py-10 flex flex-col items-center p-5">
        <div
          id="invoice"
          className="bg-white w-full max-w-6xl border border-black text-xs print:shadow-none"
        >
          {/* ===== Title ===== */}
          <h1 className="text-center font-bold text-lg border-b border-black py-2">
            Tax Invoice
          </h1>

          {/* ===== Company + Buyer/Consignee + Invoice Details ===== */}
          <div className="grid grid-cols-2 border-black">
            {/* Left column (Company + Consignee + Buyer) */}
            <div className="border-r border-black">
              {/* Company Block */}
              <div className="p-2 border-b border-black">
                <p className="font-bold">{invoice.company.name}</p>
                <p>{invoice.company.address}</p>
                <p>GSTIN/UIN: {invoice.company.gst}</p>
                <p>
                  State Name : {invoice.company.stateName}, Code :{" "}
                  {invoice.company.stateCode}
                </p>
                <p>E-Mail : {invoice.company.email}</p>
              </div>
              {/* Consignee */}
              <div className="p-2 border-b border-black">
                <p className="font-bold">Consignee (Ship to)</p>
                <p>{invoice.buyer.name}</p>
                <p>{invoice.buyer.address}</p>
                <p>GSTIN/UIN : {invoice.buyer.gst}</p>
                <p>
                  State Name : {invoice.buyer.stateName}, Code :{" "}
                  {invoice.buyer.stateCode}
                </p>
                <p>Contact : {invoice.buyer.contact}</p>
              </div>
              {/* Buyer */}
              <div className="p-2">
                <p className="font-bold">Buyer (Bill to)</p>
                <p>{invoice.buyer.name}</p>
                <p>{invoice.buyer.address}</p>
                <p>GSTIN/UIN : {invoice.buyer.gst}</p>
                <p>
                  State Name : {invoice.buyer.stateName}, Code :{" "}
                  {invoice.buyer.stateCode}
                </p>
                <p>Contact : {invoice.buyer.contact}</p>
              </div>
            </div>

            {/* Right column (Invoice details) */}
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr>
                  <td className="border-black px-2 py-1 w-1/2">
                    Invoice No. <br />
                    <span className="font-bold">{invoice.invoiceNo}</span>
                  </td>
                  <td className="border-l border-black px-2 py-1 w-1/2">
                    Dated <br />
                    <span className="font-bold">{invoice.date}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    Delivery Note <br />
                    <span>{invoice.deliveryNote || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    Mode/Terms of Payment <br />
                    <span>{invoice.termsOfPayment || ""}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    Reference No. & Date <br />
                    <span>{invoice.referenceNo || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    Other References <br />
                    <span>{invoice.otherReferences || ""}</span>
                  </td>
                </tr>
                {/* ===== E-Way Bill No. ===== */}
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    E-Way Bill No. <br />
                    <span>{invoice.ewayBillNo || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    Dated <br />
                    <span>{invoice.ewayBillDate || ""}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    Dispatch Doc No. <br />
                    <span>{invoice.dispatchDocNo || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    Delivery Note Date <br />
                    <span>{invoice.deliveryNoteDate || ""}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    Dispatched through <br />
                    <span>{invoice.dispatchedThrough || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    Destination <br />
                    <span>{invoice.destination || ""}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    Vessel/Flight No. <br />
                    <span className="font-bold">{invoice.vesselNo || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    Place of receipt by shipper <br />
                    <span>{invoice.receiptPlace || ""}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border-t border-black px-2 py-1">
                    City/Port of Loading <br />
                    <span>{invoice.portLoading || ""}</span>
                  </td>
                  <td className="border-l border-t border-black px-2 py-1">
                    City/Port of Discharge <br />
                    <span>{invoice.portDischarge || ""}</span>
                  </td>
                </tr>
                <tr>
                  <td colSpan="2" className="border-t border-black px-2 py-1">
                    Terms of Delivery <br />
                    <span>{invoice.termsOfDelivery || ""}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ===== Product Table ===== */}
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="border-b border-t border-black p-1">Sl No</th>
                <th className="border border-black p-1">Description of Goods</th>
                <th className="border border-black p-1">HSN/SAC</th>
                <th className="border border-black p-1">Quantity</th>
                <th className="border border-black p-1">Rate (Incl. of Tax)</th>
                <th className="border border-black p-1">Rate</th>
                <th className="border border-black p-1">per</th>
                <th className="border border-black p-1">Disc. %</th>
                <th className="border-t border-b border-black p-1">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.products.map((p, i) => (
                <tr key={p.id}>
                  <td className="border-r border-black text-center p-1">{i + 1}</td>
                  <td className="border-r border-black whitespace-pre-line p-1">{p.description}</td>
                  <td className="border-r border-black text-center p-1">{p.hsn}</td>
                  <td className="border-r border-black text-center p-1">{p.qty}</td>
                  <td className="border-r border-black text-right p-1">{p.rateIncl.toFixed(2)}</td>
                  <td className="border-r border-black text-right p-1">{p.rate.toFixed(2)}</td>
                  <td className="border-r border-black text-center p-1">{p.per}</td>
                  <td className="border-r border-black text-center p-1">-</td>
                  <td className="border-l border-black text-right p-1 pr-3">{p.amount.toLocaleString()}</td>
                </tr>
              ))}
              {/* Output CGST */}
              <tr className="font-bold">
                <td className="text-center p-1"></td>
                <td className="border-l border-r whitespace-pre-line p-1"><b>Output CGST</b></td>
                <td className="border-black text-center p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-right p-1"></td>
                <td className="border-l border-black text-right p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-right p-1 pr-3"><b>{cgstAmount.toFixed(2)}</b></td>
              </tr>

              {/* Output SGST */}
              <tr className="font-bold">
                <td className="border-black text-center p-1"></td>
                <td className="border-l border-black whitespace-pre-line p-1"><b> Output SGST</b></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-right p-1"></td>
                <td className="border-l border-black text-right p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-right p-1 pr-3"><b>{sgstAmount.toFixed(2)}</b></td>
              </tr>

              {/* Round Off */}
              <tr className="font-bold">
                <td className="border-black text-center p-1"></td>
                <td className="border-l border-black whitespace-pre-line p-1"><b>Round Off</b></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-right p-1"></td>
                <td className="border-l border-black text-right p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-center p-1"></td>
                <td className="border-l border-black text-right p-1 pr-3"><b>{roundOff.toFixed(2)}</b></td>
              </tr>

              {/* Grand Total */}
              <tr className="font-bold">
                <td className="border-t border-b border-black text-center p-1"></td>
                <td className="border border-black whitespace-pre-line p-1"><b>Total</b></td>
                <td className="border border-black text-center p-1"></td>
                <td className="border border-black text-center p-1"></td>
                <td className="border border-black text-right p-1"></td>
                <td className="border border-black text-right p-1"></td>
                <td className="border border-black text-center p-1"></td>
                <td className="border border-black text-center p-1"></td>
                <td className="border-t border-b border-black text-right p-1 pr-3"><b> ₹ {grandTotal.toLocaleString()}</b></td>
              </tr>
            </tbody>
          </table>

          {/* ===== Tax Summary ===== */}
          <div className="border-black p-2 text-xs">
            <p className="font-bold">
              <b>Amount Chargeable (in words):</b> Indian Rupees Twenty Six
              Thousand Five Hundred Fifty Only &nbsp; <b>E. & O.E</b>
            </p>

            <table className="w-full border-collapse border border-black mt-2">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border border-black p-1">HSN/SAC</th>
                  <th className="border border-black p-1">Taxable Value</th>
                  <th className="border border-black p-1">Rate</th>
                  <th className="border border-black p-1">CGST Amount</th>
                  <th className="border border-black p-1">Rate</th>
                  <th className="border border-black p-1">SGST Amount</th>
                  <th className="border border-black p-1">Total Tax</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black text-center p-1">320820</td>
                  <td className="border border-black text-right p-1">{totalAmount.toFixed(2)}</td>
                  <td className="border border-black text-right p-1">{invoice.cgstRate}%</td>
                  <td className="border border-black text-right p-1">{cgstAmount.toFixed(2)}</td>
                  <td className="border border-black text-right p-1">{invoice.sgstRate}%</td>
                  <td className="border border-black text-right p-1">{sgstAmount.toFixed(2)}</td>
                  <td className="border border-black text-right p-1">{(cgstAmount + sgstAmount).toFixed(2)}</td>
                </tr>
                <tr className="font-bold">
                  <td className="border border-black text-center p-1">Total</td>
                  <td className="border border-black text-right p-1">{totalAmount.toFixed(2)}</td>
                  <td className="border border-black text-right p-1">{invoice.cgstRate}%</td>
                  <td className="border border-black text-right p-1">{cgstAmount.toFixed(2)}</td>
                  <td className="border border-black text-right p-1">{invoice.sgstRate}%</td>
                  <td className="border border-black text-right p-1">{sgstAmount.toFixed(2)}</td>
                  <td className="border border-black text-right p-1">{(cgstAmount + sgstAmount).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2">
              <b>Tax Amount (in words):</b> Indian Rupees Four Thousand Fifty Only
            </p>
          </div>

          {/* ===== Declaration & Signature ===== */}
          <div className="grid grid-cols-2 border-t border-black p-2 text-xs">
            <div>
              <p>
                <b>Company’s PAN:</b> {invoice.company.pan}
              </p>
              <p className="mt-2">
                <b>Declaration:</b> We declare that this invoice shows the
                actual price of the goods described and that all particulars are
                true and correct. No Replacement , No Guaranty.
              </p>
            </div>
            <div className="text-right">
              <p>for {invoice.company.name}</p>
              <div className="h-12"></div>
              <p>Authorised Signatory</p>
            </div>
          </div>

          {/* ===== Footer Note ===== */}
          <p className="text-center text-xs border-t border-black py-1">
            SUBJECT TO CHOMU JURISDICTION
          </p>
          <p className="text-center text-xs pb-2">
            This is a Computer Generated Invoice
          </p>
        </div>

        {/* ===== Buttons ===== */}
        <div className="flex gap-4 mt-6 print:hidden">
          <button
            onClick={handleSubmit}
            className="px-6 py-2 bg-blue-600 text-white text-sm font-semibold rounded shadow hover:bg-blue-700"
          >
            Submit Invoice
          </button>
          <button
            onClick={handlePrint}
            className="px-6 py-2 bg-green-600 text-white text-sm font-semibold rounded shadow hover:bg-green-700"
          >
            Print / Download Invoice
          </button>
        </div>
      </div>
    </>
  );
}
