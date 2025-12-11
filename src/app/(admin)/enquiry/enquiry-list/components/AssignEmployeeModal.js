export default function AssignEmployeeModal({
    showAssignModal,
    onClose,
    onAssign,
    selectedEmployee,
    setSelectedEmployee,
    employees,
    assigningEnquiry
}) {
    if (!showAssignModal) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md">
                <h2 className="text-xl font-bold text-orange-700 mb-4">Assign Enquiry</h2>
                <p className="text-gray-600 mb-4">
                    Assign enquiry <strong>{assigningEnquiry?.enquiryNumber}</strong> to an employee.
                </p>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-600 mb-1">Select Employee</label>
                    <select
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        value={selectedEmployee}
                        onChange={(e) => setSelectedEmployee(e.target.value)}
                    >
                        <option value="">-- Select Employee --</option>
                        {employees.map((emp) => (
                            <option key={emp._id} value={emp._id}>
                                {emp.firstName} {emp.lastName}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onAssign}
                        className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition"
                    >
                        Assign
                    </button>
                </div>
            </div>
        </div>
    );
}
