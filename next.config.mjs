/** @type {import('next').NextConfig} */
const nextConfig = {
  // Make DATA_DIR available server-side (not exposed to the browser)
  serverRuntimeConfig: {
    dataDir: process.env.DATA_DIR ?? './data',
  },
  experimental: {},
  // better-sqlite3 uses native bindings that cannot be bundled by webpack.
  // Marking them as external tells Next.js to require() them at runtime
  // rather than trying to inline them.
  webpack(config, { isServer }) {
    if (isServer) {
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : [config.externals]),
        'better-sqlite3',
        '@prisma/adapter-better-sqlite3',
      ]
    }
    return config
  },
}

export default nextConfig
