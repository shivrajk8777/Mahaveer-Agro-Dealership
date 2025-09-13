"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaEdit, FaTrash, FaFileExcel, FaFilePdf, FaBarcode, FaPlus, FaEye } from "react-icons/fa";
import { CiSearch } from "react-icons/ci";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";

export default function AllProductSerialNumbers() {
  const router = useRouter();

  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [filterProduct, setFilterProduct] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchSerialNumbers();
  }, [currentPage, search, filterProduct]);

  const fetchSerialNumbers = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
      });

      if (search) params.append('search', search);
      if (filterProduct) params.append('productId', filterProduct);

      const response = await fetch(`/api/product-serials?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        setData(result.data);

        // Extract unique products for filter dropdown
        const uniqueProducts = result.data.reduce((acc, item) => {
          if (item.product && !acc.find(p => p._id === item.product._id)) {
            acc.push(item.product);
          }
          return acc;
        }, []);
        setProducts(uniqueProducts);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch serial numbers!", "error");
      }
    } catch (error) {
      console.error('Error fetching serial numbers:', error);
      Swal.fire("Error", "Something went wrong!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (serial) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Do you want to delete serial number "${serial.serialNumber}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch(`/api/product-serials/${serial._id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Serial number has been deleted.", "success");
          fetchSerialNumbers();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete serial number!", "error");
        }
      } catch (error) {
        console.error('Error deleting serial number:', error);
        Swal.fire("Error", "Something went wrong!", "error");
      }
    }
  };

  // Filter data for local operations (export, etc.)
  const allData = data;

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(allData.map(item => ({
      "Product Name": item.product?.name || "N/A",
      "Serial Number": item.serialNumber,
      "Created By": item.createdBy?.name || "N/A",
      "Date & Time": new Date(item.createdAt).toLocaleString()
    })));
    
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Serial Numbers");
    XLSX.writeFile(workbook, "ProductSerialNumbers.xlsx");
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Product Serial Numbers", 14, 10);

      autoTable(doc, {
        head: [["S.No", "Product Name", "Serial Number", "Created By", "Date & Time"]],
        body: allData.map((item, index) => [
          (index + 1).toString(),
          item.product?.name || "N/A",
          item.serialNumber,
          item.createdBy?.name || "N/A",
          new Date(item.createdAt).toLocaleString(),
        ]),
        startY: 20,
        styles: {
          fontSize: 8,
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [255, 140, 0],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
        columnStyles: {
          0: { cellWidth: 15 }, // S.No
          1: { cellWidth: 50 }, // Product Name
          2: { cellWidth: 40 }, // Serial Number
          3: { cellWidth: 35 }, // Created By
          4: { cellWidth: 50 }, // Date & Time
        },
      });

      doc.save("ProductSerialNumbers.pdf");
    } catch (error) {
      console.error('PDF export error:', error);
      Swal.fire("Error", "Failed to generate PDF. Please try again.", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading serial numbers...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div className="flex items-center gap-3">
            <FaBarcode className="text-2xl text-orange-600" />
            <h1 className="text-2xl font-bold text-orange-600">
              All Product Serial Numbers ({data.length})
            </h1>
          </div>

          <button
            onClick={() => router.push('/product/add-product-serial-number')}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg shadow-lg transition"
          >
            <FaPlus /> Add Serial Numbers
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex items-center border-2 border-orange-300 rounded-lg px-3 py-2 bg-white shadow-md hover:shadow-lg transition flex-1">
            <CiSearch className="text-orange-500 text-xl" />
            <input
              type="text"
              placeholder="Search by product or serial number..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="ml-2 outline-none text-gray-700 bg-transparent w-full"
            />
          </div>

          <select
            value={filterProduct}
            onChange={(e) => {
              setFilterProduct(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-3 w-full lg:w-64 outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
          >
            <option value="">All Products</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <button
              onClick={exportToExcel}
              className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
            >
              <FaFileExcel /> Export Excel
            </button>
            <button
              onClick={exportToPDF}
              className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg shadow-lg transition transform hover:scale-105"
            >
              <FaFilePdf /> Export PDF
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
          <table className="min-w-full text-left text-sm text-gray-700">
            <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
              <tr>
                <th className="px-6 py-4">S.No</th>
                <th className="px-6 py-4">Product Image</th>
                <th className="px-6 py-4">Product Name</th>
                <th className="px-6 py-4">Serial Number</th>
                <th className="px-6 py-4">Created By</th>
                <th className="px-6 py-4">Date & Time</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.length > 0 ? (
                data.map((item, index) => (
                  <tr
                    key={item._id}
                    className={`${index % 2 === 0 ? "bg-orange-50" : "bg-white"
                      } border-b hover:bg-orange-100 transition`}
                  >
                    <td className="px-6 py-4 font-semibold">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-6 py-4">
                      {item.product ? (
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-12 h-12 object-cover rounded-lg border"
                        />
                      ) : (
                        <span className="text-gray-400 italic">No Product</span>
                      )}
                    </td>

                    <td className="px-6 py-4 font-medium">
                      {item.product?.name || "N/A"}
                    </td>

                    <td className="px-6 py-4">
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-mono font-bold">
                        {item.serialNumber}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium">{item.createdBy?.name || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{item.createdBy?.email || ''}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div>{new Date(item.createdAt).toLocaleDateString()}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(item.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                          onClick={() => {
                            Swal.fire({
                              title: 'Serial Number Details',
                              html: `
                                <div class="text-left">
                                  <p><strong>Product:</strong> ${item.product.name}</p>
                                  <p><strong>Serial Number:</strong> ${item.serialNumber}</p>
                                  <p><strong>Created By:</strong> ${item.createdBy?.name || 'N/A'}</p>
                                  <p><strong>Created At:</strong> ${new Date(item.createdAt).toLocaleString()}</p>
                                </div>
                              `,
                              icon: 'info',
                              confirmButtonText: 'Close'
                            });
                          }}
                          title="View details"
                        >
                          <FaEye size={18} />
                        </button>
                        <button
                          className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                          onClick={() => handleDelete(item)}
                          title="Delete serial number"
                        >
                          <FaTrash size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-500">
                    <div className="flex flex-col items-center">
                      <FaBarcode className="text-6xl text-gray-300 mb-4" />
                      <p className="text-lg">No serial numbers found</p>
                      <p className="text-sm">Add your first serial numbers to get started</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Simple Pagination Info */}
        <div className="flex justify-between items-center mt-6">
          <div className="text-sm text-gray-600">
            Showing {data.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{' '}
            {Math.min(currentPage * itemsPerPage, data.length)} of {data.length} serial numbers
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Previous
            </button>
            <span className="px-4 py-2 bg-orange-100 text-orange-800 rounded-lg font-medium">
              Page {currentPage}
            </span>
            <button
              onClick={() => setCurrentPage(prev => prev + 1)}
              disabled={data.length < itemsPerPage}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
