export type NavTab = { label: string; href: string; match: string[] };

export const NAV_TABS: NavTab[] = [
  { label: "Lightning Fox TV", href: "/", match: ["/films", "/series"] },
  { label: "Derniers visionnages", href: "/derniers-visionnages", match: ["/derniers-visionnages"] },
  { label: "Nouvelles sorties", href: "/cinema", match: ["/cinema"] },
  { label: "Ma TV", href: "/ma-tv", match: ["/ma-tv"] },
  { label: "Pour moi", href: "/pour-moi", match: ["/pour-moi"] },
  { label: "Stats", href: "/stats", match: ["/stats", "/tops"] },
];

export const SETTINGS = { href: "/reglages", match: ["/reglages"] };

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function activeNavHref(pathname: string): string | null {
  if (pathname === "/") return "/";
  const tab = NAV_TABS.find((t) => matches(pathname, t.match));
  if (tab) return tab.href;
  return matches(pathname, SETTINGS.match) ? SETTINGS.href : null;
}
