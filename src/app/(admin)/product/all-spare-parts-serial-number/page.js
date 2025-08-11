"use client";
import { useState, useMemo } from "react";

export default function AllSpareSerialNumbers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSpare, setFilterSpare] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const data = [
    { id: 1, spare: "Hydraulic Pump", serial: "HP-001" },
    { id: 2, spare: "Hydraulic Pump", serial: "HP-002" },
    { id: 3, spare: "Rotavator Blade", serial: "RB-101" },
    { id: 4, spare: "Rotavator Blade", serial: "RB-102" },
    { id: 5, spare: "Clutch Plate", serial: "CP-555" },
    { id: 6, spare: "Air Filter", serial: "AF-009" },
    { id: 7, spare: "Air Filter", serial: "AF-010" },
  ];

  // Filtered and searched data
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchesSearch =
        item.serial.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.spare.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter =
        filterSpare === "All" || item.spare === filterSpare;
      return matchesSearch && matchesFilter;
    });
  }, [searchTerm, filterSpare]);

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-orange-600 mb-6">
          All Spare Parts Serial Numbers
        </h1>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <input
            type="text"
            placeholder="Search by spare or serial number..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="border rounded-lg px-3 py-2 w-full md:w-1/2"
          />
          <select
            value={filterSpare}
            onChange={(e) => {
              setFilterSpare(e.target.value);
              setCurrentPage(1);
            }}
            className="border rounded-lg px-3 py-2 w-full md:w-1/4"
          >
            <option value="All">All Spares</option>
            <option value="Hydraulic Pump">Hydraulic Pump</option>
            <option value="Rotavator Blade">Rotavator Blade</option>
            <option value="Clutch Plate">Clutch Plate</option>
            <option value="Air Filter">Air Filter</option>
          </select>
        </div>

        {/* Table */}
        <table className="w-full border border-gray-200">
          <thead>
            <tr className="bg-orange-500 text-white">
              <th className="p-3 border">#</th>
              <th className="p-3 border text-left">Spare Part</th>
              <th className="p-3 border text-left">Serial Number</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, index) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="p-3 border text-center">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </td>
                  <td className="p-3 border">{item.spare}</td>
                  <td className="p-3 border">{item.serial}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" className="p-4 text-center text-gray-500">
                  No results found
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-4 gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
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
                    : "hover:bg-gray-100"
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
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
