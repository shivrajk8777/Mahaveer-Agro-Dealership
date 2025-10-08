"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (data.success) {
        setMessage(data.message);
        setEmailSent(true);
        setEmail('');
      } else {
        setError(data.message || 'Something went wrong. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    router.push('/login');
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full">
      {/* Left Side - Background Image */}
      <div className="hidden md:flex md:w-1/2 bg-cover bg-[url(/images/login-bg.jpg)] from-blue-700 to-indigo-900 items-center justify-center text-white p-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold mb-4">Smart Solutions for Smart Farming!</h1>
          <p className="text-lg">Reset your password to access your dashboard</p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full md:w-1/2 bg-gray-100 flex items-center justify-center p-6 md:p-0">
        <div className="bg-white p-8 md:p-10 rounded-3xl shadow-2xl w-full max-w-md transition-all duration-300">
          <div className="flex items-center justify-center mb-6">
            <div className="relative w-32 h-12">
              {/* Logo placeholder */}
            </div>
          </div>

          {!emailSent ? (
            <>
              <h2 className="text-xl md:text-2xl font-bold mb-2 text-center">Forgot Password</h2>
              <p className="text-gray-600 text-center mb-6 text-sm">
                Enter your email address and we'll send you a link to reset your password.
              </p>

              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-300 focus:outline-none transition-all"
                    required
                    disabled={loading}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-full font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed mb-4"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Sending...
                    </div>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </form>

              <div className="text-center">
                <button
                  onClick={handleBackToLogin}
                  className="text-orange-600 hover:text-orange-700 text-sm font-medium transition-colors"
                >
                  ← Back to Login
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                </div>
                <h2 className="text-xl md:text-2xl font-bold mb-2 text-gray-900">Check Your Email</h2>
              </div>

              {message && (
                <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-md text-sm text-center">
                  {message}
                </div>
              )}

              <div className="text-center text-gray-600 text-sm mb-6">
                <p className="mb-2">We've sent a password reset link to your email address.</p>
                <p>Please check your inbox and follow the instructions to reset your password.</p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => {
                    setEmailSent(false);
                    setMessage('');
                    setError('');
                  }}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-full font-semibold transition-all duration-200"
                >
                  Send Another Email
                </button>
                
                <button
                  onClick={handleBackToLogin}
                  className="w-full text-orange-600 hover:text-orange-700 py-3 rounded-full font-semibold transition-colors"
                >
                  Back to Login
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
