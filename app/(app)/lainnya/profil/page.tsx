import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logout } from "@/components/auth/logout";
import { PageBody } from "@/components/page";
import { EmailForm, NameForm, PasswordForm } from "@/components/profile/profile-forms";
import { Walker } from "@/components/profile/walker";
import { initials } from "@/lib/format";
import { sessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil" };

export default async function Profil() {
  const user = await sessionUser();
  if (!user) redirect("/masuk");

  return (
    <PageBody>
      <Walker />
      <div className="contents lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-4">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <NameForm name={user.name} email={user.email} mark={initials(user.name, user.email)} />
          <EmailForm email={user.email} />
          <PasswordForm email={user.email} />
        </div>
        <Logout />
      </div>
    </PageBody>
  );
}
