export default function ScheduleModal({
    showScheduleModal,
    onClose,
    onSchedule,
    schedulingEnquiry,
    scheduleEmployee,
    setScheduleEmployee,
    scheduleDate,
    setScheduleDate,
    scheduleTitle,
    setScheduleTitle,
    scheduleMessage,
    setScheduleMessage,
    employees,
    currentUser
}) {
    if (!showScheduleModal) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md">
                <h2 className="text-xl font-bold text-orange-700 mb-4">Schedule Notification</h2>
                <p className="text-gray-600 mb-4">
                    Schedule a reminder for enquiry <strong>{schedulingEnquiry?.enquiryNumber}</strong>.
                </p>

                <div className="space-y-4">
                    {/* Employee Selection - Admin Only */}
                    {currentUser?.role === 'admin' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">Assign To</label>
                            <select
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                value={scheduleEmployee}
                                onChange={(e) => setScheduleEmployee(e.target.value)}
                            >
                                <option value="">-- Myself / Assigned Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp._id} value={emp._id}>
                                        {emp.firstName} {emp.lastName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Date & Time</label>
                        <input
                            type="datetime-local"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            value={scheduleDate}
                            onChange={(e) => setScheduleDate(e.target.value)}
                            min={new Date().toISOString().slice(0, 16)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Title</label>
                        <input
                            type="text"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            value={scheduleTitle}
                            onChange={(e) => setScheduleTitle(e.target.value)}
                            placeholder="Notification Title"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Message</label>
                        <textarea
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            value={scheduleMessage}
                            onChange={(e) => setScheduleMessage(e.target.value)}
                            rows="3"
                            placeholder="Notification Message"
                        />
                    </div>
                </div>

                <div className="flex gap-3 mt-6">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onSchedule}
                        className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition"
                    >
                        Schedule
                    </button>
                </div>
            </div>
        </div>
    );
}
