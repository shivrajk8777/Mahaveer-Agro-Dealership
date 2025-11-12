"use client";
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(''); // Can be email or username
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    checkExistingAuth();
  }, [router]);

  const checkExistingAuth = async () => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      try {
        const response = await fetch('/api/auth', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const result = await response.json();

        if (result.success) {
          router.push('/dashboard');
        } else {
          // Token is invalid, clear it
          localStorage.removeItem('adminToken');
        }
      } catch (error) {
        // Network error, clear token
        localStorage.removeItem('adminToken');
      }
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem('adminToken', data.token);
        router.push('/dashboard');
      } else {
        setError(data.message || 'Invalid credentials');
      }
    } catch (err) {
      setError('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full">
      {/* Volume 1 - Left Side (hidden on small screens) */}
      <div className="hidden md:flex md:w-1/2 bg-cover bg-[url(/images/login-bg.jpg)] from-blue-700 to-indigo-900 items-center justify-center text-white p-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold mb-4">Smart Solutions for Smart Farming!</h1>
          <p className="text-lg">Login to access your dashboard</p>

        </div>
      </div>

      {/* Volume 2 - Right Side (always visible) */}
      <div className="w-full md:w-1/2 bg-gray-100 flex items-center justify-center p-6 md:p-0">
        <div className="bg-white p-8 md:p-10 rounded-3xl shadow-2xl w-full max-w-md transition-all duration-300">
          <div className="flex items-center justify-center mb-6">
            <div className="relative w-32 h-12">
              {/* <Image
                fill
                src="/images/logo.png"
                alt="Logo"
                sizes="128px"
                className="object-contain"
                priority
              /> */}
            </div>
          </div>
          <h2 className="text-xl md:text-2xl font-bold mb-6 text-center">Login</h2>

          {error && (
            <div className="mb-4 text-red-600 text-center text-sm font-medium">{error}</div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Email or Username</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email or username"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-300 focus:outline-none"
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="********"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-300 focus:outline-none"
            />
          </div>

          <button
            onClick={handleLogin}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-full font-semibold transition mb-4"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
          
          <div className="text-center mb-4">
            <a 
              href="/forgot-password" 
              className="text-orange-600 hover:text-orange-700 text-sm font-medium transition-colors"
            >
              Forgot your password?
            </a>
          </div>
          
          <div className="text-center">
            <a 
              href="./dealership-registration"
              className="text-gray-600 hover:text-gray-700 text-sm transition-colors"
            >
              Don't have an account? Register
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
