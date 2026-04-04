'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { statesAndCities } from '@/data/indiaStatesCities';

export default function EditDealerPage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [formData, setFormData] = useState({
    dealerShopName: '',
    ownerManagerName: '',
    address: '',
    email: '',
    mobileNo: '',
    alternateNumber: '',
    state: '',
    city: '',
    pinCode: '',
    franchiseType: '',
    typeOfBusiness: '',
    dealership: '',
    businessRange: '',
    noOfEmployees: '',
    marketCoverageArea: '',
    workingWithCompanyYears: '',
    customerBaseApprox: '',
    showroom: '',
    workshopServiceFacility: '',
    sparePartsAvailability: '',
    godownWarehouseSpace: '',
    competitorProducts: [],
    competitorNameAndAddress: '',
    interestedProducts: '',
    interestedProductsList: [],
    dealerPerception: '',
    remarks: '',
    executiveName: '',
  });

  const [competitorProduct, setCompetitorProduct] = useState({
    productName: '',
    companyName: '',
    purchasingPrice: '',
    use: '',
    weight: '',
  });

  const [interestedProduct, setInterestedProduct] = useState('');
  const [dbStates, setDbStates] = useState([]);

  useEffect(() => {
    fetchDbStates();
  }, []);

  const fetchDbStates = async () => {
    try {
      const response = await fetch('/api/states');
      const data = await response.json();
      if (data.success) {
        setDbStates(data.states || []);
      }
    } catch (error) {
      console.error('Error fetching database states:', error);
    }
  };

  useEffect(() => {
    if (params.id) {
      fetchDealerInfo();
    }
  }, [params.id]);

  const fetchDealerInfo = async () => {
    try {
      setFetchLoading(true);
      const token = localStorage.getItem('adminToken');
      
      if (!token) {
        alert('Please login first!');
        router.push('/login');
        return;
      }

      const response = await fetch(`/api/dealer-info/${params.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      
      if (data.success) {
        setFormData(data.data);
      } else {
        alert(data.message || 'Failed to fetch dealer information');
        router.push('/dealers/dealer-list');
      }
    } catch (error) {
      console.error('Error fetching dealer information:', error);
      alert('Failed to fetch dealer information');
      router.push('/dealers/dealer-list');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleStateChange = (e) => {
    setFormData(prev => ({
      ...prev,
      state: e.target.value,
      city: ''
    }));
  };

  const addCompetitorProduct = () => {
    if (competitorProduct.productName && competitorProduct.companyName) {
      setFormData(prev => ({
        ...prev,
        competitorProducts: [...prev.competitorProducts, { ...competitorProduct }]
      }));
      setCompetitorProduct({
        productName: '',
        companyName: '',
        purchasingPrice: '',
        use: '',
        weight: '',
      });
    }
  };

  const removeCompetitorProduct = (index) => {
    setFormData(prev => ({
      ...prev,
      competitorProducts: prev.competitorProducts.filter((_, i) => i !== index)
    }));
  };

  const addInterestedProduct = () => {
    if (interestedProduct.trim()) {
      setFormData(prev => ({
        ...prev,
        interestedProductsList: [...prev.interestedProductsList, interestedProduct.trim()]
      }));
      setInterestedProduct('');
    }
  };

  const removeInterestedProduct = (index) => {
    setFormData(prev => ({
      ...prev,
      interestedProductsList: prev.interestedProductsList.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.dealerShopName || !formData.ownerManagerName || !formData.mobileNo || 
        !formData.address || !formData.state || !formData.city || !formData.pinCode) {
      alert('Please fill all required fields');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');

      if (!token) {
        alert('Please login first!');
        router.push('/login');
        return;
      }

      const response = await fetch(`/api/dealer-info/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Dealer information updated successfully!');
        router.push('/dealers/dealer-list');
      } else {
        alert(data.message || 'Failed to update dealer information');
      }
    } catch (error) {
      console.error('Error updating dealer information:', error);
      alert('Failed to update dealer information');
    } finally {
      setLoading(false);
    }
  };

  const currentDbState = dbStates.find(s => s.name === formData.state);
  const cities = currentDbState 
    ? currentDbState.cities.map(c => c.name).sort() 
    : (formData.state ? statesAndCities[formData.state] || [] : []);

  if (fetchLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dealer information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-orange-600">Edit Dealer Information</h1>
        <p className="text-gray-600 mt-2">Update dealer information collected during visit</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-8">
        {/* Basic Information */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">1. Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Dealer Shop Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="dealerShopName"
                value={formData.dealerShopName}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Owner/Manager Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="ownerManagerName"
                value={formData.ownerManagerName}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
                rows="2"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mobile No <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                name="mobileNo"
                value={formData.mobileNo}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Alternate Number</label>
              <input
                type="tel"
                name="alternateNumber"
                value={formData.alternateNumber}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                State <span className="text-red-500">*</span>
              </label>
              <select
                name="state"
                value={formData.state}
                onChange={handleStateChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select State</option>
                { (dbStates.length > 0 ? dbStates.map(s => s.name).sort() : Object.keys(statesAndCities)).map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <select
                name="city"
                value={formData.city}
                onChange={handleChange}
                required
                disabled={!formData.state}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100"
              >
                <option value="">Select City</option>
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pin Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="pinCode"
                value={formData.pinCode}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Business Profile */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">2. Business Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Franchise Type</label>
              <select
                name="franchiseType"
                value={formData.franchiseType}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select Type</option>
                <option value="Franchised Free">Franchised Free</option>
                <option value="Type of Business">Type of Business</option>
                <option value="Dealership">Dealership</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type of Business</label>
              <input
                type="text"
                name="typeOfBusiness"
                value={formData.typeOfBusiness}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Dealership</label>
              <input
                type="text"
                name="dealership"
                value={formData.dealership}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Range</label>
              <input
                type="text"
                name="businessRange"
                value={formData.businessRange}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Employees</label>
              <input
                type="number"
                name="noOfEmployees"
                value={formData.noOfEmployees}
                onChange={handleChange}
                min="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Market Coverage */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">3. Market Coverage</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Market Coverage Area</label>
              <input
                type="text"
                name="marketCoverageArea"
                value={formData.marketCoverageArea}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Working with Company (Years)</label>
              <input
                type="number"
                name="workingWithCompanyYears"
                value={formData.workingWithCompanyYears}
                onChange={handleChange}
                min="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer Base (Approx.)</label>
              <input
                type="number"
                name="customerBaseApprox"
                value={formData.customerBaseApprox}
                onChange={handleChange}
                min="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Infrastructure */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">4. Infrastructure</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Showroom</label>
              <select
                name="showroom"
                value={formData.showroom}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Workshop/Service Facility</label>
              <select
                name="workshopServiceFacility"
                value={formData.workshopServiceFacility}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Spare Parts Availability</label>
              <select
                name="sparePartsAvailability"
                value={formData.sparePartsAvailability}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Godown/Warehouse Space</label>
              <input
                type="text"
                name="godownWarehouseSpace"
                value={formData.godownWarehouseSpace}
                onChange={handleChange}
                placeholder="e.g., 1000 sq ft"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Competitor Products */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">5. Competitor Products Detail</h2>
          
          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <h3 className="font-semibold mb-3">Add Competitor Product</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input
                type="text"
                placeholder="Product Name"
                value={competitorProduct.productName}
                onChange={(e) => setCompetitorProduct({...competitorProduct, productName: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="text"
                placeholder="Company Name"
                value={competitorProduct.companyName}
                onChange={(e) => setCompetitorProduct({...competitorProduct, companyName: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="number"
                placeholder="Purchasing Price"
                value={competitorProduct.purchasingPrice}
                onChange={(e) => setCompetitorProduct({...competitorProduct, purchasingPrice: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="text"
                placeholder="Use"
                value={competitorProduct.use}
                onChange={(e) => setCompetitorProduct({...competitorProduct, use: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="text"
                placeholder="Weight"
                value={competitorProduct.weight}
                onChange={(e) => setCompetitorProduct({...competitorProduct, weight: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              type="button"
              onClick={addCompetitorProduct}
              className="mt-3 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
            >
              + Add Product
            </button>
          </div>

          {formData.competitorProducts && formData.competitorProducts.length > 0 && (
            <div className="overflow-x-auto mb-4">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-3 py-2 text-left">Product Name</th>
                    <th className="border px-3 py-2 text-left">Company</th>
                    <th className="border px-3 py-2 text-left">Price</th>
                    <th className="border px-3 py-2 text-left">Use</th>
                    <th className="border px-3 py-2 text-left">Weight</th>
                    <th className="border px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.competitorProducts.map((product, index) => (
                    <tr key={index}>
                      <td className="border px-3 py-2">{product.productName}</td>
                      <td className="border px-3 py-2">{product.companyName}</td>
                      <td className="border px-3 py-2">₹{product.purchasingPrice}</td>
                      <td className="border px-3 py-2">{product.use}</td>
                      <td className="border px-3 py-2">{product.weight}</td>
                      <td className="border px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeCompetitorProduct(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Competitor Name & Address</label>
            <textarea
              name="competitorNameAndAddress"
              value={formData.competitorNameAndAddress}
              onChange={handleChange}
              rows="2"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Interest in Products */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">6. Interest in Products</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interested Products (General)</label>
              <textarea
                name="interestedProducts"
                value={formData.interestedProducts}
                onChange={handleChange}
                rows="2"
                placeholder="e.g., Rotavator, Plough, Harrow, Power Tiller, Screw Sower"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-3">Add Specific Product Interest</h3>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Product name"
                  value={interestedProduct}
                  onChange={(e) => setInterestedProduct(e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="button"
                  onClick={addInterestedProduct}
                  className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700"
                >
                  + Add
                </button>
              </div>
            </div>

            {formData.interestedProductsList && formData.interestedProductsList.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Interested Products List:</h3>
                <ul className="space-y-2">
                  {formData.interestedProductsList.map((product, index) => (
                    <li key={index} className="flex justify-between items-center bg-gray-50 px-3 py-2 rounded">
                      <span>{product}</span>
                      <button
                        type="button"
                        onClick={() => removeInterestedProduct(index)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Dealer Perception */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">7. Dealer Perception</h2>
          <textarea
            name="dealerPerception"
            value={formData.dealerPerception}
            onChange={handleChange}
            rows="3"
            placeholder="Dealer's perception about products, services, etc."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        {/* Remarks */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">8. Remarks</h2>
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            rows="3"
            placeholder="Any additional remarks or observations"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        {/* Executive Information */}
        <div>
          <h2 className="text-xl font-bold text-orange-600 mb-4 border-b pb-2">Executive Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Executive Name</label>
              <input
                type="text"
                name="executiveName"
                value={formData.executiveName}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end gap-4 pt-6 border-t">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Updating...' : 'Update Dealer Information'}
          </button>
        </div>
      </form>
    </div>
  );
}
