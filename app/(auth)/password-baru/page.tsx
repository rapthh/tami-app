import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { PasswordBaruForm } from "./form";

export const metadata: Metadata = { title: "Password baru" };

export default function PasswordBaru() {
  return (
    <AuthPage title="Buat password baru">
      <PasswordBaruForm />
    </AuthPage>
  );
}
