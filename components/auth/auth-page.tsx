import { supabaseEnv } from "@/lib/supabase/env";
import { EmptyState } from "../ui/empty-state";

/** Kerangka layar akun: header merek + H1, lalu satu kolom 400px. Tanpa navigasi. */
export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-[env(safe-area-inset-bottom)]">
      <header className="on-header rounded-b-sheet px-4 pt-[calc(env(safe-area-inset-top)+24px)] pb-6 text-white">
        <div className="mx-auto flex max-w-100 flex-col items-center gap-4 text-center">
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24">
              <ellipse cx="9" cy="8.5" rx="3.2" ry="4.5" transform="rotate(-35 9 8.5)" className="fill-white" />
              <ellipse cx="15" cy="8.5" rx="3.2" ry="4.5" transform="rotate(35 15 8.5)" className="fill-blue" />
              <ellipse cx="9" cy="15.5" rx="3.2" ry="4.5" transform="rotate(35 9 15.5)" className="fill-lavender" />
              <ellipse cx="15" cy="15.5" rx="3.2" ry="4.5" transform="rotate(-35 15 15.5)" className="fill-white" />
            </svg>
            TAMI
          </p>
          <h1 className="font-display text-xl font-bold lg:text-2xl">{title}</h1>
        </div>
      </header>
      <main className="p-4">
        <div className="mx-auto flex max-w-100 flex-col gap-4">
          {supabaseEnv ? (
            children
          ) : (
            <EmptyState
              error
              title="TAMI belum tersambung ke Supabase"
              description="Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY (contohnya di .env.example), lalu jalankan atau build ulang."
            />
          )}
        </div>
      </main>
    </div>
  );
}

/** Baris tautan di bawah card. */
export function AuthFooter({ children }: { children: React.ReactNode }) {
  return <p className="flex flex-wrap items-center justify-center text-sm text-muted">{children}</p>;
}
