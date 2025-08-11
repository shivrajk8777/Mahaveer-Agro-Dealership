"use client";
import { useState, useEffect } from "react";
import { FaTrash, FaEdit, FaEye } from "react-icons/fa";

const sampleProducts = [
  {
    id: 1,
    productName: "Tractor Model A",
    productSerial: "TSN001",
    parts: [
      { serial: "PSN001", name: "Engine" },
      { serial: "PSN002", name: "Gearbox" },
    ],
  },
  {
    id: 2,
    productName: "Harvester Model B",
    productSerial: "HSN001",
    parts: [{ serial: "PSN003", name: "Hydraulic Pump" }],
  },
  {
    id: 3,
    productName: "Seeder Model C",
    productSerial: "SSN001",
    parts: [],
  },
];

export default function AllCreatedProducts() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [filterProduct, setFilterProduct] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;

  useEffect(() => {
    setProducts(sampleProducts);
  }, []);

  const filtered = products.filter((prod) => {
    const matchesSearch =
      prod.productName.toLowerCase().includes(search.toLowerCase()) ||
      prod.productSerial.toLowerCase().includes(search.toLowerCase()) ||
      prod.parts.some((p) =>
        p.serial.toLowerCase().includes(search.toLowerCase())
      ) ||
      prod.parts.some((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      );

    const matchesFilter = !filterProduct || prod.productName === filterProduct;

    return matchesSearch && matchesFilter;
  });

  const pageCount = Math.ceil(filtered.length / itemsPerPage);
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const productOptions = [...new Set(products.map((p) => p.productName))];

  const handleDelete = (id) => {
    if (confirm("Are you sure you want to delete this product?")) {
      setProducts(products.filter((p) => p.id !== id));
      if (
        (currentPage - 1) * itemsPerPage >=
          filtered.length - 1 &&
        currentPage > 1
      ) {
        setCurrentPage(currentPage - 1);
      }
    }
  };

  const handleView = (product) => {
    alert(`View clicked for: ${product.productName}`);
  };

  const handleEdit = (product) => {
    alert(`Edit clicked for: ${product.productName}`);
  };

  return (
    <div className="max-w-6xl mx-auto p-8 bg-white rounded-3xl shadow-lg mt-10">
      <h1 className="text-2xl font-bold text-orange-700 mb-4">
        All Created Products
      </h1>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
        <input
          type="text"
          placeholder="Search products, serial numbers, parts..."
          className="flex-grow border border-orange-300 rounded-lg px-4 py-3 text-lg
            placeholder-orange-400 focus:outline-none focus:ring-4 focus:ring-orange-400 hover:shadow-md transition"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
        />
        <select
          className="border border-orange-300 rounded-lg px-4 py-3 text-lg
            focus:outline-none focus:ring-4 focus:ring-orange-400 hover:shadow-md transition cursor-pointer"
          value={filterProduct}
          onChange={(e) => {
            setFilterProduct(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="">All Products</option>
          {productOptions.map((prod, i) => (
            <option key={i} value={prod}>
              {prod}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl">
        <table className="min-w-full text-left text-gray-700">
          <thead className="bg-orange-500 text-white uppercase text-sm">
            <tr>
              <th className="px-6 py-3">S.No</th>
              <th className="px-6 py-3">Product Name</th>
              <th className="px-6 py-3">Product Serial</th>
              <th className="px-6 py-3">Parts</th>
              <th className="px-6 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length > 0 ? (
              paginated.map((prod, idx) => (
                <tr
                  key={prod.id}
                  className="border-b hover:bg-orange-50 transition"
                >
                  <td className="px-6 py-3">
                    {(currentPage - 1) * itemsPerPage + idx + 1}
                  </td>
                  <td className="px-6 py-3 font-semibold">{prod.productName}</td>
                  <td className="px-6 py-3">{prod.productSerial}</td>
                  <td className="px-6 py-3">
                    {prod.parts.length > 0 ? (
                      <ul className="list-disc list-inside space-y-1 max-w-xs">
                        {prod.parts.map((p, i) => (
                          <li key={i}>
                            <span className="font-semibold">{p.name}</span> -{" "}
                            {p.serial}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-gray-400 italic">No parts</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-center flex justify-center gap-4">
                    <button
                      onClick={() => handleView(prod)}
                      className="p-2 rounded-md text-blue-600 hover:bg-blue-100 hover:text-blue-800 transition"
                      title="View Product"
                    >
                      <FaEye size={18} />
                    </button>
                    <button
                      onClick={() => handleEdit(prod)}
                      className="p-2 rounded-md text-yellow-600 hover:bg-yellow-100 hover:text-yellow-800 transition"
                      title="Edit Product"
                    >
                      <FaEdit size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(prod.id)}
                      className="p-2 rounded-md text-red-600 hover:bg-red-100 hover:text-red-800 transition"
                      title="Delete Product"
                    >
                      <FaTrash size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center py-8 text-gray-500">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {pageCount > 1 && (
        <div className="flex justify-center gap-3 mt-6">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-orange-300 text-orange-900 rounded-lg hover:bg-orange-400 disabled:opacity-50"
          >
            Prev
          </button>
          {[...Array(pageCount)].map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentPage(i + 1)}
              className={`px-4 py-2 rounded-lg ${
                currentPage === i + 1
                  ? "bg-orange-600 text-white"
                  : "bg-orange-200 text-orange-800 hover:bg-orange-300"
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, pageCount))}
            disabled={currentPage === pageCount}
            className="px-4 py-2 bg-orange-300 text-orange-900 rounded-lg hover:bg-orange-400 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
