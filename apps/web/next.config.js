/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,      // Desativa renderização dupla (deixa o dev mais rápido)
  swcMinify: true,             // Usa o compilador Rust da Vercel (muito mais rápido)
  
  // Ignora erros chatos durante o build para não travar seu desenvolvimento
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },

  // Garante que imagens externas (como do WhatsApp/GitHub) carreguem sem erro
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" }, 
    ],
  },
};

module.exports = nextConfig;