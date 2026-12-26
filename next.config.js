/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: {
    buildActivity: false,
  },
  images: {
    // Approved-host allowlist. Every remote photograph currently in the media
    // library, curated dataset and flag set is served from one of these hosts.
    // A wildcard host turns /_next/image into an open server-side fetch proxy
    // (SSRF + optimizer timeout risk); administrators can still add any other
    // image by uploading the file directly (/uploads/[filename]).
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "flagcdn.com" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
    ],
    // Bound the number of responsive variants generated per photograph to
    // avoid memory/CPU spikes on low-RAM hosts (the default goes up to 3840px).
    deviceSizes: [640, 828, 1080, 1200, 1920],
    imageSizes: [64, 120, 256, 384],
    // Curated photography and uniquely-named uploads never change in place,
    // so keep optimized variants cached for a week instead of re-fetching
    // the source from the image host after the default window.
    minimumCacheTTL: 604800,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
