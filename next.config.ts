import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Indikator dev ada di kiri bawah secara bawaan dan menutupi menu Transaksi.
  devIndicators: { position: "top-right" },
  // Jangan membuat AGENTS.md otomatis.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
