import { FaPlus, FaFileExcel, FaFilePdf } from "react-icons/fa";

export default function EnquiryPageHeader({
    onOpenAddModal,
    onExportExcel,
    onExportPDF,
    canDownload = true
}) {
    return (
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-4">
            <div className="flex flex-wrap items-center justify-between w-full mb-4">
                <h4 className="text-2xl font-bold text-orange-600 mb-2">Enquiry Management</h4>
                <div className="flex gap-2">
                    <button
                        onClick={onOpenAddModal}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
                    >
                        <FaPlus /> Add Enquiry
                    </button>
                    {canDownload && (
                        <>
                            <button
                                onClick={onExportExcel}
                                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition"
                            >
                                <FaFileExcel /> Excel
                            </button>
                            <button
                                onClick={onExportPDF}
                                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition"
                            >
                                <FaFilePdf /> PDF
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
