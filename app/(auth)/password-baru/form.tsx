"use client";

import { useEffect, useState } from "react";
import { AuthFooter } from "@/components/auth/auth-page";
import { ConfirmPasswordInput, NewPasswordInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";
import { checkConfirmation, checkNewPassword, explainError } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";

type View = "checking" | "form" | "done" | "expired" | "expired-logged-in";

async function checkLink(): Promise<View> {
  const auth = browserAuth();
  // Menukar ?code= dari link jadi sesi, dan membuangnya dari URL kalau berhasil.
  const { error } = await auth.initialize();
  const { data } = await auth.getSession();
  // `code` masih ada = link diminta dari browser lain. Jangan sampai password akun yang sedang login ikut terganti.
  const failed = error || new URLSearchParams(window.location.search).has("code");
  if (data.session) return failed ? "expired-logged-in" : "form";
  return "expired";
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
        title="Link-nya udah nggak berlaku"
        description="Minta link baru, lalu buka dari browser yang sama."
        action={
          <ButtonLink href="/lupa-password" variant="brand">
            Minta link baru
          </ButtonLink>
        }
      />
      <AuthFooter>
        {view === "expired" ? (
          <ButtonLink href="/masuk">Balik ke Masuk</ButtonLink>
        ) : (
          <ButtonLink href="/">Ke Beranda</ButtonLink>
        )}
      </AuthFooter>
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
    <FormCard {...form} title="Buat password baru" intro="Bikin password baru buat akun kamu.">
      {failure && <FormAlert>{failure.text}</FormAlert>}
      <NewPasswordInput label="Password baru" {...field("password")} />
      <ConfirmPasswordInput {...field("konfirmasi")} />
      <Button variant="brand" type="submit" fullWidth loading={busy}>
        Simpan password
      </Button>
    </FormCard>
  );
}
