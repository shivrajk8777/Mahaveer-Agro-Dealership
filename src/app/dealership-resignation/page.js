"use client";
import { useState, useRef } from "react";
import Swal from "sweetalert2";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";

export default function DealershipPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const formRef = useRef();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const productOptions = [
        "Agricultural Equipment",
        "Tractor Attachments",
        "Sprayers",
        "Rotavators",
        "Harvesters",
        "Seeders",
        "Ploughs",
        "Irrigation Systems",
    ];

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
        setFormData((prev) => ({ ...prev, [name]: files[0] }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (step < 4) {
            setStep((prev) => prev + 1);
            return;
        }

        const {
            name, phone, email, city, state, pincode, address,
            company, gst, pan, aadhar, role, country, productRange,
            gstCertificate, panCardFile, aadharCardFile,
            password, confirmPassword
        } = formData;

        if (!name || !phone || !email || !city || !state || !pincode || !address ||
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
            Swal.fire({
                icon: "success",
                title: "Form Submitted!",
                text: "Thank you! Our team will contact you shortly.",
                confirmButtonColor: "#ea580c",
            });

            setFormData({
                name: "", phone: "", email: "", city: "", state: "",
                pincode: "", address: "", company: "", gst: "", pan: "", aadhar: "",
                role: "", country: "", productRange: [],
                gstCertificate: null, panCardFile: null, aadharCardFile: null,
                password: "", confirmPassword: ""
            });
            setStep(1);
            formRef.current.reset();
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: "Something went wrong. Please try again later.",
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
                                    <option value="Retail Partner">Retail Partner</option>
                                </select>
                            </div>

                            {/* Product Range with Checkboxes */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Product Range</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {productOptions.map((product, idx) => (
                                        <label key={idx} className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                value={product}
                                                checked={formData.productRange.includes(product)}
                                                onChange={() => {
                                                    const isSelected = formData.productRange.includes(product);
                                                    const updatedRange = isSelected
                                                        ? formData.productRange.filter((item) => item !== product)
                                                        : [...formData.productRange, product];
                                                    setFormData({ ...formData, productRange: updatedRange });
                                                }}
                                            />
                                            <span className="text-gray-700 text-sm">{product}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Documents */}
                    {step === 3 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">Documents</h3>
                            <InputFile label="Aadhar Card (PDF/Image)" name="aadharCardFile" onChange={handleFileUpload} />
                            <InputFile label="PAN Card (PDF/Image)" name="panCardFile" onChange={handleFileUpload} />
                            <InputFile label="GST Certificate (PDF/Image)" name="gstCertificate" onChange={handleFileUpload} />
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
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={onChange}
            className="w-full border border-gray-300 px-4 py-2 rounded-md"
            required
        />
    </div>
);
