"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";

export default function DealershipPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const formRef = useRef();
    const router = useRouter();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [previews, setPreviews] = useState({ aadhar: null, pan: null, gst: null });

    // Fetch products from API
    useEffect(() => {
        fetchProducts();
    }, []);

    // Revoke object URLs on unmount or when replaced to prevent memory leaks
    useEffect(() => {
        return () => {
            Object.values(previews).forEach((u) => u && URL.revokeObjectURL(u));
        };
    }, []);

    const [productOptions, setProductOptions] = useState([]);
    const [isLoadingProducts, setIsLoadingProducts] = useState(true);

    // Fetch products from API
    const fetchProducts = async () => {
        try {
            setIsLoadingProducts(true);
            const response = await fetch('/api/products');
            const result = await response.json();
            
            if (result.success) {
                console.log('Products fetched:', result.products);
                setProductOptions(result.products || []);
            } else {
                console.error('Failed to fetch products:', result.message);
                // Fallback to default options if API fails - convert strings to objects
                setProductOptions([
                    { _id: "fallback-1", name: "Agricultural Equipment", image: null },
                    { _id: "fallback-2", name: "Tractor Attachments", image: null }, 
                    { _id: "fallback-3", name: "Sprayers", image: null },
                    { _id: "fallback-4", name: "Rotavators", image: null }, 
                    { _id: "fallback-5", name: "Harvesters", image: null },
                    { _id: "fallback-6", name: "Seeders", image: null },
                    { _id: "fallback-7", name: "Ploughs", image: null },
                    { _id: "fallback-8", name: "Irrigation Systems", image: null },
                ]);
            }
        } catch (error) {
            console.error('Error fetching products:', error);
            // Fallback to default options if API fails
            setProductOptions([
                { _id: "fallback-1", name: "Agricultural Equipment", image: null },
                { _id: "fallback-2", name: "Tractor Attachments", image: null },
                { _id: "fallback-3", name: "Sprayers", image: null }, 
                { _id: "fallback-4", name: "Rotavators", image: null },
                { _id: "fallback-5", name: "Harvesters", image: null },
                { _id: "fallback-6", name: "Seeders", image: null },
                { _id: "fallback-7", name: "Ploughs", image: null },
                { _id: "fallback-8", name: "Irrigation Systems", image: null },
            ]);
        } finally {
            setIsLoadingProducts(false);
        }
    };

    const [formData, setFormData] = useState({
        name: "", phone: "", email: "", city: "", state: "",
        pincode: "", address: "", company: "", gst: "", pan: "", aadhar: "",
        role: "", country: "", productRange: [],
        gstCertificate: null, panCardFile: null, aadharCardFile: null,
        password: "", confirmPassword: ""
    });

    const stepsLabel = ["Your Details", "Business Info", "Documents", "Create Password"];

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileUpload = (e) => {
        const { name, files } = e.target;
        const file = files && files[0];
        if (!file) return;
        // Only allow image files
        if (!/(png|jpg|jpeg)$/i.test(file.type)) {
            Swal.fire({ icon: "error", title: "Invalid File", text: "Please select an image (JPG/PNG).", confirmButtonColor: "#ea580c" });
            return;
        }
        setFormData((prev) => ({ ...prev, [name]: file }));
        const url = URL.createObjectURL(file);
        setPreviews((p) => {
            // Revoke previous if exists
            const copy = { ...p };
            if (name === 'aadharCardFile' && copy.aadhar && copy.aadhar !== url) URL.revokeObjectURL(copy.aadhar);
            if (name === 'panCardFile' && copy.pan && copy.pan !== url) URL.revokeObjectURL(copy.pan);
            if (name === 'gstCertificate' && copy.gst && copy.gst !== url) URL.revokeObjectURL(copy.gst);
            if (name === 'aadharCardFile') copy.aadhar = url;
            if (name === 'panCardFile') copy.pan = url;
            if (name === 'gstCertificate') copy.gst = url;
            return copy;
        });
    };

    const removePreview = (key) => {
        setPreviews((p) => {
            const url = p[key];
            if (url) URL.revokeObjectURL(url);
            return { ...p, [key]: null };
        });
        setFormData((prev) => {
            const copy = { ...prev };
            if (key === 'aadhar') copy.aadharCardFile = null;
            if (key === 'pan') copy.panCardFile = null;
            if (key === 'gst') copy.gstCertificate = null;
            return copy;
        });
    };

    const validateEmail = (email) => /@/.test(email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    // Indian mobile: starts with 6-9 and 10 digits total
    const validatePhone = (phone) => /^[6-9]\d{9}$/.test(phone);
    const validatePincode = (pin) => /^[0-9]{6}$/.test(pin);
    // GSTIN: 2 digits + 5 letters + 4 digits + 1 letter + 1 alnum + 'Z' + 1 alnum
    const validateGST = (gst) => /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gst);
    // PAN: 5 letters + 4 digits + 1 letter
    const validatePAN = (pan) => /^[A-Z]{5}\d{4}[A-Z]$/.test(pan);
    // Aadhaar: 12 digits
    const validateAadhaar = (a) => /^\d{12}$/.test(a);
    // Strong password: 8+ chars, upper, lower, digit, special
    const validateStrongPassword = (pw) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(pw);

    const validateStep = (s) => {
        const {
            name, phone, email, state, pincode, address,
            company, gst, pan, aadhar, role, country, productRange,
            gstCertificate, panCardFile, aadharCardFile,
            password, confirmPassword
        } = formData;
        if (s === 1) {
            if (!name || !phone || !email || !country || !state || !pincode || !address) {
                Swal.fire({ icon: "error", title: "Missing Fields", text: "Please complete your personal details.", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validatePhone(phone)) {
                Swal.fire({ icon: "error", title: "Invalid Phone", text: "Enter a valid 10-digit Indian mobile starting 6-9.", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validateEmail(email)) {
                Swal.fire({ icon: "error", title: "Invalid Email", text: "Please enter a valid email with @.", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validatePincode(pincode)) {
                Swal.fire({ icon: "error", title: "Invalid Pincode", text: "Pincode must be 6 digits.", confirmButtonColor: "#ea580c" });
                return false;
            }
            return true;
        }
        if (s === 2) {
            if (!company || !gst || !pan || !aadhar || !role || !productRange.length) {
                Swal.fire({ icon: "error", title: "Missing Fields", text: "Please complete business info and select product range.", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validateGST(gst)) {
                Swal.fire({ icon: "error", title: "Invalid GSTIN", text: "GSTIN must be 15 characters: 2 digits + 10-digit PAN + 1 entity + 1 check (Z + alnum).", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validatePAN(pan)) {
                Swal.fire({ icon: "error", title: "Invalid PAN", text: "PAN must be AAAAA9999A (5 letters, 4 digits, 1 letter).", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validateAadhaar(aadhar)) {
                Swal.fire({ icon: "error", title: "Invalid Aadhaar", text: "Aadhaar must be 12 digits.", confirmButtonColor: "#ea580c" });
                return false;
            }
            return true;
        }
        if (s === 3) {
            if (!aadharCardFile || !panCardFile || !gstCertificate) {
                Swal.fire({ icon: "error", title: "Documents Required", text: "Please upload Aadhar, PAN and GST certificate images.", confirmButtonColor: "#ea580c" });
                return false;
            }
            return true;
        }
        if (s === 4) {
            if (!password || !confirmPassword) {
                Swal.fire({ icon: "error", title: "Missing Password", text: "Please set and confirm your password.", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (!validateStrongPassword(password)) {
                Swal.fire({ icon: "error", title: "Weak Password", text: "Password must be 8+ chars and include upper, lower, digit and special.", confirmButtonColor: "#ea580c" });
                return false;
            }
            if (password !== confirmPassword) {
                Swal.fire({ icon: "error", title: "Password Mismatch", text: "Passwords do not match.", confirmButtonColor: "#ea580c" });
                return false;
            }
            return true;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (step < 4) {
            const ok = validateStep(step);
            if (!ok) return;
            setStep((prev) => prev + 1);
            return;
        }

        const {
            name, phone, email, city, state, pincode, address,
            company, gst, pan, aadhar, role, country, productRange,
            gstCertificate, panCardFile, aadharCardFile,
            password, confirmPassword
        } = formData;

        if (!name || !phone || !email || !state || !pincode || !address ||
            !company || !gst || !pan || !aadhar || !role || !country || !productRange.length ||
            !gstCertificate || !panCardFile || !aadharCardFile ||
            !password || !confirmPassword) {
            Swal.fire({
                icon: "error",
                title: "Missing Fields",
                text: "Please fill all required fields.",
                confirmButtonColor: "#ea580c",
            });
            return;
        }

        if (!validateEmail(email)) {
            Swal.fire({ icon: "error", title: "Invalid Email", text: "Please enter a valid email address.", confirmButtonColor: "#ea580c" });
            return;
        }
        if (!validatePhone(phone)) {
            Swal.fire({ icon: "error", title: "Invalid Phone", text: "Mobile number must be 10 digits.", confirmButtonColor: "#ea580c" });
            return;
        }
        if (!validatePincode(pincode)) {
            Swal.fire({ icon: "error", title: "Invalid Pincode", text: "Pincode must be 6 digits.", confirmButtonColor: "#ea580c" });
            return;
        }
        if (!validateGST(gst)) {
            Swal.fire({ icon: "error", title: "Invalid GST", text: "GST must be 15 characters (A-Z, 0-9).", confirmButtonColor: "#ea580c" });
            return;
        }

        if (password !== confirmPassword) {
            Swal.fire({
                icon: "error",
                title: "Password Mismatch",
                text: "Passwords do not match. Please try again.",
                confirmButtonColor: "#ea580c",
            });
            return;
        }

        try {
            setLoading(true);
            const fd = new FormData();
            fd.append('name', name);
            fd.append('phone', phone);
            fd.append('email', email);
            fd.append('country', country);
            fd.append('state', state);
            fd.append('pincode', pincode);
            fd.append('address', address);
            fd.append('company', company);
            fd.append('gst', gst);
            fd.append('pan', pan);
            fd.append('aadhar', aadhar);
            fd.append('role', role);
            fd.append('password', password);
            fd.append('confirmPassword', confirmPassword);
            productRange.forEach((productId) => {
                fd.append('productRange', productId);
            });
            if (aadharCardFile) fd.append('aadharCardFile', aadharCardFile);
            if (panCardFile) fd.append('panCardFile', panCardFile);
            if (gstCertificate) fd.append('gstCertificate', gstCertificate);

            const res = await fetch('/api/dealers/register', {
                method: 'POST',
                body: fd,
            });

            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.message || 'Registration failed');
            }

            if (typeof window !== 'undefined' && data.token) {
                localStorage.setItem('adminToken', data.token);
            }

            Swal.fire({
                icon: "success",
                title: "Registration Submitted",
                text: "Your application is submitted and pending approval.",
                confirmButtonColor: "#ea580c",
            });

            router.replace('/dashboard');
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: error?.message || "Something went wrong. Please try again later.",
                confirmButtonColor: "#ea580c",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {/* Hero Section */}
            <div className="bg-[url(/images/footer-bg.png)] bg-cover bg-center">
                <div className="relative bg-[rgba(13,18,17,0.5)] text-white text-center py-16 sm:py-20">
                    <h2 className="font-semibold text-2xl sm:text-3xl">Apply for Dealership / Distributorship</h2>
                    <p className="text-sm sm:text-base mt-1">Join Mahaveer Agro Engineers and grow with us.</p>
                </div>
            </div>

            {/* Step Indicator */}
            <div className="flex justify-center mt-8">
                <div className="flex space-x-4">
                    {stepsLabel.map((label, index) => (
                        <div key={index} className="flex flex-col items-center">
                            <div
                                className={`w-8 h-8 rounded-full text-sm flex items-center justify-center font-semibold
                                ${step === index + 1 ? "bg-orange-600 text-white" : "bg-gray-300 text-gray-700"}`}
                            >
                                {index + 1}
                            </div>
                            <span className="text-xs mt-1 text-gray-700">{label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Form Section */}
            <section className="py-16 px-6 md:px-12 bg-gray-50">
                <form
                    ref={formRef}
                    onSubmit={handleSubmit}
                    className="bg-white p-8 rounded-3xl shadow-xl max-w-2xl mx-auto space-y-6 transition-all duration-300"
                >
                    {/* Step 1: Your Details */}
                    {step === 1 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">Your Details</h3>
                            <div className="grid md:grid-cols-2 gap-6">
                                <Input label="Full Name" name="name" value={formData.name} onChange={handleChange} />
                                <Input label="Email" name="email" value={formData.email} onChange={handleChange} type="email" />
                                <Input label="Mobile Number" name="phone" value={formData.phone} onChange={handleChange} type="tel" />
                                <Input label="Country" name="country" value={formData.country} onChange={handleChange} />
                                <Input label="State / City" name="state" value={formData.state} onChange={handleChange} />
                                <Input label="Pincode" name="pincode" value={formData.pincode} onChange={handleChange} />
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                    <textarea
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                                        required
                                    ></textarea>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Business Info */}
                    {step === 2 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">Business Information</h3>

                            <Input label="Company / Shop Name" name="company" value={formData.company} onChange={handleChange} />
                            <Input label="GST Number" name="gst" value={formData.gst} onChange={handleChange} />
                            <Input label="PAN Card Number" name="pan" value={formData.pan} onChange={handleChange} />
                            <Input label="Aadhar Card Number" name="aadhar" value={formData.aadhar} onChange={handleChange} />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Apply As</label>
                                <select
                                    name="role"
                                    value={formData.role}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none"
                                    required
                                >
                                    <option value="">Select</option>
                                    <option value="Dealer">Dealer</option>
                                    <option value="Distributor">Distributor</option>
                                </select>
                            </div>

                            {/* Product Range with Checkboxes */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Product Range</label>
                                {isLoadingProducts ? (
                                    <div className="flex items-center justify-center py-4">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
                                        <span className="ml-2 text-gray-600">Loading products...</span>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                                        {productOptions && Array.isArray(productOptions) && productOptions.map((product, idx) => {
                                            // Handle both object and string formats safely
                                            const productId = product?._id || product || `product-${idx}`;
                                            const productName = product?.name || product || `Product ${idx + 1}`;
                                            const productImage = product?.image;
                                            
                                            return (
                                                <label key={productId} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        value={productId}
                                                        checked={formData.productRange.includes(productId)}
                                                        onChange={() => {
                                                            const isSelected = formData.productRange.includes(productId);
                                                            const updatedRange = isSelected
                                                                ? formData.productRange.filter((item) => item !== productId)
                                                                : [...formData.productRange, productId];
                                                            setFormData({ ...formData, productRange: updatedRange });
                                                        }}
                                                        className="mt-1"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="flex items-center space-x-2">
                                                            {productImage && (
                                                                <img 
                                                                    src={productImage} 
                                                                    alt={productName}
                                                                    className="w-8 h-8 object-cover rounded border"
                                                                />
                                                            )}
                                                            <div>
                                                                <span className="text-gray-700 text-sm font-medium">{productName}</span>                              
                                                            </div>
                                                        </div>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}
                                {(productOptions || []).length === 0 && !isLoadingProducts && (
                                    <div className="text-center py-4 text-gray-500">
                                        No products available at the moment.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Step 3: Documents */}
                    {step === 3 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">Documents</h3>
                            <div className="grid gap-6 sm:grid-cols-2">
                                <div>
                                    <InputFile label="Aadhar Card (Image)" name="aadharCardFile" onChange={handleFileUpload} />
                                    {previews.aadhar && (
                                        <div className="mt-2 inline-flex items-center gap-3">
                                            <img src={previews.aadhar} alt="Aadhar preview" className="h-28 w-28 object-cover rounded border" />
                                            <button type="button" onClick={() => removePreview('aadhar')} className="text-red-600 text-sm hover:underline">Remove</button>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <InputFile label="PAN Card (Image)" name="panCardFile" onChange={handleFileUpload} />
                                    {previews.pan && (
                                        <div className="mt-2 inline-flex items-center gap-3">
                                            <img src={previews.pan} alt="PAN preview" className="h-28 w-28 object-cover rounded border" />
                                            <button type="button" onClick={() => removePreview('pan')} className="text-red-600 text-sm hover:underline">Remove</button>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <InputFile label="GST Certificate (Image)" name="gstCertificate" onChange={handleFileUpload} />
                                    {previews.gst && (
                                        <div className="mt-2 inline-flex items-center gap-3">
                                            <img src={previews.gst} alt="GST preview" className="h-28 w-28 object-cover rounded border" />
                                            <button type="button" onClick={() => removePreview('gst')} className="text-red-600 text-sm hover:underline">Remove</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Password */}
                    {step === 4 && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">Create Password</h3>
                            <Input
                                label="Password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                type="password"
                                toggleable
                                show={showPassword}
                                setShow={setShowPassword}
                            />
                            <Input
                                label="Confirm Password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                type="password"
                                toggleable
                                show={showConfirmPassword}
                                setShow={setShowConfirmPassword}
                            />
                            <div className="text-left text-gray-600 text-sm mt-2">
                                Please review all details before submitting.
                            </div>
                        </div>
                    )}

                    {/* Navigation Buttons */}
                    <div className="flex justify-between items-center pt-6">
                        {step > 1 ? (
                            <button
                                type="button"
                                onClick={() => setStep((prev) => prev - 1)}
                                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-md"
                            >
                                ← Back
                            </button>
                        ) : <div />}

                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-md"
                        >
                            {loading ? "Submitting..." : (step === 4 ? "Submit" : "Next →")}
                        </button>
                    </div>
                </form>
            </section>
        </>
    );
}

// Input with optional password toggle
const Input = ({ label, name, value, onChange, type = "text", toggleable = false, show = false, setShow }) => (
    <div className="relative">
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type={toggleable ? (show ? "text" : "password") : type}
            name={name}
            value={value}
            onChange={onChange}
            className="w-full border border-gray-300 px-4 py-2 rounded-md focus:ring-2 focus:ring-orange-500 focus:outline-none pr-10"
            required
        />
        {toggleable && (
            <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute top-9 right-3 text-xl text-gray-500 focus:outline-none"
                tabIndex={-1}
            >
                {show ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
            </button>
        )}
    </div>
);

// File input component
const InputFile = ({ label, name, onChange }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type="file"
            name={name}
            accept=".jpg,.jpeg,.png"
            onChange={onChange}
            className="w-full border border-gray-300 px-4 py-2 rounded-md"
            required
        />
    </div>
);
