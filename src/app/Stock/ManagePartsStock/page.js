"use client";
import React, { useState } from "react";
import Swal from "sweetalert2";

const initialParts = [
    { id: 1, name: "Seed Drill Blade", quantity: 50 },
    { id: 2, name: "Power Harrow Tine", quantity: 30 },
    { id: 3, name: "Rotavator Shaft", quantity: 20 },
];

export default function ManagePartsStock() {
    const [parts, setParts] = useState(initialParts);

    const handleAddStock = async (part) => {
        const { value: qtyToAdd } = await Swal.fire({
            title: `Add Stock for ${part.name}`,
            input: "number",
            inputLabel: "Enter Quantity to Add",
            inputValue: 0,
            inputAttributes: {
                min: 1,
                step: 1,
            },
            showCancelButton: true,
            confirmButtonText: "Add Stock",
        });

        if (qtyToAdd && !isNaN(qtyToAdd) && qtyToAdd > 0) {
            const updated = parts.map((p) =>
                p.id === part.id
                    ? { ...p, quantity: p.quantity + parseInt(qtyToAdd) }
                    : p
            );
            setParts(updated);
            Swal.fire("Added", "Stock updated successfully!", "success");
        }
    };

    const handleDelete = (id) => {
        Swal.fire({
            title: "Are you sure?",
            text: "This part will be removed!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Delete",
        }).then((result) => {
            if (result.isConfirmed) {
                const updated = parts.filter((p) => p.id !== id);
                setParts(updated);
                Swal.fire("Deleted!", "Part removed.", "success");
            }
        });
    };

    const handleAddNewPart = async () => {
        const { value: formValues } = await Swal.fire({
            title: "Add New Part",
            html: `
        <input id="newPartName" class="swal2-input" placeholder="Part Name" />
        <input id="newPartQty" class="swal2-input" type="number" min="1" placeholder="Initial Quantity" />
      `,
            focusConfirm: false,
            preConfirm: () => {
                const name = document.getElementById("newPartName").value.trim();
                const qty = parseInt(document.getElementById("newPartQty").value.trim());
                if (!name || isNaN(qty) || qty <= 0) {
                    Swal.showValidationMessage("Please enter a valid part name and quantity");
                }
                return { name, quantity: qty };
            },
        });

        if (formValues) {
            const newPart = {
                id: Date.now(),
                name: formValues.name,
                quantity: formValues.quantity,
            };
            setParts([...parts, newPart]);
            Swal.fire("Success", "New part added to stock!", "success");
        }
    };

    return (
        <div className="max-w-7xl mx-auto bg-white shadow-xl rounded-2xl p-8 space-y-12">
            <div className="max-w-5xl mx-auto p-6 py-10">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-indigo-700">Manage Parts Stock</h1>
                    <button
                        onClick={handleAddNewPart}
                        className="bg-indigo-600 text-white px-4 py-2 text-sm rounded hover:bg-indigo-700"
                    >
                        + Add New Part
                    </button>
                </div>

                <div className="overflow-x-auto bg-white rounded-xl shadow">
                    <table className="min-w-full text-sm text-left">
                        <thead className="bg-indigo-100 text-indigo-700 uppercase text-xs">
                            <tr>
                                <th className="p-4">Part Name</th>
                                <th className="p-4">Quantity</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {parts.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="p-4 text-center text-gray-400">
                                        No parts available.
                                    </td>
                                </tr>
                            ) : (
                                parts.map((part) => (
                                    <tr key={part.id} className="border-t">
                                        <td className="p-4 font-medium">{part.name}</td>
                                        <td className="p-4">{part.quantity}</td>
                                        <td className="p-4 text-right space-x-2">
                                            <button
                                                onClick={() => handleAddStock(part)}
                                                className="text-sm px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                                            >
                                                Add Stock
                                            </button>
                                            <button
                                                onClick={() => handleDelete(part.id)}
                                                className="text-sm px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
