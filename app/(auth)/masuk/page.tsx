import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { MasukForm } from "./form";

export const metadata: Metadata = { title: "Masuk" };

export default function Masuk() {
  return (
    <AuthPage title="Masuk">
      <MasukForm />
    </AuthPage>
  );
}
