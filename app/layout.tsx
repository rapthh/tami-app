import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Plus_Jakarta_Sans } from "next/font/google";
import { ReloadOnRestore } from "@/components/auth/reload-on-restore";
import { SessionGuard } from "@/components/auth/session-guard";
import { ICON_NAMES } from "@/components/ui/icon";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-jakarta" });
const instrument = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-instrument" });

// Subset ikon: daftarnya di components/ui/icon.tsx (wajib urut abjad).
const ICON_FONT = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=${ICON_NAMES.join(",")}&display=block`;

export const metadata: Metadata = {
  title: { default: "TAMI", template: "%s · TAMI" },
  description: "Catat keuangan untuk sendiri, berdua, atau rame-rame.",
};

export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${instrument.variable}`}>
      <head>
        {/* display=block: supaya nama ikon tidak sempat tampil sebagai teks. */}
        <link rel="stylesheet" href={ICON_FONT} />
      </head>
      <body>
        <ReloadOnRestore />
        <SessionGuard />
        {children}
      </body>
    </html>
  );
}
