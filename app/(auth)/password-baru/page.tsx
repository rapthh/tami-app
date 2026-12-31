import type { Metadata } from "next";
import { PasswordBaruForm } from "./form";

export const metadata: Metadata = { title: "Password baru" };

export default function PasswordBaru() {
  return <PasswordBaruForm />;
}
