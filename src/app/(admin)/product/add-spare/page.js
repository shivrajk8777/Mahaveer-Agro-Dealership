"use client";
import { useState } from "react";
import Swal from "sweetalert2";

export default function AddSpare() {
  const [spareName, setSpareName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!spareName.trim()) {
      Swal.fire("Error", "Please enter a spare part name", "error");
      return;
    }

    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      Swal.fire("Success", "Spare part added successfully", "success");
      setSpareName("");
    }, 1000);
  };

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-orange-600 mb-6">
          Add Spare
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Spare Part Name */}
          <div>
            <label className="block font-medium mb-1">Spare Part Name</label>
            <input
              type="text"
              value={spareName}
              onChange={(e) => setSpareName(e.target.value)}
              placeholder="Enter spare part name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="bg-orange-500 hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-lg shadow w-full"
          >
            {loading ? "Saving..." : "Add Spare"}
          </button>
        </form>
      </div>
    </div>
  );
}
