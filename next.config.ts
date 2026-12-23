import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Style lint should not block a deploy; type checking still runs.
    ignoreDuringBuilds: true,
  },
  // The old vercel.app address still served the full site, so Google kept
  // showing it. Send it, path and all, to the real domain. Preview deploys use
  // other vercel.app hosts and are not affected.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "srivatsa-kamballa.vercel.app" }],
        destination: "https://www.skamballa.dev/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.scdn.co',
        pathname: '/image/**',
      },
      {
        protocol: 'https',
        hostname: 'www.animatedimages.org',
        pathname: '/data/media/**',
      },
      {
        protocol: 'https',
        hostname: 'media.giphy.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
