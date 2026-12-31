import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { supabaseEnv } from "@/lib/supabase/env";

/** Layar akun: header merek + H1, lalu satu kolom 400px. Tanpa navigasi. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-[env(safe-area-inset-bottom)]">
      <Screen group="auth">
        {supabaseEnv ? (
          children
        ) : (
          <EmptyState
            error
            title="TAMI belum tersambung ke Supabase"
            description="Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY (contohnya di .env.example), lalu jalankan atau build ulang."
          />
        )}
      </Screen>
    </div>
  );
}
