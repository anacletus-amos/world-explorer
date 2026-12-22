/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "flagcdn.com" },
      // Administrators add media by https link from external/cloud libraries;
      // the optimizer proxies those (admin-only input, validated server-side).
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
