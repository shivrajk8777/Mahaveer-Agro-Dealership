"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaEdit, FaTrash, FaSearch } from "react-icons/fa";

export default function ProductCategoryPage() {
  const router = useRouter();
  
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/product-categories', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setCategories(result.categories || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch categories!", "error");
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      Swal.fire("Error", "Something went wrong while fetching categories!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCategories = categories.filter((category) => {
    const name = category.name || "";
    const description = category.description || "";
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           description.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleOpenAddModal = () => {
    setShowAddModal(true);
    setEditingCategory(null);
    resetForm();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingCategory(null);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
    });
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setShowAddModal(true);
    setFormData({
      name: category.name,
      description: category.description || "",
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      Swal.fire("Error", "Please enter category name!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        Swal.fire("Error", "Please login first!", "error");
        router.push("/login");
        return;
      }

      const url = editingCategory ? '/api/product-categories/' + editingCategory._id : '/api/product-categories';
      const method = editingCategory ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire("Success", "Category " + (editingCategory ? 'updated' : 'added') + " successfully!", "success");
        handleCloseModal();
        fetchCategories();
      } else {
        Swal.fire("Error", result.message || "Failed to " + (editingCategory ? 'update' : 'add') + " category!", "error");
      }
    } catch (error) {
      console.error('Error submitting category:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (category) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete category: ' + (category.name || 'this category') + '?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch('/api/product-categories/' + category._id, {
          method: 'DELETE',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Category has been deleted.", "success");
          fetchCategories();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete category!", "error");
        }
      } catch (error) {
        console.error('Error deleting category:', error);
        Swal.fire("Error", "Something went wrong. Please try again!", "error");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading categories...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-orange-600 mb-2">Product Categories</h1>
        
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-4">
          <div className="relative w-full md:w-96">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search categories..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
          >
            <FaPlus /> Add Category
          </button>
        </div>
      </div>

      {/* Categories Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
            <tr>
              {["Category Name", "Description", "Created By", "Actions"].map((head) => (
                <th key={head} className="px-6 py-4">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredCategories.length > 0 ? (
              filteredCategories.map((category, index) => (
                <tr
                  key={category._id}
                  className={(index % 2 === 0 ? "bg-orange-50" : "bg-white") + " border-b hover:bg-orange-100 transition"}
                >
                  <td className="px-6 py-4 font-medium text-green-600">{category.name}</td>
                  <td className="px-6 py-4">{category.description || '-'}</td>
                  <td className="px-6 py-4">{category.createdBy?.name || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                        onClick={() => handleEdit(category)}
                        title="Edit category"
                      >
                        <FaEdit size={18} />
                      </button>
                      <button
                        className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                        onClick={() => handleDelete(category)}
                        title="Delete category"
                      >
                        <FaTrash size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                  No categories found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-orange-700 mb-4">
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Category Name *</label>
                <input
                  type="text"
                  name="name"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Description</label>
                <textarea
                  name="description"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={"flex-1 px-6 py-2 rounded-lg text-white transition flex items-center justify-center gap-2 " + (isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700')}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      {editingCategory ? 'Updating...' : 'Adding...'}
                    </>
                  ) : (
                    <>
                      <FaPlus />
                      {editingCategory ? 'Update Category' : 'Add Category'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
