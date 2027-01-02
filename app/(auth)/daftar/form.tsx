"use client";

import Link from "next/link";
import { AuthFooter } from "@/components/auth/auth-page";
import { ConfirmPasswordInput, EmailInput, NewPasswordInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { checkConfirmation, checkEmail, checkName, checkNewPassword, explainError } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";

export function DaftarForm() {
  const { form, field, failure, busy } = useAuthForm(
    {
      nama: (v) => checkName(v.nama),
      email: (v) => checkEmail(v.email),
      password: (v) => checkNewPassword(v.password),
      konfirmasi: (v) => checkConfirmation(v.konfirmasi, v.password),
    },
    async ({ nama, email, password }) => {
      const { data, error } = await browserAuth().signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: nama.trim() } },
      });
      if (error) return explainError(error);
      // Tanpa sesi = "Confirm email" menyala di Supabase. Layar "cek email" belum ada (DESIGN.md 7.1).
      if (!data.session) return explainError({});
      window.location.replace("/");
    },
  );

  return (
    <>
      <FormCard {...form} title="Daftar" intro="Bikin akun buat mulai catat keuangan kamu.">
        {failure && (
          <FormAlert>
            {failure.text}
            {failure.reason === "taken" && (
              <Link href="/masuk" className="flex h-11 w-fit items-center font-semibold underline">
                Masuk aja
              </Link>
            )}
          </FormAlert>
        )}
        <Input label="Nama lengkap" icon="person" autoComplete="name" autoCapitalize="words" {...field("nama")} />
        <EmailInput {...field("email")} />
        <NewPasswordInput {...field("password")} />
        <ConfirmPasswordInput {...field("konfirmasi")} />
        <Button variant="brand" type="submit" fullWidth loading={busy} iconRight="arrow_forward">
          Daftar
        </Button>
      </FormCard>
      <AuthFooter text="Sudah punya akun?">
        <ButtonLink href="/masuk">Masuk</ButtonLink>
      </AuthFooter>
    </>
  );
}
