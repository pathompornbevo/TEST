/** @type {import('next').NextConfig} */
const path = require('path')

// Disable SSL for NX self-signed cert (server-side only)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

const nextConfig = {
  reactStrictMode: false, // disable to prevent double-mount issues

  async rewrites() {
    return [
      { source: '/api/layouts/:id/publish', destination: '/api/layouts/_id_/publish?id=:id' },
      { source: '/api/layouts/:id',         destination: '/api/layouts/_id_?id=:id' },
      // stream: encode cameraId since it may contain curly braces
      { source: '/api/nx/stream/:cameraId/:type', destination: '/api/nx/stream/_cameraId_/_type_?cameraId=:cameraId&type=:type' },
    ]
  },

  async headers() {
    return [{
      source: '/api/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
        { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
        { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
      ],
    }]
  },

  webpack(config) {
    config.resolve.alias['@'] = path.resolve(__dirname, 'src')
    return config
  },
}

module.exports = nextConfig