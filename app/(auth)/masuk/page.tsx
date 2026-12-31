import type { Metadata } from "next";
import { MasukForm } from "./form";

export const metadata: Metadata = { title: "Masuk" };

export default function Masuk() {
  return <MasukForm />;
}
