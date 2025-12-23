import { FaEye, FaUser, FaFileInvoice, FaClock, FaArrowRight, FaEdit } from "react-icons/fa";
import { useRouter } from "next/navigation";

export default function EnquiryTable({
    paginatedEnquiries,
    filteredEnquiries,
    itemsPerPage,
    currentPage,
    totalPages,
    statusOptions,
    onPageChange,
    onItemsPerPageChange,
    onView,
    onSchedule,
    onForwardToReview,
    onEdit,
    hideCustomerColumns = false,
    limitedActions = false,
    hideViewCustomerButton = false,
    totalItems = 0
}) {
    const router = useRouter();

    const getStatusBadge = (status) => {
        const statusObj = statusOptions.find(s => s.value === status);
        return statusObj ? statusObj : statusOptions[0];
    };

    return (
        <>
            <div className="overflow-x-auto bg-white rounded-xl shadow-xl border border-orange-200">
                <table className="min-w-full text-left text-sm text-gray-700">
                    <thead className="bg-gradient-to-r from-orange-400 to-orange-500 text-white uppercase text-xs">
                        <tr>
                            <th className="px-6 py-4">Enquiry #</th>
                            {!hideCustomerColumns && <th className="px-6 py-4">Customer Name</th>}
                            <th className="px-6 py-4">Products</th>
                            <th className="px-6 py-4">Spares</th>
                            {!hideCustomerColumns && <th className="px-6 py-4">Phone</th>}
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Remarks</th>
                            <th className="px-6 py-4">Items Count</th>
                            <th className="px-6 py-4">Total Amount</th>
                            <th className="px-6 py-4">Employee</th>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedEnquiries.length > 0 ? (
                            paginatedEnquiries.map((enquiry, index) => (
                                <tr
                                    key={enquiry._id}
                                    className={(index % 2 === 0 ? "bg-orange-50" : "bg-white") + " border-b hover:bg-orange-100 transition"}
                                >
                                    <td className="px-6 py-4 font-bold text-orange-600">{enquiry.enquiryNumber || 'N/A'}</td>
                                    {!hideCustomerColumns && <td className="px-6 py-4 font-medium text-green-600">{enquiry.name}</td>}
                                    <td className="px-6 py-4">
                                        {enquiry.products && enquiry.products.length > 0
                                            ? enquiry.products.map((p) => (p.product?.name || 'Product')).join(', ')
                                            : 'No products'}
                                    </td>
                                    <td className="px-6 py-4">
                                        {enquiry.spares && enquiry.spares.length > 0
                                            ? enquiry.spares.map((s) => (s.spare?.name || 'Spare')).join(', ')
                                            : 'No spares'}
                                    </td>
                                    {!hideCustomerColumns && <td className="px-6 py-4">{enquiry.phone}</td>}
                                    <td className="px-6 py-4">
                                        <span className={"inline-block px-3 py-1 rounded-full text-xs font-semibold " + getStatusBadge(enquiry.status).color}>
                                            {getStatusBadge(enquiry.status).label}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-xs max-w-xs truncate" title={enquiry.remarks || ''}>
                                        {enquiry.remarks || '-'}
                                    </td>
                                    <td className="px-6 py-4">{(enquiry.products?.length || 0) + (enquiry.spares?.length || 0)} items</td>
                                    <td className="px-6 py-4 font-semibold text-green-600">
                                        ₹{(
                                            (enquiry.products?.reduce((sum, p) => sum + ((p.finalPrice || 0) * (p.quantity || 1)), 0) || 0) +
                                            (enquiry.spares?.reduce((sum, s) => sum + ((s.finalPrice || 0) * (s.quantity || 1)), 0) || 0)
                                        ).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-purple-600 font-medium">
                                            {enquiry.assignedTo
                                                ? (enquiry.assignedTo.name || `${enquiry.assignedTo.firstName} ${enquiry.assignedTo.lastName}`)
                                                : 'Not Assigned'
                                            }
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">{new Date(enquiry.createdAt).toLocaleDateString()}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <button
                                                className="text-blue-500 hover:text-blue-700 transition transform hover:scale-110"
                                                onClick={() => onView(enquiry)}
                                                title="View enquiry"
                                            >
                                                <FaEye size={18} />
                                            </button>
                                            {!hideViewCustomerButton && (
                                                <button
                                                    className="text-teal-500 hover:text-teal-700 transition transform hover:scale-110"
                                                    onClick={() => router.push(`/enquiry/customer/${encodeURIComponent(enquiry.phone)}`)}
                                                    title="View Customer Details"
                                                >
                                                    <FaUser size={18} />
                                                </button>
                                            )}
                                            {!limitedActions && (
                                                <>
                                                    <button
                                                        className="text-purple-500 hover:text-purple-700 transition transform hover:scale-110"
                                                        onClick={() => router.push(`/enquiry/brochure/${enquiry._id}`)}
                                                        title="Generate Quotation Bill"
                                                    >
                                                        <FaFileInvoice size={18} />
                                                    </button>
                                                    <button
                                                        className="text-indigo-500 hover:text-indigo-700 transition transform hover:scale-110"
                                                        onClick={() => onSchedule(enquiry)}
                                                        title="Schedule Notification"
                                                    >
                                                        <FaClock size={18} />
                                                    </button>
                                                    {enquiry.status !== 'under-review' && (
                                                        <>
                                                            <button
                                                                className="text-green-500 hover:text-green-700 transition transform hover:scale-110"
                                                                onClick={() => onForwardToReview(enquiry)}
                                                                title="Forward to Review"
                                                            >
                                                                <FaArrowRight size={18} />
                                                            </button>
                                                            <button
                                                                className="text-orange-500 hover:text-orange-700 transition transform hover:scale-110"
                                                                onClick={() => onEdit(enquiry)}
                                                                title="Edit enquiry"
                                                            >
                                                                <FaEdit size={18} />
                                                            </button>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                            {enquiry.status === 'under-review' && (
                                                <span className="text-sm text-gray-500 italic">Under Review</span>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="11" className="px-6 py-8 text-center text-gray-500">
                                    No enquiries found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            {totalItems > 0 && (
                <div className="mt-4 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg shadow">
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-600">Items per page:</span>
                        <select
                            value={itemsPerPage}
                            onChange={(e) => onItemsPerPageChange(e.target.value)}
                            className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        >
                            <option value="10">10</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
                        </select>
                        <span className="text-sm text-gray-600">
                            Showing {Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)} - {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
                        </span>
                    </div>

                    {itemsPerPage !== 'all' && totalPages > 1 && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => onPageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className={`px-3 py-1 rounded-lg ${currentPage === 1
                                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-orange-500 text-white hover:bg-orange-600'
                                    }`}
                            >
                                Previous
                            </button>

                            <div className="flex gap-1">
                                {[...Array(totalPages)].map((_, i) => {
                                    const page = i + 1;
                                    // Show first page, last page, current page, and pages around current
                                    if (
                                        page === 1 ||
                                        page === totalPages ||
                                        (page >= currentPage - 1 && page <= currentPage + 1)
                                    ) {
                                        return (
                                            <button
                                                key={page}
                                                onClick={() => onPageChange(page)}
                                                className={`px-3 py-1 rounded-lg ${currentPage === page
                                                    ? 'bg-orange-500 text-white'
                                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                                    }`}
                                            >
                                                {page}
                                            </button>
                                        );
                                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                                        return <span key={page} className="px-2">...</span>;
                                    }
                                    return null;
                                })}
                            </div>

                            <button
                                onClick={() => onPageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className={`px-3 py-1 rounded-lg ${currentPage === totalPages
                                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-orange-500 text-white hover:bg-orange-600'
                                    }`}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
