"use client";
import { useState } from "react";
import Swal from "sweetalert2";

export default function AllSpares() {
  const [spares, setSpares] = useState([
    { id: 1, name: "Hydraulic Pump" },
    { id: 2, name: "Rotavator Blade" },
    { id: 3, name: "Clutch Plate" },
    { id: 4, name: "Air Filter" },
  ]);

  // Delete spare
  const handleDelete = (id) => {
    Swal.fire({
      title: "Are you sure?",
      text: "This will permanently delete the spare part!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
    }).then((result) => {
      if (result.isConfirmed) {
        setSpares(spares.filter((spare) => spare.id !== id));
        Swal.fire("Deleted!", "Spare part has been deleted.", "success");
      }
    });
  };

  return (
    <div className="p-6">
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-orange-600 mb-6">
          All Spare Parts
        </h1>

        <table className="w-full border border-gray-200">
          <thead>
            <tr className="bg-orange-500 text-white">
              <th className="p-3 border">#</th>
              <th className="p-3 border text-left">Spare Part Name</th>
              <th className="p-3 border text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {spares.length > 0 ? (
              spares.map((spare, index) => (
                <tr key={spare.id} className="hover:bg-gray-50">
                  <td className="p-3 border text-center">{index + 1}</td>
                  <td className="p-3 border">{spare.name}</td>
                  <td className="p-3 border text-center">
                    <button
                      onClick={() => handleDelete(spare.id)}
                      className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" className="p-4 text-center text-gray-500">
                  No spare parts found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
