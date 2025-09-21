'use client';

import React, { useRef, useState, useEffect } from 'react';
import Image from "next/image";
import { FaPhone, FaEnvelope, FaGlobe, FaSpinner } from "react-icons/fa";
import { useSearchParams } from "next/navigation";

const PrintablePage = () => {
  const printRef = useRef();
  const searchParams = useSearchParams();
  const dealerId = searchParams.get('id');
  
  const [dealership, setDealership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (dealerId) {
      fetchDealershipDetails();
    } else {
      setError('No dealer ID provided');
      setLoading(false);
    }
  }, [dealerId]);

  const fetchDealershipDetails = async () => {
    try {
      setLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
      
      if (!token) {
        setError('Authorization token not found');
        return;
      }

      const response = await fetch(`/api/dealers/${dealerId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setDealership(data.dealer);
      } else {
        setError(data.message || 'Failed to fetch dealership details');
      }
    } catch (err) {
      console.error('Error fetching dealership details:', err);
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!printRef.current) return;

    const printContents = printRef.current.innerHTML;
    const printWindow = window.open('', '', 'width=800,height=600');

    printWindow.document.write(`
      <html>
        <head>
          <title>Print Pages</title>
          <style>
            @media print {
              .page {
                page-break-after: always;
              }
              .no-print {
                display: none;
              }
               
              }
            body {
              font-family: Arial, sans-serif;
              padding: 10px;
            }
            .page {
              // border: 1px solid #ccc;
              margin-bottom: 20px;
              padding: 10px;
              height: 97vh;
              box-sizing: border-box;  
              left: 0;  
            }
              
          </style>
        </head>
        <body>
          ${printContents}
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function () { 
                window.close(); 
                // Re-enable the print button here:
                window.opener.document.querySelector('.no-print').style.display = 'block'; 
              };
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();

    // Hide the print button during printing
    const printButton = document.querySelector('.no-print');
    if (printButton) {
      printButton.style.display = 'none';
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dealership details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => window.history.back()}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // No dealership data
  if (!dealership) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Dealership not found</p>
      </div>
    );
  }

  // Prepare dynamic data
  const currentDate = new Date().toLocaleDateString();
  const fullAddress = [dealership.address, dealership.city, dealership.state].filter(Boolean).join(', ');

  return (
    <div>

      <div ref={printRef}>
        <div className="page mb-10">
          <section style={{
            // border: "1px solid #e5e7eb", // equivalent to border border-gray-200
            position: "relative",
            backgroundColor: "white",
            // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            margin: "0 auto",
            // padding: "2.5rem", 
            paddingTop: "2.5rem",
            paddingRight: "2.5rem",
            paddingBottom: "2.5rem",
            paddingLeft: "2.5rem",
            minHeight: "89vh",
            // overflow: "visible",
            width: "210mm", // A4 width
            height: "261mm", // A4 height
          }}>

            {/* Left Sidebar */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: "15mm"
            }}>
              <svg
                viewBox="0 0 15 297"
                preserveAspectRatio="none"
                style={{
                  width: "15mm",
                  height: "100%"
                }}
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="0" y="0" width="2" height="100%" fill="#F97316" />
                <rect x="2" y="0" width="4" height="100%" fill="#000000" />
              </svg>
            </div>

            {/* Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingTop: "1rem", // equivalent to pt-4
              marginLeft: "2.5rem", // equivalent to ms-10
            }}>
              <img src="/images/logo.png" alt="Logo" width={200} height={80} />
              <div>
                <div style={{
                  backgroundColor: "#000",
                  color: "white",
                  padding: "0.25rem 1rem",
                  fontSize: "0.875rem", // equivalent to text-sm
                  fontWeight: "bold",
                  width: "240px",
                  textAlign: "center",
                  background: '#000'
                }}>
                  GSTIN: 08AIOPJ6531D1Z9
                </div>
                <div style={{
                  display: "flex",
                  fontSize: "0.75rem", // equivalent to text-xs
                  marginTop: "0.75rem",
                  padding: "0 0.5rem",
                  border: "1px solid #ea580c" // equivalent to border-orange-600
                }}>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem",
                    borderRight: "1px solid #ea580c" // equivalent to border-r border-orange-600
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>HEAD OFFICE</p>
                    <p style={{ margin: '0' }}>3/852/3, Adarsh Nagar Rampura Dabri</p>
                    <p style={{ margin: '0' }}>Amer Jaipur, Rajasthan, 303704</p>
                  </div>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem"
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>MANUFACTURING UNIT</p>
                    <p style={{ margin: '0' }} >01, Chhitwardi Road</p>
                    <p style={{ margin: '0' }}>Chomu, Morja</p>
                    <p style={{ margin: '0' }}>Jaipur, Rajasthan, 303805</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Watermark */}
            <div style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              opacity: 0.1,
              transform: "translateX(-50%) translateY(-50%)",
              overflow: "visible"
            }}>
              <img src="/images/logo-icon.png" alt="Watermark" width={300} height={250} />
            </div>

            {/* Certificate Content */}
            <div style={{
              paddingLeft: "5rem", // equivalent to px-20
              paddingRight: "5rem",
              marginTop: "4rem",
              fontSize: "0.875rem", // equivalent to text-sm
              lineHeight: "1.625rem", // equivalent to leading-relaxed
              position: "relative",
              zIndex: 10,
              textAlign: "center"
            }}>
              <p style={{
                textAlign: "left",
                fontWeight: "bold"
              }}>
                Date: {currentDate}
              </p>
              <h1 style={{
                fontSize: "1.5rem", // equivalent to text-2xl
                fontWeight: "800", // equivalent to font-extrabold
                color: "#F97316", // equivalent to text-orange-600
                marginBottom: "0.5rem"
              }}>
                DEALERSHIP CERTIFICATE
              </h1>
              <div style={{
                width: "6rem",
                height: "0.25rem",
                backgroundColor: "#F97316",
                margin: "0 auto",
                marginBottom: "0rem",
                borderRadius: "0.25rem"
              }}></div>

              <p style={{
                fontStyle: "italic",
                marginBottom: "1.5rem",
                color: "#4B5563" // equivalent to text-gray-700
              }}>
                This certificate is proudly presented to
              </p>
              <p style={{
                fontSize: "1.25rem", // equivalent to text-xl
                fontWeight: "700", // equivalent to font-bold
                textTransform: "uppercase",
                marginBottom: "0.5rem"
              }}>
                {dealership.company}
              </p>
              <p><b>GSTIN:</b> {dealership.gstNumber}</p>
              <p style={{
                marginBottom: "1.5rem"
              }}><b>Address:</b> {fullAddress}</p>

              <p style={{
                marginBottom: "2rem"
              }}>
                We hereby certify that the above-mentioned company has been officially
                appointed as an <b style={{ color: "#F97316" }}>Authorized {dealership.roleApplied.charAt(0).toUpperCase() + dealership.roleApplied.slice(1)}</b> of
                <b> "Mahaveer"</b> by <b>Mahaveer Agro Engineers</b>.
              </p>

              <ul style={{
                listStyleType: "disc",
                listStylePosition: "inside",
                textAlign: "left",
                marginBottom: "2rem",
                display: "inline-block"
              }}>
                <li>Promote and represent the brand with integrity.</li>
                <li>Carry out <b>Sales, Service, and Spares</b>.</li>
                <li>Provide after-sales support to customers.</li>
              </ul>

              <p style={{
                marginBottom: "2.5rem",
                fontStyle: "italic",
                color: "#4B5563" // equivalent to text-gray-700
              }}>
                Valid until <b>31st March 2026</b> for
                <b> District of Solapur, Maharashtra</b>.
              </p>

              <div style={{
                marginTop: "1rem"
              }}>
                <p style={{
                  fontWeight: "700"
                }}>MAHAVEER AGRO ENGINEERS</p>
                <img
                  src="https://onlinepngtools.com/images/examples-onlinepngtools/george-walker-bush-signature.png"
                  alt="Signature"
                  style={{
                    margin: "0 auto",
                    marginTop: "0.5rem",
                    width: "8rem"
                  }}
                />
                <div style={{
                  borderTop: "1px solid #000",
                  width: "12rem",
                  margin: "0 auto",
                  marginTop: "0.75rem"
                }}></div>
                <p style={{
                  marginTop: "0.5rem"
                }}>Authorized Signatory</p>
              </div>
            </div>

            {/* Footer */}
            <div style={{
              // position: "absolute",
              bottom: "1.5rem",
              left: 0,
              right: 0,
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingRight: "1.5rem",
              display: "flex",
              justifyContent: "space-between",
              position: "relative"
            }}>
              <div></div>
              <div style={{
                fontSize: "0.75rem", // equivalent to text-xs
                textAlign: "right",
                lineHeight: "1.25rem" // equivalent to space-y-1
              }}>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaPhone /> +91 9509449046
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaEnvelope /> sales@mahaveeragro.in
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaGlobe /> www.mahaveeragroexports.com
                </p>
              </div>
            </div>

          </section>

        </div>

        {/* ==== MAHAVEER AGRO DEALERSHIP POLICY - 01  ==== */}
        <div className="page mb-10">
          <section style={{
            // border: "1px solid #e5e7eb", // equivalent to border border-gray-200
            position: "relative",
            backgroundColor: "white",
            // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            margin: "0 auto",
            // padding: "2.5rem", 
            paddingTop: "2.5rem",
            paddingRight: "2.5rem",
            paddingBottom: "2.5rem",
            paddingLeft: "2.5rem",
            minHeight: "89vh",
            // overflow: "visible",
            width: "210mm", // A4 width
            height: "261mm", // A4 height
          }}>

            {/* Left Sidebar */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: "15mm"
            }}>
              <svg
                viewBox="0 0 15 297"
                preserveAspectRatio="none"
                style={{
                  width: "15mm",
                  height: "100%"
                }}
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="0" y="0" width="2" height="100%" fill="#F97316" />
                <rect x="2" y="0" width="4" height="100%" fill="#000000" />
              </svg>
            </div>

            {/* Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingTop: "0rem", // equivalent to pt-4
              marginLeft: "2.5rem", // equivalent to ms-10
            }}>
              <img src="/images/logo.png" alt="Logo" width={200} height={80} />
              <div>
                <div style={{
                  backgroundColor: "#000",
                  color: "white",
                  padding: "0.25rem 1rem",
                  fontSize: "0.875rem", // equivalent to text-sm
                  fontWeight: "bold",
                  width: "240px",
                  textAlign: "center",
                  background: '#000'
                }}>
                  GSTIN: 08AIOPJ6531D1Z9
                </div>
                <div style={{
                  display: "flex",
                  fontSize: "0.75rem", // equivalent to text-xs
                  marginTop: "0.75rem",
                  padding: "0 0.5rem",
                  border: "1px solid #ea580c" // equivalent to border-orange-600
                }}>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem",
                    borderRight: "1px solid #ea580c" // equivalent to border-r border-orange-600
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>HEAD OFFICE</p>
                    <p style={{ margin: '0' }}>3/852/3, Adarsh Nagar Rampura Dabri</p>
                    <p style={{ margin: '0' }}>Amer Jaipur, Rajasthan, 303704</p>
                  </div>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem"
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>MANUFACTURING UNIT</p>
                    <p style={{ margin: '0' }} >01, Chhitwardi Road</p>
                    <p style={{ margin: '0' }}>Chomu, Morja</p>
                    <p style={{ margin: '0' }}>Jaipur, Rajasthan, 303805</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Watermark */}
            <div style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              opacity: 0.1,
              transform: "translateX(-50%) translateY(-50%)",
              overflow: "visible"
            }}>
              <img src="/images/logo-icon.png" alt="Watermark" width={300} height={250} />
            </div>

            {/* Certificate Content */}
            <div style={{
              paddingLeft: "5rem", // equivalent to px-20
              paddingRight: "5rem",
              marginTop: "1rem",
              fontSize: "0.875rem", // equivalent to text-sm
              lineHeight: "1.625rem", // equivalent to leading-relaxed
              position: "relative",
              zIndex: 10,
              textAlign: "center"
            }}>
              {/* <p style={{
                textAlign: "left",
                fontWeight: "bold"
              }}>
                Date: 10-10-2025
              </p> */}
              <h1 style={{
                fontSize: "1rem", // equivalent to text-2xl
                fontWeight: "800", // equivalent to font-extrabold
                color: "#F97316", // equivalent to text-orange-600
                marginBottom: "0.5rem"
              }}>
                MAHAVEER AGRO DEALERSHIP POLICY
              </h1>
              <div style={{
                width: "6rem",
                height: "0.25rem",
                backgroundColor: "#F97316",
                margin: "0 auto",
                marginBottom: "0rem",
                borderRadius: "0.25rem"
              }}></div>

              <div style={{ textAlign: "left" }}>

                <p style={{ fontWeight: "bold" }}>
                  Appointment of Dealer
                </p>
                <p>Mahaveer Agro the Company hereby appoints the selected party the Dealer as an
                  Authorized Dealer to promote, sell, and distribute its range of agricultural equipment and
                  related products.</p>
                <p>The dealership is non-exclusive but may be made exclusive based on performance and mutual
                  consent.</p>
                <p style={{ fontWeight: "bold" }}><b>Territorial Rights</b></p>
                <p>The Dealer shall operate only within the designated territory, as defined and mutually
                  agreed upon in the appointment letter or annexure.</p>
                <p>The Dealer may not engage in cross-territory sales without prior written approval from Mahaveer
                  Agro.</p>

                <p><b>Product Commitment & Brand Loyalty</b></p>
                <p>The Dealer shall only promote and sell Mahaveer Agro products unless otherwise permitted
                  in writing by the Company.</p>
                <p>The Dealer is strictly prohibited from selling, promoting, or stocking products of competing
                  brands without prior written consent.</p>
                <p>Selling competitor products without written permission will lead to immediate termination
                  of dealership.</p>

                <p><b>Stock & Sales Reporting</b></p>
                <p>Dealer must maintain minimum inventory levels as decided by Mahaveer Agro.</p>
                <p>Monthly sales report and stock position must be submitted to Mahaveer Agro on or before the
                  5th of every month.</p>

                <p><b>Brand Representation</b></p>
                <p>Dealer shall not alter, tamper with, or misrepresent Mahaveer Agro branding</p>
                <p>Dealer must display Mahaveer Agro branding prominently at the shop and in all promotional
                  materials</p>


              </div>



            </div>

            {/* Footer */}
            <div style={{
              // position: "absolute",
              bottom: "1.5rem",
              left: 0,
              right: 0,
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingRight: "1.5rem",
              display: "flex",
              justifyContent: "space-between",
              position: "relative",
              marginTop: '1rem'
            }}>
              <div></div>
              <div style={{
                fontSize: "0.75rem", // equivalent to text-xs
                textAlign: "right",
                lineHeight: "1.25rem" // equivalent to space-y-1
              }}>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaPhone /> +91 9509449046
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaEnvelope /> sales@mahaveeragro.in
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaGlobe /> www.mahaveeragroexports.com
                </p>
              </div>
            </div>

          </section>
        </div>

        {/* ==== MAHAVEER AGRO DEALERSHIP POLICY - 02  ==== */}
        <div className="page mb-10">
          <section style={{
            // border: "1px solid #e5e7eb", // equivalent to border border-gray-200
            position: "relative",
            backgroundColor: "white",
            // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            margin: "0 auto",
            // padding: "2.5rem", 
            paddingTop: "2.5rem",
            paddingRight: "2.5rem",
            paddingBottom: "2.5rem",
            paddingLeft: "2.5rem",
            minHeight: "89vh",
            // overflow: "visible",
            width: "210mm", // A4 width
            height: "261mm", // A4 height
          }}>

            {/* Left Sidebar */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: "15mm"
            }}>
              <svg
                viewBox="0 0 15 297"
                preserveAspectRatio="none"
                style={{
                  width: "15mm",
                  height: "100%"
                }}
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="0" y="0" width="2" height="100%" fill="#F97316" />
                <rect x="2" y="0" width="4" height="100%" fill="#000000" />
              </svg>
            </div>

            {/* Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingTop: "0rem", // equivalent to pt-4
              marginLeft: "2.5rem", // equivalent to ms-10
            }}>
              <img src="/images/logo.png" alt="Logo" width={200} height={80} />
              <div>
                <div style={{
                  backgroundColor: "#000",
                  color: "white",
                  padding: "0.25rem 1rem",
                  fontSize: "0.875rem", // equivalent to text-sm
                  fontWeight: "bold",
                  width: "240px",
                  textAlign: "center",
                  background: '#000'
                }}>
                  GSTIN: 08AIOPJ6531D1Z9
                </div>
                <div style={{
                  display: "flex",
                  fontSize: "0.75rem", // equivalent to text-xs
                  marginTop: "0.75rem",
                  padding: "0 0.5rem",
                  border: "1px solid #ea580c" // equivalent to border-orange-600
                }}>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem",
                    borderRight: "1px solid #ea580c" // equivalent to border-r border-orange-600
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>HEAD OFFICE</p>
                    <p style={{ margin: '0' }}>3/852/3, Adarsh Nagar Rampura Dabri</p>
                    <p style={{ margin: '0' }}>Amer Jaipur, Rajasthan, 303704</p>
                  </div>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem"
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>MANUFACTURING UNIT</p>
                    <p style={{ margin: '0' }} >01, Chhitwardi Road</p>
                    <p style={{ margin: '0' }}>Chomu, Morja</p>
                    <p style={{ margin: '0' }}>Jaipur, Rajasthan, 303805</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Watermark */}
            <div style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              opacity: 0.1,
              transform: "translateX(-50%) translateY(-50%)",
              overflow: "visible"
            }}>
              <img src="/images/logo-icon.png" alt="Watermark" width={300} height={250} />
            </div>

            {/* Certificate Content */}
            <div style={{
              paddingLeft: "5rem", // equivalent to px-20
              paddingRight: "5rem",
              marginTop: "1rem",
              fontSize: "0.875rem", // equivalent to text-sm
              lineHeight: "1.625rem", // equivalent to leading-relaxed
              position: "relative",
              zIndex: 10,
              textAlign: "center"
            }}>
              {/* <p style={{
                textAlign: "left",
                fontWeight: "bold"
              }}>
                Date: 10-10-2025
              </p> */}
              <h1 style={{
                fontSize: "1rem", // equivalent to text-2xl
                fontWeight: "800", // equivalent to font-extrabold
                color: "#F97316", // equivalent to text-orange-600
                marginBottom: "0.5rem"
              }}>
                MAHAVEER AGRO DEALERSHIP POLICY
              </h1>
              <div style={{
                width: "6rem",
                height: "0.25rem",
                backgroundColor: "#F97316",
                margin: "0 auto",
                marginBottom: "0rem",
                borderRadius: "0.25rem"
              }}></div>

              <div style={{ textAlign: "left" }}>

                <p style={{ fontWeight: "bold" }}>
                  APrice Adherence:
                </p>
                <p>Dealer shall sell products at prices approved by Mahaveer Agro. Any deviation must be pre-
                  approved in writing.</p>

                <p style={{ fontWeight: "bold" }}><b>Confidentiality & Competition</b></p>
                <p>Dealer shall not disclose pricing, designs, or business strategies of Mahaveer Agro to any
                  third party.</p>
                <p>Dealer shall not manufacture or promote duplicate/fake products of Mahaveer Agro.</p>

                <p style={{ fontWeight: "bold" }}><b>Audit & Inspection Rights</b></p>
                <p>Mahaveer Agro reserves the right to inspect stock and records at the dealership at any
                  time.</p>
                <p>Surprise inspections may be conducted without prior notice</p>

                <p style={{ fontWeight: "bold" }}><b>Penalty Clause</b></p>
                <p>f dealer is found selling competitor s products without approval, a penalty of 10% of
                  Total Machine Price per product/unit will be levied.</p>
                <p>Repeat violations may result in termination of dealership and legal action.</p>


                <p style={{ fontWeight: "bold" }}><b>Termination Clause</b></p>
                <p>Mahaveer Agro may terminate the agreement with immediate effect if</p>
                <p>Dealer breaches any clause of this agreement.</p>
                <p>Dealer is inactive for more than 60 days without valid reason</p>
                <p>Dealer is found engaging in unethical business practices.</p>

                <p style={{ fontWeight: "bold" }}><b>Legal Jurisdiction</b></p>
                <p>In case of dispute, legal jurisdiction will be Jaipur, Rajasthan.</p>




              </div>

            </div>

            {/* Footer */}
            <div style={{
              // position: "absolute",
              bottom: "1.5rem",
              left: 0,
              right: 0,
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingRight: "1.5rem",
              display: "flex",
              justifyContent: "space-between",
              position: "relative",
              marginTop: '1rem'
            }}>
              <div></div>
              <div style={{
                fontSize: "0.75rem", // equivalent to text-xs
                textAlign: "right",
                lineHeight: "1.25rem" // equivalent to space-y-1
              }}>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaPhone /> +91 9509449046
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaEnvelope /> sales@mahaveeragro.in
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaGlobe /> www.mahaveeragroexports.com
                </p>
              </div>
            </div>

          </section>
        </div>

        {/* ==== MAHAVEER AGRO DEALERSHIP POLICY - 03  ==== */}
        <div className="page mb-10">
          <section style={{
            // border: "1px solid #e5e7eb", // equivalent to border border-gray-200
            position: "relative",
            backgroundColor: "white",
            // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            margin: "0 auto",
            // padding: "2.5rem", 
            paddingTop: "2.5rem",
            paddingRight: "2.5rem",
            paddingBottom: "2.5rem",
            paddingLeft: "2.5rem",
            minHeight: "89vh",
            // overflow: "visible",
            width: "210mm", // A4 width
            height: "261mm", // A4 height
          }}>

            {/* Left Sidebar */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: "15mm"
            }}>
              <svg
                viewBox="0 0 15 297"
                preserveAspectRatio="none"
                style={{
                  width: "15mm",
                  height: "100%"
                }}
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="0" y="0" width="2" height="100%" fill="#F97316" />
                <rect x="2" y="0" width="4" height="100%" fill="#000000" />
              </svg>
            </div>

            {/* Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingTop: "0rem", // equivalent to pt-4
              marginLeft: "2.5rem", // equivalent to ms-10
            }}>
              <img src="/images/logo.png" alt="Logo" width={200} height={80} />
              <div>
                <div style={{
                  backgroundColor: "#000",
                  color: "white",
                  padding: "0.25rem 1rem",
                  fontSize: "0.875rem", // equivalent to text-sm
                  fontWeight: "bold",
                  width: "240px",
                  textAlign: "center",
                  background: '#000'
                }}>
                  GSTIN: 08AIOPJ6531D1Z9
                </div>
                <div style={{
                  display: "flex",
                  fontSize: "0.75rem", // equivalent to text-xs
                  marginTop: "0.75rem",
                  padding: "0 0.5rem",
                  border: "1px solid #ea580c" // equivalent to border-orange-600
                }}>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem",
                    borderRight: "1px solid #ea580c" // equivalent to border-r border-orange-600
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>HEAD OFFICE</p>
                    <p style={{ margin: '0' }}>3/852/3, Adarsh Nagar Rampura Dabri</p>
                    <p style={{ margin: '0' }}>Amer Jaipur, Rajasthan, 303704</p>
                  </div>
                  <div style={{
                    flex: 1,
                    padding: "0.5rem"
                  }}>
                    <p style={{ fontWeight: "bold", margin: '2px' }}>MANUFACTURING UNIT</p>
                    <p style={{ margin: '0' }} >01, Chhitwardi Road</p>
                    <p style={{ margin: '0' }}>Chomu, Morja</p>
                    <p style={{ margin: '0' }}>Jaipur, Rajasthan, 303805</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Watermark */}
            <div style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              opacity: 0.1,
              transform: "translateX(-50%) translateY(-50%)",
              overflow: "visible"
            }}>
              <img src="/images/logo-icon.png" alt="Watermark" width={300} height={250} />
            </div>

            {/* Certificate Content */}
            <div style={{
              paddingLeft: "5rem", // equivalent to px-20
              paddingRight: "5rem",
              marginTop: "1rem",
              fontSize: "0.875rem", // equivalent to text-sm
              lineHeight: "1.625rem", // equivalent to leading-relaxed
              position: "relative",
              zIndex: 10,
              textAlign: "center"
            }}>
              {/* <p style={{
                textAlign: "left",
                fontWeight: "bold"
              }}>
                Date: 10-10-2025
              </p> */}
              <h1 style={{
                fontSize: "1rem", // equivalent to text-2xl
                fontWeight: "800", // equivalent to font-extrabold
                color: "#F97316", // equivalent to text-orange-600
                marginBottom: "0.5rem"
              }}>
                MAHAVEER AGRO DEALERSHIP POLICY
              </h1>
              <div style={{
                width: "6rem",
                height: "0.25rem",
                backgroundColor: "#F97316",
                margin: "0 auto",
                marginBottom: "0rem",
                borderRadius: "0.25rem"
              }}></div>

              <div style={{ textAlign: "left" }}>

                <p style={{ fontWeight: "bold" }}>
                  Corporate Identity Program (CIP)- Cost Sharing Policy
                </p>
                <p>To strengthen brand visibility and maintain uniform branding standards across all dealership
                  points, Mahaveer Agro and its Authorized Dealers agree to jointly implement a Corporate
                  Identity Program (CIP). The expenses for the CIP shall be shared equally (50%-50%)
                  between the Company and the Dealer.</p>

                <p style={{ fontWeight: "bold" }}><b>The CIP shall include (but not be limited to) the following elements</b></p>
                <p style={{ marginBottom: '0' }}>V-Cards / Business Cards</p>
                <p style={{ marginBottom: '0' }}>Flex Boards and Outdoor Banners</p>
                <p style={{ marginBottom: '0' }}>In-Shop Branding & Promotional Standies</p>
                <p style={{ marginBottom: '0' }}>Printed Leaflets / Pamphlets / Brochures</p>
                <p style={{ marginBottom: '0' }}>Branded Keychains</p>
                <p style={{ marginBottom: '0' }}>Company-Branded T-Shirts</p>
                <p style={{ marginBottom: '0' }}>Product Demonstration Kits</p>
                <p style={{ marginBottom: '0' }}>Any additional promotional material mutually agreed upon</p>


                <p style={{ fontWeight: "bold" }}><b>Direct Supply Clause for Non-Handled Products</b></p>
                <p>If a particular product is not dealt with or handled by the Dealer, the Company reserves the
                  right to directly supply such products to customers within the Dealer’s territory without
                  requiring the Dealer’s consent.</p>

                <p style={{ fontWeight: "bold" }}><b>Agreement Execution & Submission Requirement</b></p>
                <p>The dealer shall be required to execute the Dealership Agreement on a ₹100 non-judicial
                  stamp paper and get it duly notarized by a registered Notary Public</p>
                <p>A scanned copy of the signed and notarized agreement must be emailed to the
                  company’s official email ID within 7 working days from the date of signing.</p>
                <p>Failure to comply with this requirement may result in delayed activation or withholding
                  of dealership benefits until submission is complete.</p>






              </div>

            </div>

            {/* Footer */}
            <div style={{
              // position: "absolute",
              bottom: "1.5rem",
              left: 0,
              right: 0,
              paddingLeft: "1.5rem", // equivalent to px-6
              paddingRight: "1.5rem",
              display: "flex",
              justifyContent: "space-between",
              position: "relative",
              marginTop: '1rem'
            }}>
              <div></div>
              <div style={{
                fontSize: "0.75rem", // equivalent to text-xs
                textAlign: "right",
                lineHeight: "1.25rem" // equivalent to space-y-1
              }}>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaPhone /> +91 9509449046
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaEnvelope /> sales@mahaveeragro.in
                </p>
                <p style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <FaGlobe /> www.mahaveeragroexports.com
                </p>
              </div>
            </div>

          </section>
        </div>
      </div>


      <div className="m-4 flex gap-4 print:hidden">
        <div className='m-auto'>
          <button
            onClick={handlePrint}
            className="mx-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-md shadow transition-colors no-print"
          > Print
          </button>

          <button
            className="mx-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md shadow transition-colors no-print"
          > Submit
          </button>
        </div>
      </div>

    </div>
  );
};

export default PrintablePage;
