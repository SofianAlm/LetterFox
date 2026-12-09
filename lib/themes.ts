// oklch() arguments, so the swatches and the generated CSS share one source.
type ThemeColors = {
  bg: string;
  s1: string;
  s2: string;
  s3: string;
  text: string;
  muted: string;
  primary: string;
  primaryFg: string;
};

export type Theme = ThemeColors & { id: string; name: string; scheme: "dark" | "light" };

export const THEMES: Theme[] = [
  { id: "midnight", name: "Midnight", scheme: "dark", bg: "15% 0.03 260", s1: "19% 0.035 260", s2: "23% 0.04 260", s3: "28% 0.045 260", text: "96% 0.01 260", muted: "72% 0.02 260", primary: "72% 0.14 250", primaryFg: "16% 0.03 260" },
  { id: "dusk", name: "Dusk", scheme: "dark", bg: "16% 0.02 60", s1: "20% 0.03 60", s2: "25% 0.035 60", s3: "30% 0.04 60", text: "96% 0.01 70", muted: "73% 0.02 70", primary: "80% 0.14 75", primaryFg: "18% 0.03 60" },
  { id: "ocean", name: "Ocean", scheme: "dark", bg: "16% 0.03 230", s1: "20% 0.035 220", s2: "25% 0.04 210", s3: "30% 0.045 205", text: "95% 0.01 210", muted: "73% 0.02 210", primary: "76% 0.12 195", primaryFg: "16% 0.03 220" },
  { id: "aurora", name: "Aurora", scheme: "dark", bg: "15% 0.03 200", s1: "19% 0.04 190", s2: "24% 0.045 175", s3: "29% 0.05 165", text: "95% 0.01 180", muted: "73% 0.02 180", primary: "78% 0.15 158", primaryFg: "16% 0.04 190" },
  { id: "slate", name: "Slate", scheme: "dark", bg: "17% 0.012 250", s1: "21% 0.014 250", s2: "26% 0.016 250", s3: "31% 0.018 250", text: "95% 0.006 250", muted: "72% 0.012 250", primary: "72% 0.07 250", primaryFg: "17% 0.02 250" },
  { id: "noir", name: "Noir", scheme: "dark", bg: "13% 0.004 0", s1: "17% 0.006 10", s2: "22% 0.01 15", s3: "27% 0.02 20", text: "95% 0.004 0", muted: "70% 0.01 15", primary: "63% 0.22 25", primaryFg: "98% 0 0" },
  { id: "ember", name: "Ember", scheme: "dark", bg: "15% 0.02 40", s1: "19% 0.03 38", s2: "24% 0.04 36", s3: "29% 0.05 34", text: "95% 0.01 45", muted: "73% 0.02 45", primary: "72% 0.17 50", primaryFg: "16% 0.03 40" },
  { id: "plum", name: "Plum", scheme: "dark", bg: "16% 0.035 310", s1: "20% 0.04 310", s2: "25% 0.05 308", s3: "30% 0.055 306", text: "95% 0.01 310", muted: "73% 0.02 310", primary: "72% 0.15 308", primaryFg: "16% 0.03 310" },
  { id: "velvet", name: "Velvet", scheme: "dark", bg: "15% 0.045 350", s1: "19% 0.05 350", s2: "24% 0.06 350", s3: "29% 0.065 348", text: "95% 0.012 350", muted: "74% 0.025 350", primary: "70% 0.19 352", primaryFg: "98% 0 0" },
  { id: "forest", name: "Forest", scheme: "dark", bg: "15% 0.03 150", s1: "19% 0.035 150", s2: "24% 0.04 148", s3: "29% 0.045 146", text: "95% 0.012 150", muted: "73% 0.02 150", primary: "72% 0.14 150", primaryFg: "15% 0.03 150" },
  { id: "matinee", name: "Matinee", scheme: "light", bg: "98% 0.005 250", s1: "100% 0 0", s2: "96% 0.006 250", s3: "92% 0.01 250", text: "22% 0.02 255", muted: "46% 0.02 255", primary: "58% 0.16 255", primaryFg: "99% 0 0" },
  { id: "nordic", name: "Nordic", scheme: "light", bg: "97% 0.005 230", s1: "100% 0 0", s2: "95% 0.006 230", s3: "91% 0.01 230", text: "24% 0.015 235", muted: "47% 0.016 235", primary: "54% 0.09 235", primaryFg: "99% 0 0" },
  { id: "popcorn", name: "Popcorn", scheme: "light", bg: "98% 0.012 85", s1: "100% 0 0", s2: "96% 0.014 80", s3: "92% 0.02 75", text: "26% 0.03 60", muted: "48% 0.03 60", primary: "62% 0.15 55", primaryFg: "99% 0 0" },
  { id: "sky", name: "Sky", scheme: "light", bg: "98% 0.01 230", s1: "100% 0 0", s2: "95% 0.012 225", s3: "91% 0.02 220", text: "24% 0.025 235", muted: "47% 0.025 235", primary: "60% 0.13 235", primaryFg: "99% 0 0" },
  { id: "sage", name: "Sage", scheme: "light", bg: "97% 0.012 150", s1: "100% 0 0", s2: "95% 0.014 150", s3: "91% 0.02 150", text: "25% 0.025 150", muted: "47% 0.025 150", primary: "52% 0.11 150", primaryFg: "99% 0 0" },
  { id: "sakura", name: "Sakura", scheme: "light", bg: "98% 0.012 350", s1: "100% 0 0", s2: "96% 0.016 350", s3: "92% 0.024 350", text: "26% 0.03 352", muted: "48% 0.03 352", primary: "64% 0.14 352", primaryFg: "99% 0 0" },
];

export const DEFAULT_THEME = "midnight";

export function isThemeId(id: unknown): id is string {
  return typeof id === "string" && THEMES.some((t) => t.id === id);
}

/** One `:root[data-theme=…]` block per theme (midnight is also the :root default). */
export function themeCss(): string {
  return THEMES.map((t) => {
    const dark = t.scheme === "dark";
    return `:root[data-theme="${t.id}"]{--bg:oklch(${t.bg});--surface-1:oklch(${t.s1});--surface-2:oklch(${t.s2});--surface-3:oklch(${t.s3});--text:oklch(${t.text});--text-muted:oklch(${t.muted});--text-faint:${
      t.id === DEFAULT_THEME ? "oklch(56% 0.02 260)" : "color-mix(in oklab,var(--text-muted) 65%,var(--bg))"
    };--primary:oklch(${t.primary});--primary-fg:oklch(${t.primaryFg});--ring:oklch(${t.primary});--border:${
      dark ? "oklch(100% 0 0 / 0.1)" : "oklch(0% 0 0 / 0.09)"
    };--border-strong:${dark ? "oklch(100% 0 0 / 0.16)" : "oklch(0% 0 0 / 0.15)"};color-scheme:${t.scheme}}`;
  }).join("\n");
}
