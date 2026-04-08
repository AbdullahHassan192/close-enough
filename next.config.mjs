/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow local network devices to load Next dev resources for mobile testing.
  allowedDevOrigins: ["10.7.40.222", "192.168.56.1"],
};

export default nextConfig;
