import type { FeedEntry } from "@/lib/feed";
import {
  latestWatchedOn,
  summarizeByTitle,
  titleAverage,
  type TitleSummary,
} from "@/lib/aggregate";

export type LibraryType = "all" | "movie" | "tv";
export type LibrarySort = "watched" | "rating" | "alpha" | "release";

export type LibraryFilters = {
  type: LibraryType;
  query: string;
  person: string | null;
  minRating: number | null;
  maxRating: number | null;
  from: string;
  to: string;
  genre: string;
  location: string;
  sort: LibrarySort;
  dir: "asc" | "desc";
};

export const DEFAULT_FILTERS: LibraryFilters = {
  type: "all",
  query: "",
  person: null,
  minRating: null,
  maxRating: null,
  from: "",
  to: "",
  genre: "",
  location: "",
  sort: "watched",
  dir: "desc",
};

export const SORT_OPTIONS: { value: LibrarySort; label: string; defaultDir: "asc" | "desc" }[] = [
  { value: "watched", label: "Date de visionnage", defaultDir: "desc" },
  { value: "rating", label: "Note", defaultDir: "desc" },
  { value: "alpha", label: "Alphabétique", defaultDir: "asc" },
  { value: "release", label: "Date de sortie", defaultDir: "desc" },
];

function normalize(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Filters that narrow which viewings count, before titles are grouped. */
function keepEntry(e: FeedEntry, f: LibraryFilters) {
  if (f.type !== "all" && e.media_type !== f.type) return false;
  if (f.person && e.user_id !== f.person) return false;
  if (f.from && e.watched_on < f.from) return false;
  if (f.to && e.watched_on > f.to) return false;
  if (f.location && e.locations?.name !== f.location) return false;
  return true;
}

export function filterLibrary(entries: FeedEntry[], f: LibraryFilters): TitleSummary[] {
  const q = normalize(f.query.trim());
  const titles = summarizeByTitle(entries.filter((e) => keepEntry(e, f))).filter((s) => {
    if (q && !normalize(s.title).includes(q)) return false;
    if (f.genre && !s.entries.some((e) => e.genres.includes(f.genre))) return false;
    if (f.minRating !== null || f.maxRating !== null) {
      const avg = titleAverage(s);
      if (avg === null) return false;
      if (f.minRating !== null && avg < f.minRating) return false;
      if (f.maxRating !== null && avg > f.maxRating) return false;
    }
    return true;
  });

  const value = (s: TitleSummary): number | string => {
    switch (f.sort) {
      case "rating":
        return titleAverage(s) ?? -1;
      case "alpha":
        return s.title;
      case "release":
        return s.year ?? 0;
      default:
        return latestWatchedOn(s);
    }
  };
  titles.sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    const cmp =
      typeof va === "string" ? va.localeCompare(vb as string, "fr") : va - (vb as number);
    return f.dir === "asc" ? cmp : -cmp;
  });
  return titles;
}

/** Number of narrowing filters set beyond type, search and person. */
export function activeFilterCount(f: LibraryFilters) {
  return [
    f.minRating !== null || f.maxRating !== null,
    f.from || f.to,
    f.genre,
    f.location,
  ].filter(Boolean).length;
}

export function distinctGenres(entries: FeedEntry[]) {
  return [...new Set(entries.flatMap((e) => e.genres))].sort((a, b) => a.localeCompare(b, "fr"));
}

export function distinctLocations(entries: FeedEntry[]) {
  return [
    ...new Set(entries.map((e) => e.locations?.name).filter((n): n is string => !!n)),
  ].sort((a, b) => a.localeCompare(b, "fr"));
}

/** Most recent non-empty review among a title's viewings. */
export function latestComment(s: TitleSummary): string | null {
  return (
    [...s.entries]
      .sort((a, b) => (a.watched_on < b.watched_on ? 1 : -1))
      .find((e) => e.comment)?.comment ?? null
  );
}

export function latestEntry(s: TitleSummary): FeedEntry {
  return s.entries.reduce((a, b) => (b.watched_on > a.watched_on ? b : a));
}
