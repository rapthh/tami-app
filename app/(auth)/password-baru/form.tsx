"use client";

import { useEffect, useState } from "react";
import { AuthFooter } from "@/components/auth/auth-page";
import { ConfirmPasswordInput, NewPasswordInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { LockReset } from "@/components/auth/icons";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";
import { checkConfirmation, checkNewPassword, explainError, fromRecovery } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";

type View = "checking" | "form" | "done" | "expired" | "expired-logged-in" | "no-link";

async function checkLink(): Promise<View> {
  const auth = browserAuth();
  // Menukar ?code= dari link jadi sesi, dan membuangnya dari URL kalau berhasil.
  const { error } = await auth.initialize();
  const { data } = await auth.getSession();
  // `code` masih ada = link diminta dari browser lain. Jangan sampai password akun yang sedang login ikut terganti.
  const failed = error || new URLSearchParams(window.location.search).has("code");
  if (!data.session) return "expired";
  if (failed) return "expired-logged-in";
  // Login biasa: ganti password wajib lewat Profil, yang menanyakan password sekarang.
  const { data: token } = await auth.getClaims();
  return fromRecovery(token?.claims.amr) ? "form" : "no-link";
}

export function PasswordBaruForm() {
  const [view, setView] = useState<View>("checking");

  useEffect(() => {
    checkLink().then(setView, () => setView("expired"));
  }, []);

  if (view === "checking") {
    return (
      <Card padding="p-6">
        <SkeletonStatus className="gap-4">
          <Skeleton round className="h-12" />
          <Skeleton round className="h-12" />
          <Skeleton round className="h-12" />
        </SkeletonStatus>
      </Card>
    );
  }
  if (view === "form") return <NewPasswordForm onView={setView} />;
  if (view === "done") {
    return (
      <EmptyState
        icon="check_circle"
        focusTitle
        title="Password sudah diganti"
        description="Lain kali masuk pakai password yang baru."
        action={
          <ButtonLink href="/" variant="brand">
            Lanjut ke Beranda
          </ButtonLink>
        }
      />
    );
  }
  return (
    <>
      <EmptyState
        error
        focusTitle
        title={view === "no-link" ? "Buka dari link di email, ya" : "Link-nya udah nggak berlaku"}
        description={view === "no-link" ? "Masih ingat password sekarang? Ganti lewat Profil. Kalau lupa, minta link baru." : "Minta link baru, lalu buka dari browser yang sama."}
        action={
          <ButtonLink href="/lupa-password" variant="brand">
            Minta link baru
          </ButtonLink>
        }
      />
      {view === "expired" && <AuthFooter href="/masuk" label="Balik ke Masuk" />}
      {view === "expired-logged-in" && <AuthFooter href="/" label="Ke Beranda" />}
      {view === "no-link" && <AuthFooter href="/lainnya/profil" label="Ke Profil" />}
    </>
  );
}

function NewPasswordForm({ onView }: { onView: (view: View) => void }) {
  const { form, field, failure, busy } = useAuthForm(
    {
      password: (v) => checkNewPassword(v.password),
      konfirmasi: (v) => checkConfirmation(v.konfirmasi, v.password),
    },
    async ({ password }) => {
      const { error } = await browserAuth().updateUser({ password });
      const failed = error ? explainError(error) : undefined;
      if (failed && failed.reason !== "session") return failed;
      onView(failed ? "expired" : "done");
    },
  );

  return (
    <FormCard {...form} title="Buat password baru" intro="Bikin kata sandi baru buat akun kamu." icon={<LockReset />}>
      {failure && <FormAlert>{failure.text}</FormAlert>}
      <NewPasswordInput label="Kata Sandi Baru" {...field("password")} />
      <ConfirmPasswordInput {...field("konfirmasi")} />
      <Button variant="brand" type="submit" fullWidth loading={busy}>
        Simpan password
      </Button>
    </FormCard>
  );
}
