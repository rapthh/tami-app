import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logout } from "@/components/auth/logout";
import { PageBody } from "@/components/page";
import { NameForm, PasswordForm } from "@/components/profile/profile-forms";
import { sessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil" };

export default async function Profil() {
  const user = await sessionUser();
  if (!user) redirect("/masuk");

  return (
    <PageBody>
      <NameForm name={user.name} email={user.email} />
      <PasswordForm email={user.email} />
      <Logout />
    </PageBody>
  );
}
