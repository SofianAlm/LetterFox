export type NavTab = { label: string; href: string; match: string[] };

export const NAV_TABS: NavTab[] = [
  { label: "Derniers visionnages", href: "/", match: [] },
  { label: "Cinéma", href: "/cinema", match: ["/cinema"] },
  { label: "LetterFox TV", href: "/films", match: ["/tv", "/films", "/series"] },
  { label: "Ma TV", href: "/profile/films", match: ["/ma-tv", "/profile/films", "/profile/series"] },
  { label: "Pour moi", href: "/watchlist", match: ["/pour-moi", "/watchlist"] },
  { label: "Stats", href: "/stats", match: ["/stats", "/tops"] },
];

export const SETTINGS = { href: "/profile", match: ["/reglages", "/profile"] };

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function activeNavHref(pathname: string): string | null {
  if (pathname === "/") return "/";
  const tab = NAV_TABS.find((t) => matches(pathname, t.match));
  if (tab) return tab.href;
  return matches(pathname, SETTINGS.match) ? SETTINGS.href : null;
}
