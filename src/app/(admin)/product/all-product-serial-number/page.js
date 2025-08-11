"use client";
import { useState, useEffect } from "react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";

export default function AllProductSerialNumbers() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [filterProduct, setFilterProduct] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Sample data with date/time
  useEffect(() => {
    setData([
      { id: 1, productName: "Tractor", serialNumber: "SN001", dateTime: new Date() },
      { id: 2, productName: "Tractor", serialNumber: "SN002", dateTime: new Date() },
      { id: 3, productName: "Harvester", serialNumber: "H001", dateTime: new Date() },
      { id: 4, productName: "Harvester", serialNumber: "H002", dateTime: new Date() },
      { id: 5, productName: "Plough", serialNumber: "P001", dateTime: new Date() },
      { id: 6, productName: "Plough", serialNumber: "P002", dateTime: new Date() },
      { id: 6, productName: "Plough", serialNumber: "P002", dateTime: new Date() },
      { id: 6, productName: "Plough", serialNumber: "P002", dateTime: new Date() },
      { id: 6, productName: "Plough", serialNumber: "P002", dateTime: new Date() },
      { id: 6, productName: "Plough", serialNumber: "P002", dateTime: new Date() },
      { id: 6, productName: "Plough", serialNumber: "P002", dateTime: new Date() },
    ]);
  }, []);

  const filteredData = data.filter((item) => {
    const matchesSearch =
      item.productName.toLowerCase().includes(search.toLowerCase()) ||
      item.serialNumber.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      !filterProduct || item.productName === filterProduct;
    return matchesSearch && matchesFilter;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filteredData.map(item => ({
      "Product Name": item.productName,
      "Serial Number": item.serialNumber,
      "Date & Time": item.dateTime.toLocaleString()
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Serial Numbers");
    XLSX.writeFile(workbook, "ProductSerialNumbers.xlsx");
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Product Serial Numbers", 14, 10);
    doc.autoTable({
      head: [["S.No", "Product Name", "Serial Number", "Date & Time"]],
      body: filteredData.map((item, index) => [
        index + 1,
        item.productName,
        item.serialNumber,
        item.dateTime.toLocaleString(),
      ]),
    });
    doc.save("ProductSerialNumbers.pdf");
  };

  const productOptions = [...new Set(data.map((item) => item.productName))];

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-orange-600 mb-6">
          All Product Serial Numbers
        </h1>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <input
            type="text"
            placeholder="Search by product or serial number..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 w-full md:w-1/3 outline-none focus:ring-2 focus:ring-orange-400"
          />

          <select
            value={filterProduct}
            onChange={(e) => {
              setFilterProduct(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 w-full md:w-1/4 outline-none focus:ring-2 focus:ring-orange-400"
          >
            <option value="">All Products</option>
            {productOptions.map((prod, idx) => (
              <option key={idx} value={prod}>
                {prod}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <button
              onClick={exportToExcel}
              className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg"
            >
              Export Excel
            </button>
            <button
              onClick={exportToPDF}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
            >
              Export PDF
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200">
            <thead className="bg-orange-500 text-white">
              <tr>
                <th className="px-4 py-2 border">S.No</th>
                <th className="px-4 py-2 border">Product Name</th>
                <th className="px-4 py-2 border">Serial Number</th>
                <th className="px-4 py-2 border">Date & Time</th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.length > 0 ? (
                paginatedData.map((item, index) => (
                  <tr key={item.id} className="hover:bg-gray-100">
                    <td className="px-4 py-2 border">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-4 py-2 border">{item.productName}</td>
                    <td className="px-4 py-2 border">{item.serialNumber}</td>
                    <td className="px-4 py-2 border">
                      {item.dateTime.toLocaleString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center py-4">
                    No records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-4 gap-2">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPage(i + 1)}
                className={`px-3 py-1 border rounded ${
                  currentPage === i + 1
                    ? "bg-orange-500 text-white"
                    : "bg-white"
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
