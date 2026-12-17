import type { Metadata } from "next";
import { Funnel_Display } from "next/font/google";
import { getViewer } from "@/lib/viewer";
import { DEFAULT_THEME, themeCss } from "@/lib/themes";
import "./globals.css";

const funnel = Funnel_Display({
  subsets: ["latin", "latin-ext"],
  variable: "--font-funnel",
  weight: "variable",
});

export const metadata: Metadata = {
  title: "LetterFoxd, by Skalrow",
  description: "Le ciné-club privé de Lightning Fox.",
  // Name under the icon when the site is added to an iPhone home screen.
  appleWebApp: { title: "LetterFoxd" },
};

const THEMES_CSS = themeCss();

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();

  return (
    <html
      lang="fr"
      className={funnel.variable}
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
