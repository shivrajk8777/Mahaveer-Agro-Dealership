"use client";
import { useState } from "react";
import Swal from "sweetalert2";

export default function AddSparePartsSerialNumber() {
  const [sparePartName, setSparePartName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [loading, setLoading] = useState(false);

  // Example spare parts list (replace with API data if needed)
  const sparePartsList = [
    { id: 1, name: "Hydraulic Pump" },
    { id: 2, name: "Gear Box" },
    { id: 3, name: "Clutch Plate" },
    { id: 4, name: "Oil Filter" },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!sparePartName) {
      Swal.fire("Error", "Please select a spare part", "error");
      return;
    }
    if (!serialNumber.trim()) {
      Swal.fire("Error", "Please enter serial number(s)", "error");
      return;
    }

    setLoading(true);

    // Simulate API
    setTimeout(() => {
      setLoading(false);
      Swal.fire("Success", "Spare Part Serial Number added successfully", "success");
      setSparePartName("");
      setSerialNumber("");
    }, 1000);
  };

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-orange-600 mb-6">
          Add Spare Parts Serial Number
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Select Spare Part */}
          <div>
            <label className="block font-medium mb-1">Select Spare Part</label>
            <select
              value={sparePartName}
              onChange={(e) => setSparePartName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="">-- Select Spare Part --</option>
              {sparePartsList.map((part) => (
                <option key={part.id} value={part.name}>
                  {part.name}
                </option>
              ))}
            </select>
          </div>

          {/* Serial Numbers */}
          <div>
            <label className="block font-medium mb-1">Serial Numbers</label>
            <textarea
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="Enter serial numbers separated by commas"
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-400"
            ></textarea>
            <p className="text-xs text-gray-500">
              Example: SN001, SN002, SN003
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="bg-orange-500 hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-lg shadow w-full"
          >
            {loading ? "Saving..." : "Add Serial Number"}
          </button>
        </form>
      </div>
    </div>
  );
}
