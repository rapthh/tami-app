import type { Metadata } from "next";
import { DaftarForm } from "./form";

export const metadata: Metadata = { title: "Daftar" };

export default function Daftar() {
  return <DaftarForm />;
}
