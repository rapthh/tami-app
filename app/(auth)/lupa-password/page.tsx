import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { LupaPasswordForm } from "./form";

export const metadata: Metadata = { title: "Lupa password" };

export default function LupaPassword() {
  return (
    <AuthPage title="Lupa password">
      <LupaPasswordForm />
    </AuthPage>
  );
}
