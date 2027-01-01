import type { Metadata } from "next";
import { AuthHeader } from "@/components/auth/auth-page";
import { COLUMN } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Nggak ketemu" };

/** Alamat yang tidak ada. Yang belum login tidak sampai sini: proxy.ts mengarahkannya ke Masuk. */
export default function NotFound() {
  return (
    <div className="min-h-dvh pb-[env(safe-area-inset-bottom)]">
      <AuthHeader title="Nggak ketemu" />
      <main className="relative z-10 -mt-8">
        <div className={`${COLUMN} pb-4`}>
          <EmptyState
            title="Halamannya nggak ada"
            description="Alamatnya salah, atau halamannya udah dipindah."
            action={
              <ButtonLink href="/" variant="primary">
                Ke Beranda
              </ButtonLink>
            }
          />
        </div>
      </main>
    </div>
  );
}
