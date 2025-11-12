"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaEdit, FaTrash, FaSearch, FaUserShield, FaIdCard } from "react-icons/fa";

export default function EmployeeListPage() {
  const router = useRouter();
  
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    userName: "",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phoneNumber: "",
    role: "",
  });

  useEffect(() => {
    fetchEmployees();
    fetchRoles();
  }, []);

  const fetchEmployees = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch('/api/employees', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setEmployees(result.employees || []);
      } else {
        Swal.fire("Error", result.message || "Failed to fetch employees!", "error");
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
      Swal.fire("Error", "Something went wrong while fetching employees!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const response = await fetch('/api/employee-roles', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const result = await response.json();
      if (result.success) {
        setRoles(result.roles || []);
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const userName = emp.userName || "";
    const firstName = emp.firstName || "";
    const lastName = emp.lastName || "";
    const email = emp.email || "";
    return userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
           firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
           lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
           email.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleOpenAddModal = () => {
    setShowAddModal(true);
    setEditingEmployee(null);
    resetForm();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setEditingEmployee(null);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      userName: "",
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
      role: "",
    });
  };

  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setShowAddModal(true);
    setFormData({
      userName: employee.userName,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      password: "",
      confirmPassword: "",
      phoneNumber: employee.phoneNumber || "",
      role: employee.role?._id || "",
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

    if (!formData.userName.trim() || !formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.role) {
      Swal.fire("Error", "Please fill in all required fields!", "error");
      return;
    }

    if (!editingEmployee && !formData.password) {
      Swal.fire("Error", "Password is required for new employees!", "error");
      return;
    }

    if (formData.password && formData.password !== formData.confirmPassword) {
      Swal.fire("Error", "Passwords do not match!", "error");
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

      const url = editingEmployee ? '/api/employees/' + editingEmployee._id : '/api/employees';
      const method = editingEmployee ? 'PUT' : 'POST';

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
        Swal.fire("Success", "Employee " + (editingEmployee ? 'updated' : 'added') + " successfully!", "success");
        handleCloseModal();
        fetchEmployees();
      } else {
        Swal.fire("Error", result.message || "Failed to " + (editingEmployee ? 'update' : 'add') + " employee!", "error");
      }
    } catch (error) {
      console.error('Error submitting employee:', error);
      Swal.fire("Error", "Something went wrong. Please try again!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (employee) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete employee: ' + (employee.userName || 'this employee') + '?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem("adminToken");
        const response = await fetch('/api/employees/' + employee._id, {
          method: 'DELETE',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });

        const deleteResult = await response.json();

        if (deleteResult.success) {
          Swal.fire("Deleted!", "Employee has been deleted.", "success");
          fetchEmployees();
        } else {
          Swal.fire("Error", deleteResult.message || "Failed to delete employee!", "error");
        }
      } catch (error) {
        console.error('Error deleting employee:', error);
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
            <p className="mt-4 text-gray-600">Loading employees...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-orange-600 mb-2">List of Items</h1>
        
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Show</span>
            <select className="border border-gray-300 rounded px-2 py-1 text-sm">
              <option>10</option>
              <option>25</option>
              <option>50</option>
              <option>100</option>
            </select>
            <span className="text-sm text-gray-600">entries</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <span className="text-sm text-gray-600 mr-2">Search:</span>
              <input
                type="text"
                className="border border-gray-300 rounded px-3 py-1 text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition text-sm"
            >
              <FaPlus /> Add new
            </button>
          </div>
        </div>
      </div>

      {/* Employees Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-gray-200">
        <table className="min-w-full text-left text-sm text-gray-700">
          <thead className="bg-gray-100 border-b">
            <tr>
              {["UserName", "Name", "Email", "PhoneNumber", "Role", "Action"].map((head) => (
                <th key={head} className="px-6 py-3 font-medium text-gray-700">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.length > 0 ? (
              filteredEmployees.map((employee, index) => (
                <tr
                  key={employee._id}
                  className="border-b hover:bg-gray-50 transition"
                >
                  <td className="px-6 py-4">{employee.userName}</td>
                  <td className="px-6 py-4 font-semibold">{employee.firstName} {employee.lastName}</td>
                  <td className="px-6 py-4">{employee.email}</td>
                  <td className="px-6 py-4">{employee.phoneNumber || '-'}</td>
                  <td className="px-6 py-4">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                      {employee.role?.roleName || 'No Role'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        className="p-2 bg-gray-200 hover:bg-gray-300 rounded transition"
                        title="View role"
                      >
                        <FaUserShield size={16} />
                      </button>
                      <button
                        className="p-2 bg-gray-200 hover:bg-gray-300 rounded transition"
                        onClick={() => handleEdit(employee)}
                        title="Edit employee"
                      >
                        <FaEdit size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                  No employees found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-gray-700 mb-4">
              {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Role *</label>
                <select
                  name="role"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.role}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                >
                  <option value="">-- Select Role --</option>
                  {roles.map((role) => (
                    <option key={role._id} value={role._id}>
                      {role.roleName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">UserName *</label>
                <input
                  type="text"
                  name="userName"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.userName}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">First name *</label>
                <input
                  type="text"
                  name="firstName"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Last name *</label>
                <input
                  type="text"
                  name="lastName"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Password {editingEmployee ? '(leave blank to keep current)' : '*'}
                </label>
                <input
                  type="password"
                  name="password"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.password}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required={!editingEmployee}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Confirm password {editingEmployee && !formData.password ? '' : '*'}
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required={!editingEmployee || formData.password}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Email *</label>
                <input
                  type="email"
                  name="email"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Phone Number</label>
                <input
                  type="text"
                  name="phoneNumber"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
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
                      {editingEmployee ? 'Updating...' : 'Registering...'}
                    </>
                  ) : (
                    <>
                      {editingEmployee ? 'Update' : 'Register'}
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
