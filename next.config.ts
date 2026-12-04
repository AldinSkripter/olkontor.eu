import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@node-rs/argon2', 'sharp', 'pdf-lib', 'nodemailer', 'pg'],
  experimental: { serverActions: { bodySizeLimit: '12mb' } },
};

export default nextConfig;
