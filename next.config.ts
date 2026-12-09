import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
    ],
    // 15 days — cuts down on repeat re-transformations of the same poster.
    minimumCacheTTL: 60 * 60 * 24 * 15,
    // webp only: skip the pricier avif encode, keep transformations to one format.
    formats: ["image/webp"],
  },
  // v1 list pages, kept reachable for old links and bookmarks.
  async redirects() {
    return [
      { source: "/tv", destination: "/", permanent: false },
      { source: "/films", destination: "/?type=movie", permanent: false },
      { source: "/series", destination: "/?type=tv", permanent: false },
      { source: "/profile/films", destination: "/ma-tv?type=movie", permanent: false },
      { source: "/profile/series", destination: "/ma-tv?type=tv", permanent: false },
      { source: "/profile", destination: "/reglages", permanent: false },
      { source: "/profile/admin", destination: "/reglages#admin", permanent: false },
      { source: "/watchlist", destination: "/pour-moi?vue=liste", permanent: false },
    ];
  },
};

export default nextConfig;
