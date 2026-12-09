import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileTabs } from "@/components/ProfileTabs";
import { PageHeader } from "@/components/ui";

export default async function ProfileLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: rows } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .limit(1)
    .returns<{ is_admin: boolean }[]>();
  const isAdmin = rows?.[0]?.is_admin ?? false;

  return (
    <div>
      <PageHeader title="Profil" subtitle="Ton compte et tes visionnages." />
      <ProfileTabs isAdmin={isAdmin} />
      {children}
    </div>
  );
}
