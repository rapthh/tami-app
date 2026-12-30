import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Demo } from "./demo";

export const metadata: Metadata = { title: "Komponen" };

// Hanya untuk development: tidak ada di navigasi, 404 di production.
export default function Komponen() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Demo />;
}
