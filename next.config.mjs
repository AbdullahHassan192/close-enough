import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow local network devices to load Next dev resources for mobile testing.
  allowedDevOrigins: ["10.7.40.222", "192.168.56.1", "192.168.10.6"],
  turbopack: {
    root: __dirname,
  },
};


export default nextConfig;
