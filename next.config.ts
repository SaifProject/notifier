import type { NextConfig } from 'next';
import withPWA from 'next-pwa';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: {
    unoptimized: true,
  },
};

const withPWAConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/codeforces\.com\/api\/.*/i,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'codeforces-api',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 60 * 60 * 24, // 24 hours
        },
      },
    },
    {
      urlPattern: /^https:\/\/kontests\.net\/api\/.*/i,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'kontests-api',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 60 * 60 * 24,
        },
      },
    },
    {
      urlPattern: /^https:\/\/atcoder\.jp\/.*/i,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'atcoder-api',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 60 * 60 * 24,
        },
      },
    },
  ],
});

export default withPWAConfig(nextConfig);