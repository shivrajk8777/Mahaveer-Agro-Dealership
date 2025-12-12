import { FaSearch } from "react-icons/fa";
import { MdRefresh } from "react-icons/md";

export default function EnquiryFilters({
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    employeeFilter,
    setEmployeeFilter,
    dateFilter,
    setDateFilter,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    statusOptions,
    employees,
    currentUser,
    onApplyFilters,
    onRemoveFilters
}) {
    return (
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-4">
            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                <div className="relative">
                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search"
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent w-50"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                    <option value="">All Status</option>
                    {statusOptions.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </select>

                {/* Employee Filter - Admin or Employee with View All Permission */}
                {(currentUser?.role === 'admin' || currentUser?.menuPermissions?.includes('EnquiryManagement.ViewAllEnquiries')) && (
                    <select
                        value={employeeFilter}
                        onChange={(e) => setEmployeeFilter(e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                        <option value="">All Employees</option>
                        {employees.map((emp) => (
                            <option key={emp._id} value={emp._id}>
                                {emp.firstName} {emp.lastName}
                            </option>
                        ))}
                    </select>
                )}

                {/* Date Filter */}
                <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="year">This Year</option>
                    <option value="custom">Custom Range</option>
                </select>

                {/* Custom Date Range */}
                {dateFilter === 'custom' && (
                    <>
                        <input
                            type="date"
                            value={customStartDate}
                            onChange={(e) => setCustomStartDate(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            placeholder="Start Date"
                        />
                        <input
                            type="date"
                            value={customEndDate}
                            onChange={(e) => setCustomEndDate(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            placeholder="End Date"
                        />
                    </>
                )}

                {/* Filter Buttons */}
                <button
                    onClick={onApplyFilters}
                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition font-medium"
                >
                    Apply Filter
                </button>
                <button
                    onClick={onRemoveFilters}
                    title=" Remove Filter"
                    className="flex items-center gap-2 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition font-medium"
                >
                    <MdRefresh size={25} />
                </button>
            </div>
        </div>
    );
}
