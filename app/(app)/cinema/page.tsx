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
  formatFrDate,
  parseCinemaFilters,
  periodRange,
  type CinemaItem,
} from "@/lib/cinema";
import { CinemaFilters } from "@/components/CinemaFilters";
import { CinemaCard } from "@/components/CinemaCard";
import { EmptyState, PageHeader, ghostButton } from "@/components/ui";

type SeenRow = { tmdb_id: number; user_id: string; profiles: { display_name: string } | null };
type ListRow = { tmdb_id: number; watched: boolean; watchlist_wants: { profile_id: string }[] };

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

  const [page, genres, personName] = await Promise.all([
    discover(filters.type, discoverParams(filters, today)).catch(
      (): TmdbDiscoverPage | null => null,
    ),
    (filters.type === "movie" ? getMovieGenres() : getTvGenres()).catch(() => []),
    filters.person && filters.type === "movie"
      ? getPerson(Number(filters.person))
          .then((p) => p.name)
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const ids = (page?.results ?? []).map((r) => r.id);
  const supabase = await createClient();
  const [{ data: seenRows }, { data: listRows }, { data: locations }] = await Promise.all([
    ids.length
      ? supabase
          .from("watch_entries")
          .select("tmdb_id, user_id, profiles(display_name)")
          .eq("media_type", filters.type)
          .in("tmdb_id", ids)
          .returns<SeenRow[]>()
      : Promise.resolve({ data: [] as SeenRow[] }),
    ids.length
      ? supabase
          .from("watchlist_items")
          .select("tmdb_id, watched, watchlist_wants(profile_id)")
          .eq("media_type", filters.type)
          .in("tmdb_id", ids)
          .returns<ListRow[]>()
      : Promise.resolve({ data: [] as ListRow[] }),
    supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
  ]);

  const seenByMe = new Set<number>();
  const seenByOthers = new Map<number, Set<string>>();
  for (const row of seenRows ?? []) {
    if (row.user_id === viewer.id) seenByMe.add(row.tmdb_id);
    else if (row.profiles?.display_name) {
      const names = seenByOthers.get(row.tmdb_id) ?? new Set<string>();
      names.add(row.profiles.display_name);
      seenByOthers.set(row.tmdb_id, names);
    }
  }
  const wantedByMe = new Set(
    (listRows ?? [])
      .filter((r) => !r.watched && r.watchlist_wants.some((w) => w.profile_id === viewer.id))
      .map((r) => r.tmdb_id),
  );
  const genreName = new Map(genres.map((g) => [g.id, g.name]));

  const items: CinemaItem[] = (page?.results ?? []).map((r) => ({
    mediaType: filters.type,
    id: r.id,
    title: r.title ?? r.name ?? "Sans titre",
    date: (filters.type === "movie" ? r.release_date : r.first_air_date) || null,
    posterPath: r.poster_path,
    overview: r.overview,
    genres: r.genre_ids.map((id) => genreName.get(id)).filter((g): g is string => !!g),
    vote: r.vote_average,
    voteCount: r.vote_count,
    seen: seenByMe.has(r.id),
    seenBy: [...(seenByOthers.get(r.id) ?? [])].sort(),
    wanted: wantedByMe.has(r.id),
  }));
  const shown = filters.hideSeen ? items.filter((i) => !i.seen) : items;
  const hidden = items.length - shown.length;

  const { from, to } = periodRange(filters, today);
  const totalPages = Math.min(page?.total_pages ?? 1, 500);
  const what = filters.type === "movie" ? "Films sortis" : "Séries diffusées";
  const subtitle =
    filters.period === "upcoming"
      ? `${filters.type === "movie" ? "Films" : "Séries"} à venir d'ici le ${formatFrDate(to)}`
      : `${what} entre le ${formatFrDate(from)} et le ${formatFrDate(to)}`;

  return (
    <>
      <PageHeader title="Nouvelles sorties" subtitle={subtitle} />
      <CinemaFilters filters={filters} genres={genres} personName={personName} />

      {!page ? (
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
            {page.total_results.toLocaleString("fr-FR")} titre{page.total_results > 1 ? "s" : ""}
            {hidden > 0 && ` · ${hidden} déjà vu${hidden > 1 ? "s" : ""} masqué${hidden > 1 ? "s" : ""}`}
          </p>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            {shown.map((item) => (
              <CinemaCard
                key={item.id}
                item={item}
                locations={(locations ?? []).map((l) => l.name)}
              />
            ))}
          </div>
        </>
      )}

      {page && totalPages > 1 && (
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
