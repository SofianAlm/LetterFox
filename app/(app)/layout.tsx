import { TopNav } from "@/components/TopNav";
import { RefreshButton } from "@/components/RefreshButton";
import { getViewer } from "@/lib/viewer";
import { VERSION } from "@/lib/version";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav
        displayName={viewer?.displayName ?? null}
        avatarColor={viewer?.avatarColor ?? null}
        actions={<RefreshButton />}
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
