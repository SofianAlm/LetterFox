import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import {
  discover,
  getMovieGenres,
  getPerson,
  getTvGenres,
  type TmdbDiscoverPage,
} from "@/lib/tmdb";
import {
  cinemaQuery,
  discoverParams,
  effectiveSort,
  typesToFetch,
  type CinemaType,
  formatFrDate,
  parseCinemaFilters,
  periodRange,
  type CinemaItem,
} from "@/lib/cinema";
import { CinemaFilters } from "@/components/CinemaFilters";
import { CinemaCard } from "@/components/CinemaCard";
import { EmptyState, PageHeader, ghostButton } from "@/components/ui";

type SeenRow = {
  media_type: string;
  tmdb_id: number;
  user_id: string;
  profiles: { display_name: string } | null;
};
type ListRow = {
  media_type: string;
  tmdb_id: number;
  watched: boolean;
  watchlist_wants: { profile_id: string }[];
};

export default async function CinemaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const filters = parseCinemaFilters(await searchParams);
  // The band lives in France: "today" is the Paris calendar day.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

  const types = typesToFetch(filters);
  const [movieGenres, tvGenres] = await Promise.all([
    filters.type !== "tv" ? getMovieGenres().catch(() => []) : Promise.resolve([]),
    filters.type !== "movie" ? getTvGenres().catch(() => []) : Promise.resolve([]),
  ]);
  const genreLists = { movie: movieGenres, tv: tvGenres };
  // Films and series share some genre ids (Drame, Comédie…) but not all: a
  // film-only genre simply leaves the series out, and vice versa.
  const active = types.filter(
    (t) => !filters.genre || genreLists[t].some((g) => String(g.id) === filters.genre),
  );

  const [pages, personName] = await Promise.all([
    Promise.all(
      active.map((t) =>
        discover(t, discoverParams(filters, today, t))
          .then((page) => ({ type: t, page }))
          .catch(() => null),
      ),
    ),
    filters.person && filters.type !== "tv"
      ? getPerson(Number(filters.person))
          .then((p) => p.name)
          .catch(() => null)
      : Promise.resolve(null),
  ]);
  const fetched = pages.filter((p): p is { type: CinemaType; page: TmdbDiscoverPage } => !!p);
  const failed = active.length > 0 && fetched.length === 0;

  const genreOptions = [...new Map([...movieGenres, ...tvGenres].map((g) => [g.id, g])).values()].sort(
    (a, b) => a.name.localeCompare(b.name, "fr"),
  );
  const genreName = (t: CinemaType, id: number) => genreLists[t].find((g) => g.id === id)?.name;

  const raw = fetched.flatMap(({ type, page }) => page.results.map((r) => ({ type, r })));
  const ids = [...new Set(raw.map(({ r }) => r.id))];
  const supabase = await createClient();
  const [{ data: seenRows }, { data: listRows }, { data: locations }] = await Promise.all([
    ids.length
      ? supabase
          .from("watch_entries")
          .select("media_type, tmdb_id, user_id, profiles(display_name)")
          .in("tmdb_id", ids)
          .returns<SeenRow[]>()
      : Promise.resolve({ data: [] as SeenRow[] }),
    ids.length
      ? supabase
          .from("watchlist_items")
          .select("media_type, tmdb_id, watched, watchlist_wants(profile_id)")
          .in("tmdb_id", ids)
          .returns<ListRow[]>()
      : Promise.resolve({ data: [] as ListRow[] }),
    supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
  ]);

  const key = (t: string, id: number) => `${t}-${id}`;
  const seenByMe = new Set<string>();
  const seenByOthers = new Map<string, Set<string>>();
  for (const row of seenRows ?? []) {
    const k = key(row.media_type, row.tmdb_id);
    if (row.user_id === viewer.id) seenByMe.add(k);
    else if (row.profiles?.display_name) {
      seenByOthers.set(k, (seenByOthers.get(k) ?? new Set<string>()).add(row.profiles.display_name));
    }
  }
  const wantedByMe = new Set(
    (listRows ?? [])
      .filter((r) => !r.watched && r.watchlist_wants.some((w) => w.profile_id === viewer.id))
      .map((r) => key(r.media_type, r.tmdb_id)),
  );

  const sort = effectiveSort(filters);
  const upcoming = filters.period === "upcoming";
  const ranked = raw.map(({ type, r }) => ({
    item: {
      mediaType: type,
      id: r.id,
      title: r.title ?? r.name ?? "Sans titre",
      date: (type === "movie" ? r.release_date : r.first_air_date) || null,
      posterPath: r.poster_path,
      overview: r.overview,
      genres: r.genre_ids.map((id) => genreName(type, id)).filter((g): g is string => !!g),
      vote: r.vote_average,
      voteCount: r.vote_count,
      seen: seenByMe.has(key(type, r.id)),
      seenBy: [...(seenByOthers.get(key(type, r.id)) ?? [])].sort(),
      wanted: wantedByMe.has(key(type, r.id)),
    } satisfies CinemaItem,
    popularity: r.popularity ?? 0,
  }));
  // With both types on screen, interleave them by the chosen sort.
  if (fetched.length > 1) {
    ranked.sort((a, b) => {
      if (sort === "recent") {
        const cmp = (a.item.date ?? "").localeCompare(b.item.date ?? "");
        return upcoming ? cmp : -cmp;
      }
      if (sort === "rating") return b.item.vote - a.item.vote;
      return b.popularity - a.popularity;
    });
  }
  const items = ranked.map((r) => r.item);
  const shown = filters.hideSeen ? items.filter((i) => !i.seen) : items;
  const hidden = items.length - shown.length;

  const { from, to } = periodRange(filters, today);
  const totalResults = fetched.reduce((sum, p) => sum + p.page.total_results, 0);
  const totalPages = Math.min(Math.max(1, ...fetched.map((p) => p.page.total_pages)), 500);
  const kind =
    filters.type === "movie" ? "Films" : filters.type === "tv" ? "Séries" : "Films et séries";
  const subtitle =
    filters.period === "upcoming"
      ? `${kind} à venir d'ici le ${formatFrDate(to)}`
      : `${filters.type === "tv" ? "Séries diffusées" : `${kind} sortis`} entre le ${formatFrDate(from)} et le ${formatFrDate(to)}`;

  return (
    <>
      <PageHeader title="Nouvelles sorties" subtitle={subtitle} />
      <CinemaFilters filters={filters} genres={genreOptions} personName={personName} />

      {failed ? (
        <EmptyState>Impossible de joindre TMDB pour le moment. Réessaie dans un instant.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>
          {hidden > 0
            ? "Tu as déjà vu tout ce qui est sur cette page."
            : "Aucun titre ne correspond à ces filtres."}
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-[13px] text-text-faint">
            {totalResults.toLocaleString("fr-FR")} titre{totalResults > 1 ? "s" : ""}
            {hidden > 0 && ` · ${hidden} déjà vu${hidden > 1 ? "s" : ""} masqué${hidden > 1 ? "s" : ""}`}
          </p>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            {shown.map((item) => (
              <CinemaCard
                key={`${item.mediaType}-${item.id}`}
                item={item}
                locations={(locations ?? []).map((l) => l.name)}
              />
            ))}
          </div>
        </>
      )}

      {!failed && totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
          {filters.page > 1 ? (
            <Link href={cinemaQuery({ ...filters, page: filters.page - 1 })} className={ghostButton}>
              Précédent
            </Link>
          ) : (
            <span className={`${ghostButton} pointer-events-none opacity-40`}>Précédent</span>
          )}
          <span className="text-[13px] text-text-muted tabular-nums">
            Page {filters.page} / {totalPages}
          </span>
          {filters.page < totalPages ? (
            <Link href={cinemaQuery({ ...filters, page: filters.page + 1 })} className={ghostButton}>
              Suivant
            </Link>
          ) : (
            <span className={`${ghostButton} pointer-events-none opacity-40`}>Suivant</span>
          )}
        </nav>
      )}
    </>
  );
}
