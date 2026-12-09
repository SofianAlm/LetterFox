import { createClient } from "@/lib/supabase/server";
import { TopNav } from "@/components/TopNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { RefreshButton } from "@/components/RefreshButton";
import { VERSION } from "@/lib/version";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let displayName: string | null = null;
  let avatarColor: string | null = null;
  if (user) {
    const { data: profileRows } = await supabase
      .from("profiles")
      .select("display_name, avatar_color")
      .eq("id", user.id)
      .limit(1)
      .returns<{ display_name: string; avatar_color: string | null }[]>();
    displayName = profileRows?.[0]?.display_name ?? user.email ?? "?";
    avatarColor = profileRows?.[0]?.avatar_color ?? null;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav
        displayName={displayName}
        avatarColor={avatarColor}
        actions={
          <>
            <RefreshButton />
            <ThemeToggle className="h-8 w-14" />
          </>
        }
      />
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 pb-16 pt-7">{children}</main>
      <footer className="site-footer mx-auto w-full max-w-[1100px] border-t border-border px-6 py-6">
        © {new Date().getFullYear()} · made by{" "}
        <a href="https://skalrow.fr" className="footer-brand">
          Skalrow
        </a>{" "}
        · {VERSION}
      </footer>
    </div>
  );
}
