/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  output: 'standalone',
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ]
  },
  
  // Fix multiple lockfiles warning by explicitly setting the root directory
  turbopack: {
    root: process.cwd(),
  },
  
  // Allow cross-origin requests from the staging domain for HMR
  // Include both HTTP and HTTPS since the app may be accessed via reverse proxy
  allowedDevOrigins: [
    'http://srorn.pokkzpreview.online',
    'https://srorn.pokkzpreview.online',
    'http://localhost:3005',
    'http://0.0.0.0:3005',
    'http://127.0.0.1:3005',
  ],
};

export default nextConfig;
