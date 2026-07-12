/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
