import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { getViewer } from "@/lib/viewer";
import { DEFAULT_THEME, themeCss } from "@/lib/themes";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "LetterFoxd, by Skalrow",
  description: "Le ciné-club privé de Lightning Fox.",
};

const THEMES_CSS = themeCss();

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();

  return (
    <html
      lang="fr"
      className={figtree.variable}
      data-theme={viewer?.theme ?? DEFAULT_THEME}
      suppressHydrationWarning
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: THEMES_CSS }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
