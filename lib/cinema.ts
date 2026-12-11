// Pure helpers for the Nouvelles sorties page (A1): the filters live in the URL so a
// view can be shared and the back button works. Safe on server and client.

export type CinemaType = "movie" | "tv";
/** What the page lists: both, or one media type. */
export type CinemaScope = "all" | CinemaType;
export type CinemaPeriod = "1w" | "1m" | "3m" | "1y" | "upcoming" | "custom";
export type CinemaSort = "recent" | "popular" | "rating";

export type CinemaFilters = {
  type: CinemaScope;
  period: CinemaPeriod;
  from: string;
  to: string;
  genre: string;
  person: string;
  lang: string;
  providers: string[];
  sort: CinemaSort | "";
  hideSeen: boolean;
  page: number;
};

export const DEFAULT_CINEMA: CinemaFilters = {
  type: "all",
  period: "1w",
  from: "",
  to: "",
  genre: "",
  person: "",
  lang: "",
  providers: [],
  sort: "",
  hideSeen: false,
  page: 1,
};

export const PERIOD_OPTIONS: { value: CinemaPeriod; label: string }[] = [
  { value: "1w", label: "Dernière semaine" },
  { value: "1m", label: "Dernier mois" },
  { value: "3m", label: "3 derniers mois" },
  { value: "1y", label: "12 derniers mois" },
  { value: "upcoming", label: "Prochainement" },
  { value: "custom", label: "Dates personnalisées" },
];

export const SORT_LABELS: Record<CinemaSort, string> = {
  recent: "Plus récent d'abord",
  popular: "Les plus populaires",
  rating: "Les mieux notés",
};

export const LANGUAGES: { value: string; label: string }[] = [
  { value: "fr", label: "Français" },
  { value: "en", label: "Anglais" },
  { value: "es", label: "Espagnol" },
  { value: "it", label: "Italien" },
  { value: "de", label: "Allemand" },
  { value: "ja", label: "Japonais" },
  { value: "ko", label: "Coréen" },
];

// TMDB watch-provider ids for France (flatrate subscriptions).
export const PROVIDERS: { id: string; label: string }[] = [
  { id: "8", label: "Netflix" },
  { id: "119", label: "Prime Video" },
  { id: "337", label: "Disney+" },
  { id: "381", label: "Canal+" },
  { id: "350", label: "Apple TV+" },
  { id: "1899", label: "Max" },
  { id: "531", label: "Paramount+" },
];

// Films default to the newest first; for series "recent" would sort on the
// first air date, which buries shows that just aired a new season.
export function effectiveSort(filters: CinemaFilters): CinemaSort {
  if (filters.sort) return filters.sort;
  return filters.type === "movie" ? "recent" : "popular";
}

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const isDate = (value: string | undefined): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);

export function parseCinemaFilters(params: RawParams): CinemaFilters {
  const typeRaw = first(params.type);
  const type: CinemaScope = typeRaw === "movie" || typeRaw === "tv" ? typeRaw : "all";
  const periodRaw = first(params.period);
  const period = PERIOD_OPTIONS.some((p) => p.value === periodRaw)
    ? (periodRaw as CinemaPeriod)
    : "1w";
  const from = first(params.from);
  const to = first(params.to);
  const sortRaw = first(params.sort);
  const page = Number(first(params.page));
  const providers = (first(params.providers) ?? "")
    .split(",")
    .filter((id) => PROVIDERS.some((p) => p.id === id));

  return {
    type,
    period,
    from: isDate(from) ? from : "",
    to: isDate(to) ? to : "",
    genre: /^\d+$/.test(first(params.genre) ?? "") ? first(params.genre)! : "",
    person: /^\d+$/.test(first(params.person) ?? "") ? first(params.person)! : "",
    lang: LANGUAGES.some((l) => l.value === first(params.lang)) ? first(params.lang)! : "",
    providers,
    sort: sortRaw && sortRaw in SORT_LABELS ? (sortRaw as CinemaSort) : "",
    hideSeen: first(params.hide) === "1",
    page: Number.isInteger(page) && page > 1 ? Math.min(page, 500) : 1,
  };
}

export function cinemaQuery(filters: CinemaFilters): string {
  const qs = new URLSearchParams();
  if (filters.type !== "all") qs.set("type", filters.type);
  if (filters.period !== "1w") qs.set("period", filters.period);
  if (filters.period === "custom") {
    if (filters.from) qs.set("from", filters.from);
    if (filters.to) qs.set("to", filters.to);
  }
  if (filters.genre) qs.set("genre", filters.genre);
  if (filters.person && filters.type !== "tv") qs.set("person", filters.person);
  if (filters.lang) qs.set("lang", filters.lang);
  if (filters.providers.length) qs.set("providers", filters.providers.join(","));
  if (filters.sort) qs.set("sort", filters.sort);
  if (filters.hideSeen) qs.set("hide", "1");
  if (filters.page > 1) qs.set("page", String(filters.page));
  const str = qs.toString();
  return str ? `/cinema?${str}` : "/cinema";
}

function shift(day: string, { days = 0, months = 0 }: { days?: number; months?: number }) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Date window for the period, `today` being the Paris calendar day. */
export function periodRange(filters: CinemaFilters, today: string) {
  switch (filters.period) {
    case "1w":
      return { from: shift(today, { days: -6 }), to: today };
    case "1m":
      return { from: shift(today, { months: -1 }), to: today };
    case "1y":
      return { from: shift(today, { months: -12 }), to: today };
    case "upcoming":
      return { from: shift(today, { days: 1 }), to: shift(today, { months: 6 }) };
    case "custom":
      return { from: filters.from || shift(today, { months: -3 }), to: filters.to || today };
    default:
      return { from: shift(today, { months: -3 }), to: today };
  }
}

/** Media types to query: a person filter only exists on TMDB for films. */
export function typesToFetch(filters: CinemaFilters): CinemaType[] {
  if (filters.type !== "all") return [filters.type];
  return filters.person ? ["movie"] : ["movie", "tv"];
}

/** Query parameters for TMDB discover/movie or discover/tv. */
export function discoverParams(
  filters: CinemaFilters,
  today: string,
  mediaType: CinemaType,
): Record<string, string> {
  const { from, to } = periodRange(filters, today);
  const sort = effectiveSort(filters);
  const upcoming = filters.period === "upcoming";
  const params: Record<string, string> = {
    include_adult: "false",
    page: String(filters.page),
  };

  const dateField = mediaType === "movie" ? "primary_release_date" : "air_date";
  params[`${dateField}.gte`] = from;
  params[`${dateField}.lte`] = to;

  if (sort === "recent") {
    const field = mediaType === "movie" ? "primary_release_date" : "first_air_date";
    // Coming soon reads best soonest-first.
    params.sort_by = `${field}.${upcoming ? "asc" : "desc"}`;
    // Without a floor, "newest" is a wall of titles nobody has heard of —
    // but a week-old release has barely been rated yet.
    if (!upcoming) params["vote_count.gte"] = filters.period === "1w" ? "1" : "5";
  } else if (sort === "rating") {
    params.sort_by = "vote_average.desc";
    params["vote_count.gte"] = upcoming ? "0" : filters.period === "1w" ? "5" : "30";
  } else {
    params.sort_by = "popularity.desc";
  }

  if (filters.genre) params.with_genres = filters.genre;
  if (filters.person && mediaType === "movie") params.with_people = filters.person;
  if (filters.lang) params.with_original_language = filters.lang;
  if (filters.providers.length) {
    params.with_watch_providers = filters.providers.join("|");
    params.watch_region = "FR";
    params.with_watch_monetization_types = "flatrate";
  }
  return params;
}

/** A discover result, normalised for the cards. */
export type CinemaItem = {
  mediaType: CinemaType;
  id: number;
  title: string;
  date: string | null;
  posterPath: string | null;
  overview: string;
  genres: string[];
  vote: number;
  voteCount: number;
  seen: boolean;
  seenBy: string[];
  wanted: boolean;
  /** Pour moi: why this title is suggested. */
  reason?: {
    /** Liked titles it was recommended from, with the viewer's rating. */
    liked: { title: string; rating: number }[];
    /** Its genres that the viewer watches most. */
    genres: string[];
  };
};

export function formatFrDate(day: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
}

/** 112 → "1 h 52", 45 → "45 min". */
export function formatRuntime(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const m = minutes % 60;
  return `${Math.floor(minutes / 60)} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
}
