"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { FaPlus, FaEdit, FaTrash, FaSpinner, FaMapMarkerAlt, FaCity } from "react-icons/fa";

export default function ManageLocationsPage() {
    const router = useRouter();
    const [states, setStates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    // Modal states
    const [showStateModal, setShowStateModal] = useState(false);
    const [showCityModal, setShowCityModal] = useState(false);
    const [editingState, setEditingState] = useState(null);
    const [editingCity, setEditingCity] = useState(null);
    const [selectedStateForCity, setSelectedStateForCity] = useState(null);

    // Form states
    const [stateName, setStateName] = useState("");
    const [cityName, setCityName] = useState("");

    useEffect(() => {
        fetchStates();
    }, []);

    const fetchStates = async () => {
        try {
            setLoading(true);
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch('/api/states', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (data.success) {
                setStates(data.states);
            } else {
                throw new Error(data.message || 'Failed to fetch states');
            }
        } catch (error) {
            console.error('Error fetching states:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to fetch states',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleAddState = async () => {
        if (!stateName.trim()) {
            await Swal.fire({
                title: 'Error!',
                text: 'Please enter a state name',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
            return;
        }

        try {
            setActionLoading('add-state');
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch('/api/states', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: stateName }),
            });

            const data = await response.json();

            if (data.success) {
                await Swal.fire({
                    title: 'Success!',
                    text: 'State added successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                });
                setStateName("");
                setShowStateModal(false);
                fetchStates();
            } else {
                throw new Error(data.message || 'Failed to add state');
            }
        } catch (error) {
            console.error('Error adding state:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to add state',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleUpdateState = async () => {
        if (!stateName.trim()) {
            await Swal.fire({
                title: 'Error!',
                text: 'Please enter a state name',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
            return;
        }

        try {
            setActionLoading('update-state');
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch(`/api/states/${editingState._id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: stateName }),
            });

            const data = await response.json();

            if (data.success) {
                await Swal.fire({
                    title: 'Success!',
                    text: 'State updated successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                });
                setStateName("");
                setEditingState(null);
                setShowStateModal(false);
                fetchStates();
            } else {
                throw new Error(data.message || 'Failed to update state');
            }
        } catch (error) {
            console.error('Error updating state:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to update state',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteState = async (stateId, stateName) => {
        const confirmResult = await Swal.fire({
            title: 'Delete State?',
            text: `Are you sure you want to delete ${stateName}? This will also hide all its cities.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, delete!',
        });

        if (!confirmResult.isConfirmed) return;

        try {
            setActionLoading(stateId);
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch(`/api/states/${stateId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (data.success) {
                await Swal.fire({
                    title: 'Deleted!',
                    text: 'State deleted successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                });
                fetchStates();
            } else {
                throw new Error(data.message || 'Failed to delete state');
            }
        } catch (error) {
            console.error('Error deleting state:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to delete state',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleAddCity = async () => {
        if (!cityName.trim()) {
            await Swal.fire({
                title: 'Error!',
                text: 'Please enter a city name',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
            return;
        }

        if (!selectedStateForCity) {
            await Swal.fire({
                title: 'Error!',
                text: 'Please select a state',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
            return;
        }

        try {
            setActionLoading('add-city');
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch(`/api/states/${selectedStateForCity}/cities`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: cityName }),
            });

            const data = await response.json();

            if (data.success) {
                await Swal.fire({
                    title: 'Success!',
                    text: 'City added successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                });
                setCityName("");
                setSelectedStateForCity(null);
                setShowCityModal(false);
                fetchStates();
            } else {
                throw new Error(data.message || 'Failed to add city');
            }
        } catch (error) {
            console.error('Error adding city:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to add city',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleUpdateCity = async () => {
        if (!cityName.trim()) {
            await Swal.fire({
                title: 'Error!',
                text: 'Please enter a city name',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
            return;
        }

        try {
            setActionLoading('update-city');
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch(`/api/states/${editingCity.stateId}/cities`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    cityId: editingCity.cityId,
                    name: cityName
                }),
            });

            const data = await response.json();

            if (data.success) {
                await Swal.fire({
                    title: 'Success!',
                    text: 'City updated successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                });
                setCityName("");
                setEditingCity(null);
                setShowCityModal(false);
                fetchStates();
            } else {
                throw new Error(data.message || 'Failed to update city');
            }
        } catch (error) {
            console.error('Error updating city:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to update city',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteCity = async (stateId, cityId, cityName) => {
        const confirmResult = await Swal.fire({
            title: 'Delete City?',
            text: `Are you sure you want to delete ${cityName}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, delete!',
        });

        if (!confirmResult.isConfirmed) return;

        try {
            setActionLoading(cityId);
            const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;

            const response = await fetch(`/api/states/${stateId}/cities?cityId=${cityId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (data.success) {
                await Swal.fire({
                    title: 'Deleted!',
                    text: 'City deleted successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                });
                fetchStates();
            } else {
                throw new Error(data.message || 'Failed to delete city');
            }
        } catch (error) {
            console.error('Error deleting city:', error);
            await Swal.fire({
                title: 'Error!',
                text: error.message || 'Failed to delete city',
                icon: 'error',
                confirmButtonColor: '#ef4444',
            });
        } finally {
            setActionLoading(null);
        }
    };

    const openEditStateModal = (state) => {
        setEditingState(state);
        setStateName(state.name);
        setShowStateModal(true);
    };

    const openEditCityModal = (stateId, city) => {
        setEditingCity({ stateId, cityId: city._id, cityName: city.name });
        setCityName(city.name);
        setShowCityModal(true);
    };

    const closeStateModal = () => {
        setShowStateModal(false);
        setEditingState(null);
        setStateName("");
    };

    const closeCityModal = () => {
        setShowCityModal(false);
        setEditingCity(null);
        setCityName("");
        setSelectedStateForCity(null);
    };

    // Filter states based on search
    const filteredStates = states.filter((state) =>
        state.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        state.cities.some(city => city.name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <FaSpinner className="text-4xl text-orange-600 animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Loading locations...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-6 py-10 bg-white rounded-xl shadow-md mt-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-orange-700 flex items-center gap-2">
                    <FaMapMarkerAlt /> Manage States & Cities
                </h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowCityModal(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                        <FaCity /> Add City
                    </button>
                    <button
                        onClick={() => setShowStateModal(true)}
                        className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition flex items-center gap-2"
                    >
                        <FaPlus /> Add State
                    </button>
                </div>
            </div>

            <div className="mb-4">
                <input
                    type="text"
                    placeholder="Search states or cities..."
                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="space-y-4">
                {filteredStates.length === 0 ? (
                    <div className="text-center p-8 text-gray-500">
                        {searchTerm ? 'No states or cities found matching your search.' : 'No states found. Add your first state!'}
                    </div>
                ) : (
                    filteredStates.map((state) => (
                        <div key={state._id} className="border rounded-lg p-4 hover:shadow-md transition">
                            <div className="flex justify-between items-center mb-3">
                                <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                                    <FaMapMarkerAlt className="text-orange-600" />
                                    {state.name}
                                    <span className="text-sm text-gray-500">({state.cities.length} cities)</span>
                                </h2>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => openEditStateModal(state)}
                                        className="p-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                                        title="Edit State"
                                    >
                                        <FaEdit />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteState(state._id, state.name)}
                                        disabled={actionLoading === state._id}
                                        className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition disabled:opacity-50"
                                        title="Delete State"
                                    >
                                        {actionLoading === state._id ? <FaSpinner className="animate-spin" /> : <FaTrash />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {state.cities.length === 0 ? (
                                    <span className="text-sm text-gray-400 italic">No cities added yet</span>
                                ) : (
                                    state.cities.map((city) => (
                                        <div
                                            key={city._id}
                                            className="bg-gray-100 px-3 py-1 rounded-full text-sm flex items-center gap-2 group hover:bg-gray-200 transition"
                                        >
                                            <FaCity className="text-gray-600" />
                                            <span>{city.name}</span>
                                            <button
                                                onClick={() => openEditCityModal(state._id, city)}
                                                className="opacity-0 group-hover:opacity-100 text-blue-600 hover:text-blue-800 transition"
                                                title="Edit City"
                                            >
                                                <FaEdit size={12} />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteCity(state._id, city._id, city.name)}
                                                disabled={actionLoading === city._id}
                                                className="opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-800 transition"
                                                title="Delete City"
                                            >
                                                {actionLoading === city._id ? <FaSpinner className="animate-spin" size={12} /> : <FaTrash size={12} />}
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* State Modal */}
            {showStateModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">
                            {editingState ? 'Edit State' : 'Add New State'}
                        </h3>
                        <input
                            type="text"
                            placeholder="State name"
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 mb-4"
                            value={stateName}
                            onChange={(e) => setStateName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (editingState ? handleUpdateState() : handleAddState())}
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={closeStateModal}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={editingState ? handleUpdateState : handleAddState}
                                disabled={actionLoading}
                                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? <FaSpinner className="animate-spin" /> : null}
                                {editingState ? 'Update' : 'Add'} State
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* City Modal */}
            {showCityModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">
                            {editingCity ? 'Edit City' : 'Add New City'}
                        </h3>
                        {!editingCity && (
                            <select
                                className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 mb-4"
                                value={selectedStateForCity || ''}
                                onChange={(e) => setSelectedStateForCity(e.target.value)}
                            >
                                <option value="">Select State</option>
                                {states.map((state) => (
                                    <option key={state._id} value={state._id}>
                                        {state.name}
                                    </option>
                                ))}
                            </select>
                        )}
                        <input
                            type="text"
                            placeholder="City name"
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 mb-4"
                            value={cityName}
                            onChange={(e) => setCityName(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (editingCity ? handleUpdateCity() : handleAddCity())}
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={closeCityModal}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={editingCity ? handleUpdateCity : handleAddCity}
                                disabled={actionLoading}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? <FaSpinner className="animate-spin" /> : null}
                                {editingCity ? 'Update' : 'Add'} City
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
