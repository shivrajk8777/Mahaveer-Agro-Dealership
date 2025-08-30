"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaTrash, FaEdit, FaEye, FaSpinner, FaPlus } from "react-icons/fa";
import Swal from "sweetalert2";

export default function AllCreatedProducts() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterProduct, setFilterProduct] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [availableProducts, setAvailableProducts] = useState([]);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchProducts();
    fetchAvailableProducts();
  }, [currentPage, search, filterProduct]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login');
        return;
      }

      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        search: search
      });
      
      if (filterProduct) {
        params.append('productId', filterProduct);
      }
      
      const response = await fetch(`/api/created-products?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const result = await response.json();
      
      if (result.success) {
        setProducts(result.data || []);
        setTotalPages(result.pagination?.pages || 1);
        setTotalProducts(result.pagination?.total || 0);
      } else {
        console.error('Failed to fetch products:', result.message);
        if (result.message && result.message.includes('401')) {
          router.push('/login');
        }
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      
      // Handle authentication errors
      if (error.message && error.message.includes('401')) {
        Swal.fire({
          icon: 'error',
          title: 'Authentication Error',
          text: 'Please login again.',
          confirmButtonColor: '#ea580c'
        }).then(() => {
          router.push('/login');
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Failed to load products. Please refresh the page.',
          confirmButtonColor: '#ea580c'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableProducts = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        return;
      }

      const response = await fetch('/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const result = await response.json();
      
      if (result.success) {
        // Filter only active products for dropdown
        const activeProducts = (result.products || []).filter(p => p.isActive);
        setAvailableProducts(activeProducts);
      }
    } catch (error) {
      console.error('Error fetching available products:', error);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ea580c',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
          Swal.fire({
            icon: 'error',
            title: 'Authentication Error',
            text: 'Please login again.',
            confirmButtonColor: '#ea580c'
          });
          return;
        }

        const response = await fetch(`/api/created-products/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (data.success) {
          Swal.fire({
            icon: 'success',
            title: 'Deleted!',
            text: 'Product has been deleted.',
            confirmButtonColor: '#ea580c'
          });
          fetchProducts(); // Refresh the list
        } else {
          throw new Error(data.message);
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.message || 'Failed to delete product.',
          confirmButtonColor: '#ea580c'
        });
      }
    }
  };

  const handleView = (product) => {
    if (!product) return;
    
    const productName = product.product?.name || 'Unknown Product';
    const productSerial = product.productSerial || 'N/A';
    const createdBy = product.createdBy?.name || 'Unknown User';
    const createdDate = product.createdAt ? new Date(product.createdAt).toLocaleDateString() : 'Unknown Date';
    const spareParts = product.spareParts || [];
    
    Swal.fire({
      title: productName,
      html: `
        <div class="text-left">
          <p><strong>Product Serial:</strong> ${productSerial}</p>
          <p><strong>Created By:</strong> ${createdBy}</p>
          <p><strong>Created:</strong> ${createdDate}</p>
          ${spareParts.length > 0 ? `
            <p><strong>Spare Parts:</strong></p>
            <ul class="list-disc list-inside">
              ${spareParts.map(spare => 
                `<li>${spare.spareName || 'Unknown'} - ${spare.spareSerial || 'Unknown'}</li>`
              ).join('')}
            </ul>
          ` : '<p><strong>Spare Parts:</strong> None</p>'}
        </div>
      `,
      confirmButtonColor: '#ea580c',
      width: '600px'
    });
  };

  const handleEdit = (product) => {
    Swal.fire({
      icon: 'info',
      title: 'Edit Feature',
      text: 'Edit functionality is coming soon.',
      confirmButtonColor: '#ea580c'
    });
  };

  return (
    <div className="max-w-6xl mx-auto p-8 bg-white rounded-3xl shadow-lg mt-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-orange-700">
          All Created Products
        </h1>
        <button
          onClick={() => router.push('/product/create-product')}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition flex items-center gap-2"
        >
          <FaPlus /> Create Product
        </button>
      </div>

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
           {availableProducts.map((product) => (
             <option key={product._id} value={product._id}>
               {product.name}
             </option>
           ))}
         </select>
      </div>

             {/* Products Table */}
       <div className="overflow-x-auto bg-white rounded-xl shadow-xl">
         {loading ? (
           <div className="flex items-center justify-center py-8">
             <FaSpinner className="animate-spin text-2xl text-orange-500 mr-3" />
             <span className="text-lg text-gray-600">Loading products...</span>
           </div>
         ) : (
           <table className="min-w-full text-left text-gray-700">
             <thead className="bg-orange-500 text-white uppercase text-sm">
               <tr>
                 <th className="px-6 py-3">S.No</th>
                 <th className="px-6 py-3">Product Name</th>
                 <th className="px-6 py-3">Product Serial</th>
                 <th className="px-6 py-3">Spare Parts</th>
                 <th className="px-6 py-3">Created By</th>
                 <th className="px-6 py-3">Created Date</th>
                 <th className="px-6 py-3 text-center">Actions</th>
               </tr>
             </thead>
             <tbody>
               {products.length > 0 ? (
                 products.map((prod, idx) => (
                   <tr
                     key={prod._id}
                     className="border-b hover:bg-orange-50 transition"
                   >
                     <td className="px-6 py-3">
                       {(currentPage - 1) * itemsPerPage + idx + 1}
                     </td>
                     <td className="px-6 py-3">
                       <div className="flex items-center space-x-2">
                         {prod.product?.image && (
                           <img 
                             src={prod.product.image} 
                             alt={prod.product?.name || 'Product'}
                             className="w-8 h-8 object-cover rounded border"
                             onError={(e) => {
                               e.target.style.display = 'none';
                             }}
                           />
                         )}
                         <span className="font-semibold">{prod.product?.name || 'Unknown Product'}</span>
                       </div>
                     </td>
                     <td className="px-6 py-3 font-mono text-sm">
                       {prod.productSerial || 'N/A'}
                     </td>
                     <td className="px-6 py-3">
                       {prod.spareParts && prod.spareParts.length > 0 ? (
                         <ul className="list-disc list-inside space-y-1 max-w-xs">
                           {prod.spareParts.map((spare, i) => (
                             <li key={i} className="text-sm">
                               <span className="font-semibold">{spare.spareName || 'Unknown'}</span> -{" "}
                               <span className="font-mono">{spare.spareSerial || 'Unknown'}</span>
                             </li>
                           ))}
                         </ul>
                       ) : (
                         <span className="text-gray-400 italic">No spare parts</span>
                       )}
                     </td>
                     <td className="px-6 py-3 text-sm">
                       {prod.createdBy?.name || 'Unknown User'}
                     </td>
                     <td className="px-6 py-3 text-sm">
                       {prod.createdAt ? new Date(prod.createdAt).toLocaleDateString() : 'Unknown Date'}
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
                         onClick={() => handleDelete(prod._id)}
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
                   <td colSpan="7" className="text-center py-8 text-gray-500">
                     No products found.
                   </td>
                 </tr>
               )}
             </tbody>
           </table>
         )}
       </div>

             {/* Pagination Controls */}
       {totalPages > 1 && (
         <div className="flex justify-center gap-3 mt-6">
           <button
             onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
             disabled={currentPage === 1}
             className="px-4 py-2 bg-orange-300 text-orange-900 rounded-lg hover:bg-orange-400 disabled:opacity-50"
           >
             Prev
           </button>
           {[...Array(totalPages)].map((_, i) => (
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
             onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
             disabled={currentPage === totalPages}
             className="px-4 py-2 bg-orange-300 text-orange-900 rounded-lg hover:bg-orange-400 disabled:opacity-50"
           >
             Next
           </button>
         </div>
       )}
       
       {/* Total Count */}
       <div className="text-center mt-4 text-gray-600">
         Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalProducts)} of {totalProducts} products
       </div>
    </div>
  );
}
