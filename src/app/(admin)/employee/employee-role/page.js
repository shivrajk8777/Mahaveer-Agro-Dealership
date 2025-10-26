"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaEdit, FaTrash, FaSearch } from "react-icons/fa";

export default function EmployeeRolePage() {
  const router = useRouter();
  
  const [roles, setRoles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    roleName: "",
    roleDescription: "",
    websiteUser: false,
  });

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/employee-roles', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setRoles(result.roles || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch roles!", "error");
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
      Swal.fire("Error", "Something went wrong while fetching roles!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRoles = roles.filter((role) => {
    const name = role.roleName || "";
    const description = role.roleDescription || "";
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           description.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleOpenAddModal = () => {
    setShowAddModal(true);
    setEditingRole(null);
    resetForm();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingRole(null);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      roleName: "",
      roleDescription: "",
      websiteUser: false,
    });
  };

  const handleEdit = (role) => {
    setEditingRole(role);
    setShowAddModal(true);
    setFormData({
      roleName: role.roleName,
      roleDescription: role.roleDescription,
      websiteUser: role.websiteUser || false,
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.roleName.trim() || !formData.roleDescription.trim()) {
      Swal.fire("Error", "Please fill in all required fields!", "error");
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

      const url = editingRole ? '/api/employee-roles/' + editingRole._id : '/api/employee-roles';
      const method = editingRole ? 'PUT' : 'POST';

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
        Swal.fire("Success", "Role " + (editingRole ? 'updated' : 'added') + " successfully!", "success");
        handleCloseModal();
        fetchRoles();
      } else {
        Swal.fire("Error", result.message || "Failed to " + (editingRole ? 'update' : 'add') + " role!", "error");
      }
    } catch (error) {
      console.error('Error submitting role:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (role) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete role: ' + (role.roleName || 'this role') + '?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch('/api/employee-roles/' + role._id, {
          method: 'DELETE',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Role has been deleted.", "success");
          fetchRoles();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete role!", "error");
        }
      } catch (error) {
        console.error('Error deleting role:', error);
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
            <p className="mt-4 text-gray-600">Loading roles...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-orange-600 mb-2">Role List</h1>
        
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-4">
          <div className="relative w-full md:w-96">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search roles..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
          >
            <FaPlus /> Add new
          </button>
        </div>
      </div>

      {/* Roles Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
            <tr>
              {["Role Name", "Role Description", "Website User", "Action"].map((head) => (
                <th key={head} className="px-6 py-4">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRoles.length > 0 ? (
              filteredRoles.map((role, index) => (
                <tr
                  key={role._id}
                  className={(index % 2 === 0 ? "bg-orange-50" : "bg-white") + " border-b hover:bg-orange-100 transition"}
                >
                  <td className="px-6 py-4 font-medium text-green-600">{role.roleName}</td>
                  <td className="px-6 py-4">{role.roleDescription}</td>
                  <td className="px-6 py-4">
                    <span className={role.websiteUser ? "text-green-600" : "text-red-600"}>
                      {role.websiteUser ? "True" : "False"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                        onClick={() => handleEdit(role)}
                        title="Edit role"
                      >
                        <FaEdit size={18} />
                      </button>
                      <button
                        className="text-red-500 hover:text-red-700 transition transform hover:scale-110"
                        onClick={() => handleDelete(role)}
                        title="Delete role"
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
                  No roles found.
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
              {editingRole ? 'Edit Role' : 'Add New Role'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Role Name *</label>
                <input
                  type="text"
                  name="roleName"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.roleName}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Role Description *</label>
                <textarea
                  name="roleDescription"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.roleDescription}
                  onChange={handleInputChange}
                  rows="3"
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="websiteUser"
                  id="websiteUser"
                  className="w-4 h-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                  checked={formData.websiteUser}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
                <label htmlFor="websiteUser" className="text-sm font-medium text-gray-600">
                  Website User
                </label>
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
                      {editingRole ? 'Updating...' : 'Adding...'}
                    </>
                  ) : (
                    <>
                      <FaPlus />
                      {editingRole ? 'Update Role' : 'Add Role'}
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
