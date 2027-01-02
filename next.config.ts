import type { NextConfig } from "next";

// Tanpa script-src: butuh nonce per permintaan. Yang di sini menutup bingkai situs lain, <base>, plugin, dan kirim form ke luar.
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
  // Indikator dev ada di kiri bawah secara bawaan dan menutupi menu Transaksi.
  devIndicators: { position: "top-right" },
  // Jangan membuat AGENTS.md otomatis.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Menu yang di-prefetch paling lama 30 detik (bawaan 5 menit): datanya bisa berubah dari anggota lain.
    staleTimes: { static: 30 },
  },
};

export default nextConfig;
