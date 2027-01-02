"use client";

import { useEffect, useState } from "react";
import { EmailInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { LockReset, MailCheck } from "@/components/auth/icons";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { focusOnMount } from "@/components/ui/focus";
import { FormAlert } from "@/components/ui/form-alert";
import { Icon } from "@/components/ui/icon";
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

  // Yang sedang login tidak diarahkan ke Masuk: halaman itu akan melemparnya ke Beranda.
  const back = loggedIn ? { href: "/", label: "Ke Beranda" } : { href: "/masuk", label: "Kembali ke Masuk" };
  if (sentTo) return <Sent email={sentTo} back={back} />;

  return (
    <>
      <FormCard
        {...form}
        title="Pulihkan Password"
        intro="Masukkan email yang terhubung dengan akun TAMI kamu. Kami akan mengirimkan tautan untuk membuat kata sandi baru."
        icon={<LockReset />}
      >
        {failure && <FormAlert>{failure.text}</FormAlert>}
        <EmailInput {...field("email")} />
        <Button variant="brand" type="submit" fullWidth loading={busy}>
          Kirim Tautan
        </Button>
      </FormCard>
      <p className="flex justify-center">
        <ButtonLink href={back.href}>
          <Icon name="arrow_back" size={16} />
          {back.label}
        </ButtonLink>
      </p>
    </>
  );
}

function Sent({ email, back }: { email: string; back: { href: string; label: string } }) {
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
    <Card padding="p-6" className="lg:p-0">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-full bg-lavender text-income-strong">
            <MailCheck />
          </span>
          <span className="rounded-full bg-lavender px-3 py-1 text-xs font-medium">Tautan terkirim</span>
        </div>
        <div className="flex flex-col gap-2">
          <h1 ref={focusOnMount} tabIndex={-1} className="font-display text-2xl font-bold text-balance">
            Link sudah dikirim, cek inbox kamu
          </h1>
          {/* "Kalau terdaftar": layar ini tidak boleh membocorkan email mana yang punya akun. */}
          <p className="text-sm text-pretty text-muted wrap-anywhere">
            Kalau <span className="font-semibold text-ink">{email}</span> terdaftar, tautan pemulihan sudah dikirim ke sana. Buka email itu untuk
            mengatur ulang kata sandi kamu. Cek folder spam juga.
          </p>
        </div>
        {failure && <FormAlert>{failure.text}</FormAlert>}
        <div className="flex flex-col gap-1">
          <ButtonLink href={back.href} variant="brand" fullWidth>
            {back.label}
          </ButtonLink>
          <Button variant="tertiary" loading={busy} aria-disabled={left > 0} onClick={resend}>
            {/* Hitungan mundur tidak dibacakan pembaca layar tiap detik. */}
            Belum masuk? Kirim ulang tautan{left > 0 && <span aria-hidden="true"> ({left} dtk)</span>}
          </Button>
          <p role="status" className="text-center text-sm text-muted">
            {resent && <span className="block">Sudah dikirim lagi.</span>}
          </p>
        </div>
      </div>
    </Card>
  );
}
