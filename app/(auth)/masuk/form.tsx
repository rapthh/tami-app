"use client";

import Link from "next/link";
import { AuthFooter } from "@/components/auth/auth-page";
import { AuthInput, EmailInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { checkCurrentPassword, checkEmail, explainError } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";

export function MasukForm() {
  const { form, field, failure, busy } = useAuthForm(
    { email: (v) => checkEmail(v.email), password: (v) => checkCurrentPassword(v.password) },
    async ({ email, password }) => {
      const { error } = await browserAuth().signInWithPassword({ email: email.trim(), password });
      if (error) return explainError(error);
      window.location.replace("/");
    },
  );

  return (
    <>
      <FormCard {...form} title="Masuk" intro="Masukkan email dan kata sandi akun TAMI kamu.">
        {failure && <FormAlert>{failure.text}</FormAlert>}
        <EmailInput {...field("email")} />
        <div className="relative">
          <AuthInput label="Kata Sandi" type="password" autoComplete="current-password" {...field("password")} />
          {/* Tampil sebaris dengan label; area ketuknya 44px. */}
          <Link href="/lupa-password" className="absolute -top-3 right-0 flex h-11 items-center text-xs font-medium text-muted hover:text-ink hover:underline">
            Lupa Password?
          </Link>
        </div>
        <Button variant="brand" type="submit" fullWidth loading={busy}>
          Masuk
        </Button>
      </FormCard>
      <AuthFooter text="Belum punya akun?" href="/daftar" label="Daftar" />
    </>
  );
}
