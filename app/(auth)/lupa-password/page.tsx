import type { Metadata } from "next";
import { isLoggedIn } from "@/lib/supabase/server";
import { LupaPasswordForm } from "./form";

export const metadata: Metadata = { title: "Lupa password" };

export default async function LupaPassword() {
  return <LupaPasswordForm loggedIn={await isLoggedIn()} />;
}
