import { FaPlus, FaTimes } from "react-icons/fa";

export default function EnquiryFormModal({
    showModal,
    viewMode,
    editingEnquiry,
    formData,
    handleInputChange,
    handleSubmit,
    handleCloseModal,
    isSubmitting,
    states,
    availableCities,
    statusOptions,
    products,
    selectedProducts,
    handleAddProduct,
    handleRemoveProduct,
    handleProductQuantityChange,
    handleProductBasePriceChange,
    handleProductDiscountChange,
    handleProductDiscountAmountChange,
    handleProductPriceChange,
    spares,
    selectedSpares,
    selectedSpareProduct,
    setSelectedSpareProduct,
    handleAddSpare,
    handleRemoveSpare,
    handleSpareQuantityChange,
    handleSpareBasePriceChange,
    handleSpareDiscountChange,
    handleSpareDiscountAmountChange,
    handleSparePriceChange,
    phoneValidation,
    calculateTotal,
    hideCustomerDetails = false
}) {
    if (!showModal) return null;

    const effectiveHideCustomerDetails = hideCustomerDetails || (editingEnquiry && !viewMode);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl p-6 w-full max-w-4xl my-8 max-h-[90vh] overflow-y-auto">
                <h2 className="text-xl font-bold text-orange-700 mb-4">
                    {viewMode ? `View Enquiry - ${editingEnquiry?.enquiryNumber || ''}` : editingEnquiry ? `Edit Enquiry - ${editingEnquiry?.enquiryNumber || ''}` : 'Add New Enquiry'}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {!effectiveHideCustomerDetails && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry}
                                    required
                                />
                                {editingEnquiry && !viewMode && (
                                    <p className="text-xs text-gray-500 mt-1">Customer info cannot be edited</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                                <input
                                    type="text"
                                    name="email"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry}
                                    placeholder="Optional"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Phone *</label>
                                <input
                                    type="text"
                                    name="phone"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry}
                                    required
                                    maxLength="10"
                                    pattern="[0-9]{10}"
                                    title="Please enter a valid 10-digit phone number"
                                />
                                {/* Phone validation message */}
                                {!editingEnquiry && phoneValidation.isChecking && (
                                    <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                                        Checking phone number...
                                    </p>
                                )}
                                {!editingEnquiry && !phoneValidation.isChecking && phoneValidation.exists && (
                                    <p className="text-xs text-red-600 mt-1 font-medium">
                                        ⚠️ {phoneValidation.message}
                                    </p>
                                )}
                                {editingEnquiry && !viewMode && (
                                    <p className="text-xs text-gray-500 mt-1">Phone number cannot be edited</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Alternative Phone</label>
                                <input
                                    type="text"
                                    name="alternativePhone"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.alternativePhone}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode}
                                    maxLength="10"
                                    pattern="[0-9]{10}"
                                    title="Please enter a valid 10-digit phone number"
                                    placeholder="Optional"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">State</label>
                                <select
                                    name="state"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.state}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry}
                                >
                                    <option value="">-- Select State --</option>
                                    {states.map((state) => (
                                        <option key={state} value={state}>
                                            {state}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">City</label>
                                <select
                                    name="city"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.city}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry || !formData.state}
                                >
                                    <option value="">-- Select City --</option>
                                    {availableCities.map((city) => (
                                        <option key={city} value={city}>
                                            {city}
                                        </option>
                                    ))}
                                </select>
                                {!formData.state && !editingEnquiry && (
                                    <p className="text-xs text-gray-500 mt-1">Please select a state first</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Address</label>
                                <input
                                    type="text"
                                    name="address"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry}
                                    placeholder="Street address"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Pincode</label>
                                <input
                                    type="text"
                                    name="pincode"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    value={formData.pincode}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || editingEnquiry}
                                    maxLength="6"
                                    pattern="[0-9]{6}"
                                    title="Please enter a valid 6-digit pincode"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                                <select
                                    name="status"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                    value={formData.status}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || !editingEnquiry}
                                >
                                    {(!editingEnquiry ? statusOptions.filter(s => s.value === 'assigned') : statusOptions).map((status) => (
                                        <option key={status.value} value={status.value}>
                                            {status.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {effectiveHideCustomerDetails && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                                <select
                                    name="status"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                    value={formData.status}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting || viewMode || !editingEnquiry}
                                >
                                    {(!editingEnquiry ? statusOptions.filter(s => s.value === 'assigned') : statusOptions).map((status) => (
                                        <option key={status.value} value={status.value}>
                                            {status.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Message</label>
                        <textarea
                            name="message"
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                            value={formData.message}
                            onChange={handleInputChange}
                            rows="3"
                            disabled={isSubmitting || viewMode}
                            placeholder="Optional"
                        />
                    </div>

                    {/* Products Section */}
                    <div className="border-t pt-4">
                        <h3 className="text-lg font-semibold text-gray-700 mb-3">Products</h3>

                        {!viewMode && (
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-600 mb-1">Add Product</label>
                                <select
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            handleAddProduct(e.target.value);
                                            e.target.value = "";
                                        }
                                    }}
                                    disabled={isSubmitting}
                                >
                                    <option value="">-- Select Product --</option>
                                    {products.map((product) => (
                                        <option key={product._id} value={product._id}>
                                            {product.name} - ₹{product.customerDiscountPrice || product.customerPrice}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Selected Products List */}
                        {selectedProducts.length > 0 ? (
                            <div className="space-y-3">
                                {selectedProducts.map((item, index) => (
                                    <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex-1">
                                                <h4 className="font-semibold text-gray-800">
                                                    {item.product?.name || 'Product'}
                                                </h4>
                                                <p className="text-sm text-gray-600">
                                                    Category: {item.product?.category?.name || 'N/A'}
                                                </p>
                                            </div>
                                            {!viewMode && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveProduct(index)}
                                                    className="text-red-500 hover:text-red-700"
                                                    disabled={isSubmitting}
                                                >
                                                    <FaTimes />
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                                            <div>
                                                <label className="text-gray-600">Quantity</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-blue-600">{item.quantity || 1}</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.quantity || 1}
                                                        onChange={(e) => handleProductQuantityChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Base Price</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-green-600">₹{(item.basePrice || 0).toLocaleString()}</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.basePrice || ''}
                                                        onChange={(e) => handleProductBasePriceChange && handleProductBasePriceChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="0"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Discount %</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-orange-600">{item.discountPercent}%</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="100"
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.discountPercent || ''}
                                                        onChange={(e) => handleProductDiscountChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="0"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Discount Amount</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-red-600">
                                                        -₹{(item.discountAmount || 0).toFixed(2)}
                                                    </p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={item.basePrice}
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.discountAmount || ''}
                                                        onChange={(e) => handleProductDiscountAmountChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="0"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Unit Price</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-blue-600">₹{item.finalPrice.toFixed(2)}</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.finalPrice}
                                                        onChange={(e) => handleProductPriceChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="Price"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Total</label>
                                                <p className="font-semibold text-purple-600">₹{(item.finalPrice * (item.quantity || 1)).toFixed(2)}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-4">No products added</p>
                        )}
                    </div>

                    {/* Spares Section */}
                    <div className="border-t pt-4">
                        <h3 className="text-lg font-semibold text-gray-700 mb-3">Spares</h3>

                        {!viewMode && (
                            <div className="mb-4 space-y-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">Select Product First</label>
                                    <select
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                        value={selectedSpareProduct}
                                        onChange={(e) => setSelectedSpareProduct(e.target.value)}
                                        disabled={isSubmitting}
                                    >
                                        <option value="">-- Select Product --</option>
                                        {products.map((product) => (
                                            <option key={product._id} value={product._id}>
                                                {product.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">Add Spare</label>
                                    <select
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                        onChange={(e) => {
                                            if (e.target.value) {
                                                handleAddSpare(e.target.value);
                                                e.target.value = "";
                                            }
                                        }}
                                        disabled={isSubmitting || !selectedSpareProduct}
                                    >
                                        <option value="">-- Select Spare --</option>
                                        {spares
                                            .filter(s => !selectedSpareProduct || s.product?._id === selectedSpareProduct)
                                            .map((spare) => (
                                                <option key={spare._id} value={spare._id}>
                                                    {spare.name} - ₹{spare.customerDiscountPrice || spare.customerPrice}
                                                </option>
                                            ))}
                                    </select>
                                    {!selectedSpareProduct && (
                                        <p className="text-xs text-gray-500 mt-1">Please select a product to filter spares</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Selected Spares List */}
                        {selectedSpares.length > 0 ? (
                            <div className="space-y-3">
                                {selectedSpares.map((item, index) => (
                                    <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex-1">
                                                <h4 className="font-semibold text-gray-800">
                                                    {item.spare?.name || 'Spare'}
                                                </h4>
                                                <p className="text-sm text-gray-600">
                                                    Product: {item.spare?.product?.name || 'N/A'}
                                                </p>
                                            </div>
                                            {!viewMode && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveSpare(index)}
                                                    className="text-red-500 hover:text-red-700"
                                                    disabled={isSubmitting}
                                                >
                                                    <FaTimes />
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-sm">
                                            <div>
                                                <label className="text-gray-600">Quantity</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-blue-600">{item.quantity || 1}</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.quantity || 1}
                                                        onChange={(e) => handleSpareQuantityChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Base Price</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-green-600">₹{(item.basePrice || 0).toLocaleString()}</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.basePrice || ''}
                                                        onChange={(e) => handleSpareBasePriceChange && handleSpareBasePriceChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="0"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Discount %</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-orange-600">{item.discountPercent}%</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="100"
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.discountPercent || ''}
                                                        onChange={(e) => handleSpareDiscountChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="0"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Discount Amount</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-red-600">
                                                        -₹{(item.discountAmount || 0).toFixed(2)}
                                                    </p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={item.basePrice}
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.discountAmount || ''}
                                                        onChange={(e) => handleSpareDiscountAmountChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="0"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Unit Price</label>
                                                {viewMode ? (
                                                    <p className="font-semibold text-blue-600">₹{item.finalPrice.toFixed(2)}</p>
                                                ) : (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        className="w-full border border-gray-300 rounded px-2 py-1 mt-1"
                                                        value={item.finalPrice}
                                                        onChange={(e) => handleSparePriceChange(index, e.target.value)}
                                                        disabled={isSubmitting}
                                                        placeholder="Price"
                                                    />
                                                )}
                                            </div>
                                            <div>
                                                <label className="text-gray-600">Total</label>
                                                <p className="font-semibold text-purple-600">₹{(item.finalPrice * (item.quantity || 1)).toFixed(2)}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-4">No spares added</p>
                        )}
                    </div>

                    {/* Total Amount Section */}
                    {(selectedProducts.length > 0 || selectedSpares.length > 0) && (
                        <div className="border-t pt-4">
                            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="text-lg font-semibold text-gray-800">Total Amount:</span>
                                    <span className="text-2xl font-bold text-orange-600">
                                        ₹{calculateTotal().toFixed(2)}
                                    </span>
                                </div>

                                {/* Advance Payment Input */}
                                <div className="border-t border-orange-300 pt-3 mt-3">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Advance Payment Received
                                    </label>
                                    <input
                                        type="number"
                                        name="advancePayment"
                                        min="0"
                                        max={calculateTotal()}
                                        step="0.01"
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                        value={formData.advancePayment}
                                        onChange={handleInputChange}
                                        disabled={isSubmitting || viewMode}
                                        placeholder="Enter advance amount"
                                    />
                                </div>

                                {/* Remaining Amount Display */}
                                {formData.advancePayment > 0 && (
                                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-orange-300">
                                        <span className="text-sm font-semibold text-gray-700">Remaining Amount:</span>
                                        <span className="text-lg font-bold text-green-600">
                                            ₹{(calculateTotal() - (parseFloat(formData.advancePayment) || 0)).toFixed(2)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={handleCloseModal}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                        >
                            {viewMode ? 'Close' : 'Cancel'}
                        </button>
                        {!viewMode && (
                            <button
                                type="submit"
                                disabled={isSubmitting || (!editingEnquiry && !phoneValidation.isValid)}
                                className={"flex-1 px-6 py-2 rounded-lg text-white transition flex items-center justify-center gap-2 " + (isSubmitting || (!editingEnquiry && !phoneValidation.isValid) ? 'bg-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700')}
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        {editingEnquiry ? 'Updating...' : 'Adding...'}
                                    </>
                                ) : (
                                    <>
                                        <FaPlus />
                                        {editingEnquiry ? 'Update Enquiry' : 'Add Enquiry'}
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
