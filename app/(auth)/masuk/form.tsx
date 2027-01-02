"use client";

import { AuthFooter } from "@/components/auth/auth-page";
import { EmailInput } from "@/components/auth/fields";
import { FormCard } from "@/components/auth/form-card";
import { useAuthForm } from "@/components/auth/use-auth-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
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
      <FormCard {...form} title="Masuk" intro="Lanjut catat keuangan kamu.">
        {failure && <FormAlert>{failure.text}</FormAlert>}
        <EmailInput {...field("email")} />
        <div className="flex flex-col">
          <Input label="Password" icon="lock" type="password" autoComplete="current-password" {...field("password")} />
          <ButtonLink href="/lupa-password" className="-mr-4 self-end">
            Lupa password?
          </ButtonLink>
        </div>
        <Button variant="brand" type="submit" fullWidth loading={busy} iconRight="arrow_forward">
          Masuk
        </Button>
      </FormCard>
      <AuthFooter text="Belum punya akun?">
        <ButtonLink href="/daftar">Daftar</ButtonLink>
      </AuthFooter>
    </>
  );
}
