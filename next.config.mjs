/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_FIREBASE_ENV: process.env.VERCEL_ENV
      ? (process.env.VERCEL_ENV === "production" ? "production" : "development")
      : (process.env.NEXT_PUBLIC_FIREBASE_ENV || "development"),
  },
};

export default nextConfig;
