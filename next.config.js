/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Serve camp photos straight from their source instead of through
    // Vercel Image Optimization. The free plan's 5,000 monthly
    // transformations ran out, and every extra resize now fails with 402.
    // Airtable attachment links change every few hours, so each page
    // rebuild counted as brand-new images and burned through the allowance.
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
  // A camp's page address comes from its name, so renaming a listing in
  // Airtable moves its page. Send the old address (and any ?review=1 link
  // already emailed to the camp) to the new one.
  async redirects() {
    return [
      {
        source: '/camps/umlauf-sculpture-garden-summer-camp',
        destination: '/camps/umlauf-sculpture-garden-museum-summer-art-camp',
        permanent: true,
      },
    ]
  },
}
module.exports = nextConfig
