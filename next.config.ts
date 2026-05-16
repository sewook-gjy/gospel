import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Turbopack (default in Next.js 16) handles Node.js built-in stubs automatically
  // for browser bundles. An empty config silences the webpack/turbopack mismatch warning.
  turbopack: {},
}

export default nextConfig
