import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { initials } from "@/lib/format";
import { sessionUser } from "@/lib/supabase/server";
import { Demo } from "./demo";

export const metadata: Metadata = { title: "Komponen" };

// Hanya untuk development: tidak ada di navigasi, 404 di production.
export default async function Komponen() {
  if (process.env.NODE_ENV === "production") notFound();
  const user = await sessionUser();
  return <Demo initials={initials(user?.name ?? "", user?.email ?? "")} />;
}
