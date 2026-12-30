import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { DaftarForm } from "./form";

export const metadata: Metadata = { title: "Daftar" };

export default function Daftar() {
  return (
    <AuthPage title="Daftar">
      <DaftarForm />
    </AuthPage>
  );
}
