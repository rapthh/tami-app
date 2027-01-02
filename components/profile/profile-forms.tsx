"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  changeEmail,
  changePassword,
  checkConfirmation,
  checkCurrentPassword,
  checkEmail,
  checkName,
  checkNewPassword,
  saveName,
  type Failure,
} from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";
import { ConfirmPasswordInput, NewPasswordInput } from "../auth/fields";
import { setSigningOutHere } from "../auth/session-guard";
import { useAuthForm } from "../auth/use-auth-form";
import { Avatar } from "../avatar";
import { Button, ButtonLink } from "../ui/button";
import { Card } from "../ui/card";
import { FormAlert } from "../ui/form-alert";
import { Icon, type IconName } from "../ui/icon";
import { Input } from "../ui/input";

function Heading({ icon, circle, children }: { icon: IconName; circle: string; children: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-ink ${circle}`}>
        <Icon name={icon} />
      </span>
      <h2 className="font-display text-lg font-semibold">{children}</h2>
    </div>
  );
}

// Sesi di perangkat dihapus dulu; kalau tidak, /masuk bisa melempar balik ke Beranda.
async function signInAgain(event: React.MouseEvent) {
  event.preventDefault();
  setSigningOutHere(true);
  await browserAuth().signOut({ scope: "local" }).catch(() => {});
  window.location.replace("/masuk");
}

function SaveAlert({ failure }: { failure: Failure }) {
  // Teks sesi bawaan bicara soal link; di sini tidak ada link (DESIGN.md 12.6).
  if (failure.reason !== "session") return <FormAlert>{failure.text}</FormAlert>;
  return (
    <FormAlert>
      Sesi kamu udah habis. Masuk lagi dulu, ya.
      {/* Tanpa prefetch: lewat proxy.ts, prefetch bisa menghapus sesi lalu halaman pindah sebelum pesannya terbaca. */}
      <Link href="/masuk" prefetch={false} onClick={signInAgain} className="flex h-11 w-fit items-center font-semibold underline">
        Masuk lagi
      </Link>
    </FormAlert>
  );
}

type SubmitProps = {
  label: string;
  variant: "primary" | "secondary";
  busy: boolean;
  /** Pesan sesudah berhasil. */
  done?: string;
  check: boolean;
};

/** Tombol kirim dengan pesan sukses di bawahnya. Wadah role="status" selalu ada supaya pesannya dibacakan. */
function Submit({ label, variant, busy, done, check }: SubmitProps) {
  return (
    <div className="lg:flex lg:flex-col lg:items-end">
      <Button type="submit" variant={variant} fullWidth className="lg:w-auto" loading={busy}>
        {label}
      </Button>
      <div role="status" className="lg:w-full lg:text-right">
        {done && (
          <p className="flex items-center gap-2 pt-4 text-sm text-ink">
            {check && (
              <span className="flex text-income">
                <Icon name="check_circle" size={16} />
              </span>
            )}
            {done}
          </p>
        )}
      </div>
    </div>
  );
}

const SAME_NAME = "Namanya masih sama.";

export function NameForm({ name, email, mark }: { name: string; email: string; mark: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(name);
  const [done, setDone] = useState<string>();
  const { form, field, failure, busy } = useAuthForm(
    { nama: (v) => checkName(v.nama) },
    async ({ nama }, element) => {
      const next = nama.trim();
      const input = element.elements.namedItem("nama") as HTMLInputElement;
      if (next === saved) {
        setDone(SAME_NAME);
      } else {
        const result = await saveName(browserAuth(), next);
        if ("failure" in result) return result.failure;
        setSaved(next);
        setDone(result.synced ? "Nama sudah disimpan." : "Nama sudah disimpan. Di layar lain mungkin baru ikut sebentar lagi.");
        router.refresh();
      }
      input.value = next;
    },
    true,
  );

  return (
    <Card>
      <form
        {...form}
        onSubmit={(event) => {
          setDone(undefined);
          form.onSubmit(event);
        }}
        onChange={() => setDone(undefined)}
        // scroll-mb: elemen yang difokus tidak berhenti di balik navbar bawah.
        className="flex flex-col gap-4 **:scroll-mb-24"
      >
        <div className="flex items-center gap-4 border-b border-line/40 pb-4">
          <Avatar initials={mark} size="card" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold">Info akun</h2>
            <p className="text-xs text-muted">Identitas yang tampil di semua space kamu.</p>
          </div>
        </div>
        {failure && <SaveAlert failure={failure} />}
        <Input label="Nama lengkap" icon="person" autoComplete="name" autoCapitalize="words" defaultValue={name} {...field("nama")} />
        <div>
          <p className="text-sm font-semibold">Email</p>
          <p className="text-base wrap-anywhere">{email}</p>
          <p className="text-xs text-muted">Dipakai buat masuk. Gantinya di card Email.</p>
        </div>
        <Submit label="Simpan nama" variant="primary" busy={busy} done={done} check={done !== SAME_NAME} />
      </form>
    </Card>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const [done, setDone] = useState(false);
  // Naik tiap sukses: field dipasang ulang, jadi kosong dan tersembunyi lagi.
  const [round, setRound] = useState(0);
  const { form, field, failure, busy } = useAuthForm(
    {
      sekarang: (v) => checkCurrentPassword(v.sekarang),
      password: (v) => checkNewPassword(v.password),
      konfirmasi: (v) => checkConfirmation(v.konfirmasi, v.password),
    },
    async ({ sekarang, password }, element) => {
      const failed = await changePassword(browserAuth(), email, sekarang, password);
      if (failed) return failed;
      // Dikirim pakai Enter: fokus pindah ke tombol, supaya tidak hilang saat fieldnya dipasang ulang.
      if (element.contains(document.activeElement)) element.querySelector<HTMLButtonElement>('[type="submit"]')!.focus();
      setRound((current) => current + 1);
      setDone(true);
    },
    true,
  );

  return (
    <Card>
      <form
        {...form}
        onSubmit={(event) => {
          setDone(false);
          form.onSubmit(event);
        }}
        onChange={() => setDone(false)}
        className="flex flex-col gap-4 **:scroll-mb-24"
      >
        <Heading icon="lock" circle="bg-lavender">
          Password
        </Heading>
        {failure && <SaveAlert failure={failure} />}
        {/* Supaya pengelola password memperbarui akun yang benar. */}
        <input type="text" name="username" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden="true" className="sr-only" />
        <div className="flex flex-col">
          <Input key={round} label="Password sekarang" icon="lock" type="password" autoComplete="current-password" {...field("sekarang")} />
          <ButtonLink href="/lupa-password" className="-mr-4 self-end">
            Lupa password?
          </ButtonLink>
        </div>
        <div className="flex flex-col gap-4 xl:grid xl:grid-cols-2 xl:items-start">
          <NewPasswordInput key={`baru-${round}`} label="Password baru" {...field("password")} />
          <ConfirmPasswordInput key={`konfirmasi-${round}`} {...field("konfirmasi")} />
        </div>
        <Submit label="Ganti password" variant="secondary" busy={busy} done={done ? "Password sudah diganti." : undefined} check />
      </form>
    </Card>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [sentTo, setSentTo] = useState<string>();
  const [round, setRound] = useState(0);
  const { form, field, failure, busy } = useAuthForm(
    { baru: (v) => checkEmail(v.baru), sekarang: (v) => checkCurrentPassword(v.sekarang) },
    async ({ baru, sekarang }, element) => {
      const next = baru.trim();
      const failed = await changeEmail(browserAuth(), email, sekarang, next, `${window.location.origin}/lainnya/profil`);
      if (failed) return failed;
      if (element.contains(document.activeElement)) element.querySelector<HTMLButtonElement>('[type="submit"]')!.focus();
      setRound((current) => current + 1);
      setSentTo(next);
    },
    true,
  );

  return (
    <Card>
      <form
        {...form}
        onSubmit={(event) => {
          setSentTo(undefined);
          form.onSubmit(event);
        }}
        onChange={() => setSentTo(undefined)}
        className="flex flex-col gap-4 **:scroll-mb-24"
      >
        <Heading icon="mail" circle="bg-blue">
          Email
        </Heading>
        {failure && <SaveAlert failure={failure} />}
        <Input key={`email-${round}`} label="Email baru" icon="mail" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} {...field("baru")} />
        <Input key={`password-${round}`} label="Password kamu" icon="lock" type="password" autoComplete="current-password" {...field("sekarang")} />
        <Submit
          label="Ganti email"
          variant="secondary"
          busy={busy}
          done={sentTo ? `Cek email di ${sentTo} (dan email lama kalau diminta), lalu klik linknya. Sebelum itu, masuknya masih pakai email lama.` : undefined}
          check
        />
      </form>
    </Card>
  );
}
