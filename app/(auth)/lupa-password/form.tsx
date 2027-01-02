"use client";

import { useEffect, useState } from "react";
import { AuthFooter } from "@/components/auth/auth-page";
import { EmailInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { checkEmail, explainError, type Failure } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";

const WAIT_SECONDS = 60;

async function sendLink(email: string) {
  const { error } = await browserAuth().resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/password-baru`,
  });
  return error ? explainError(error) : undefined;
}

export function LupaPasswordForm({ loggedIn }: { loggedIn: boolean }) {
  const [sentTo, setSentTo] = useState<string>();
  const { form, field, failure, busy } = useAuthForm({ email: (v) => checkEmail(v.email) }, async (values) => {
    const email = values.email.trim();
    const failed = await sendLink(email);
    if (!failed) setSentTo(email);
    return failed;
  });

  return (
    <>
      {sentTo ? (
        <Sent email={sentTo} />
      ) : (
        <FormCard {...form} title="Lupa password" intro="Tulis email akun kamu, nanti kami kirim link buat ganti password.">
          {failure && <FormAlert>{failure.text}</FormAlert>}
          <EmailInput {...field("email")} />
          <Button variant="brand" type="submit" fullWidth loading={busy} iconRight="send">
            Kirim link
          </Button>
        </FormCard>
      )}
      <AuthFooter>
        {loggedIn ? <ButtonLink href="/">Ke Beranda</ButtonLink> : <ButtonLink href="/masuk">Balik ke Masuk</ButtonLink>}
      </AuthFooter>
    </>
  );
}

function Sent({ email }: { email: string }) {
  const [sentAt, setSentAt] = useState(() => Date.now());
  const [left, setLeft] = useState(WAIT_SECONDS);
  const [failure, setFailure] = useState<Failure>();
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    // Dihitung dari jam, bukan dikurangi satu-satu: timer melambat saat tab di belakang.
    const timer = setInterval(() => {
      setLeft(Math.max(0, WAIT_SECONDS - Math.floor((Date.now() - sentAt) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [sentAt]);

  async function resend() {
    if (left > 0) return;
    setBusy(true);
    setFailure(undefined);
    setResent(false);
    const failed = await sendLink(email).catch(explainError);
    setBusy(false);
    setFailure(failed);
    if (failed) return;
    setResent(true);
    setSentAt(Date.now());
    setLeft(WAIT_SECONDS);
  }

  return (
    <>
      {failure && <FormAlert>{failure.text}</FormAlert>}
      <EmptyState
        icon="mail"
        focusTitle
        title="Cek email kamu"
        description={`Kalau ${email} terdaftar, link ganti password sudah dikirim ke sana. Cek folder spam juga.`}
        action={
          <div>
            <Button variant="secondary" loading={busy} aria-disabled={left > 0} onClick={resend}>
              {/* Hitungan mundur tidak dibacakan pembaca layar tiap detik. */}
              Kirim ulang{left > 0 && <span aria-hidden="true"> ({left} dtk)</span>}
            </Button>
            <p role="status" className="text-sm text-muted">
              {resent && <span className="block pt-2">Sudah dikirim lagi.</span>}
            </p>
          </div>
        }
      />
    </>
  );
}
