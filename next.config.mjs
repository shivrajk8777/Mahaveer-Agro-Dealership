/** @type {import('next').NextConfig} */
// const nextConfig = {};
const nextConfig = {
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  images: {
    domains: ['storage.googleapis.com', 'res.cloudinary.com'],
  },
}

export default nextConfig;
