import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { getMovieGenres, getTvGenres } from "@/lib/tmdb";
import { MIN_SEED_RATING, recommend, type RatedEntry } from "@/lib/recommendations";
import { WATCHLIST_SELECT, type WatchlistItem } from "@/lib/watchlist";
import type { CinemaItem } from "@/lib/cinema";
import { CinemaCard } from "@/components/CinemaCard";
import { WatchlistBrowser } from "@/components/WatchlistBrowser";
import { EmptyState, PageHeader, Segmented, chipClass, ghostButton } from "@/components/ui";

type Params = Record<string, string | string[] | undefined>;
type TypeFilter = "all" | "movie" | "tv";

const PAGE_SIZE = 24;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function recoHref(type: TypeFilter, genre: string, limit = PAGE_SIZE) {
  const qs = new URLSearchParams();
  if (type !== "all") qs.set("type", type);
  if (genre) qs.set("genre", genre);
  if (limit > PAGE_SIZE) qs.set("n", String(limit));
  const str = qs.toString();
  return str ? `/pour-moi?${str}` : "/pour-moi";
}

export default async function PourMoiPage({ searchParams }: { searchParams: Promise<Params> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const params = await searchParams;
  const view = first(params.vue) === "liste" ? "liste" : "reco";
  const supabase = await createClient();

  const [{ data: listItems }, { data: profiles }, { data: locations }] = await Promise.all([
    supabase
      .from("watchlist_items")
      .select(WATCHLIST_SELECT)
      .eq("watched", false)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, display_name, avatar_color").order("display_name"),
    supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
  ]);
  const items = (listItems ?? []) as unknown as WatchlistItem[];
  const mineCount = items.filter((i) => i.wants.some((w) => w.profile_id === viewer.id)).length;
  const locationNames = (locations ?? []).map((l) => l.name);

  const header = (
    <>
      <PageHeader
        title="Pour moi"
        subtitle="Des idées choisies d'après tes notes, et ta liste à voir."
      />
      <div className="mb-6">
        <Segmented
          items={[
            { value: "reco", label: "Recommandations", href: "/pour-moi" },
            { value: "liste", label: "Ma liste à voir", count: mineCount, href: "/pour-moi?vue=liste" },
          ]}
          value={view}
        />
      </div>
    </>
  );

  if (view === "liste") {
    return (
      <>
        {header}
        <WatchlistBrowser
          items={items}
          profiles={profiles ?? []}
          locations={locationNames}
          currentUserId={viewer.id}
        />
      </>
    );
  }

  const typeRaw = first(params.type);
  const type: TypeFilter = typeRaw === "movie" || typeRaw === "tv" ? typeRaw : "all";
  const genre = first(params.genre) ?? "";
  const limitRaw = Number(first(params.n));
  const limit = Number.isInteger(limitRaw) && limitRaw > PAGE_SIZE ? Math.min(limitRaw, 120) : PAGE_SIZE;

  const [{ data: myEntries }, movieGenres, tvGenres] = await Promise.all([
    supabase
      .from("watch_entries")
      .select("media_type, tmdb_id, title, rating, genres, watched_on")
      .eq("user_id", viewer.id)
      .returns<RatedEntry[]>(),
    getMovieGenres().catch(() => []),
    getTvGenres().catch(() => []),
  ]);
  const entries = myEntries ?? [];
  const genreMaps = {
    movie: new Map(movieGenres.map((g) => [g.id, g.name])),
    tv: new Map(tvGenres.map((g) => [g.id, g.name])),
  };
  const genreName = (mediaType: "movie" | "tv", id: number) => genreMaps[mediaType].get(id);

  const recs = await recommend({
    entries,
    libraryKeys: new Set(entries.map((e) => `${e.media_type}-${e.tmdb_id}`)),
    genreName,
  });

  const ofType = type === "all" ? recs : recs.filter((r) => r.mediaType === type);
  const genreCounts = new Map<string, number>();
  for (const r of ofType) {
    for (const id of r.item.genre_ids) {
      const name = genreName(r.mediaType, id);
      if (name) genreCounts.set(name, (genreCounts.get(name) ?? 0) + 1);
    }
  }
  const topGenres = [...genreCounts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name]) => name);
  if (genre && !topGenres.includes(genre)) topGenres.push(genre);

  const matching = genre
    ? ofType.filter((r) => r.item.genre_ids.some((id) => genreName(r.mediaType, id) === genre))
    : ofType;
  const visible = matching.slice(0, limit);

  const wanted = new Set(
    items
      .filter((i) => i.wants.some((w) => w.profile_id === viewer.id))
      .map((i) => `${i.media_type}-${i.tmdb_id}`),
  );
  const ids = visible.map((r) => r.item.id);
  const { data: bandRows } = ids.length
    ? await supabase
        .from("watch_entries")
        .select("media_type, tmdb_id, profiles(display_name)")
        .in("tmdb_id", ids)
        .returns<{ media_type: string; tmdb_id: number; profiles: { display_name: string } | null }[]>()
    : { data: [] };
  const seenBy = new Map<string, Set<string>>();
  for (const row of bandRows ?? []) {
    if (!row.profiles?.display_name) continue;
    const key = `${row.media_type}-${row.tmdb_id}`;
    seenBy.set(key, (seenBy.get(key) ?? new Set()).add(row.profiles.display_name));
  }

  const cards: CinemaItem[] = visible.map((r) => {
    const key = `${r.mediaType}-${r.item.id}`;
    return {
      mediaType: r.mediaType,
      id: r.item.id,
      title: r.item.title ?? r.item.name ?? "Sans titre",
      date: (r.mediaType === "movie" ? r.item.release_date : r.item.first_air_date) || null,
      posterPath: r.item.poster_path,
      overview: r.item.overview,
      genres: r.item.genre_ids
        .map((id) => genreName(r.mediaType, id))
        .filter((g): g is string => !!g),
      vote: r.item.vote_average,
      voteCount: r.item.vote_count,
      seen: false,
      seenBy: [...(seenBy.get(key) ?? [])].sort(),
      wanted: wanted.has(key),
      reason: { liked: r.because, genres: r.genres },
    };
  });

  const hasSeeds = entries.some((e) => (e.rating ?? 0) >= MIN_SEED_RATING);

  return (
    <>
      {header}

      {!hasSeeds ? (
        <EmptyState
          action={
            <Link href="/ma-tv" className={ghostButton}>
              Aller dans Ma TV
            </Link>
          }
        >
          Note quelques films ou séries {MIN_SEED_RATING}/10 ou plus : on s&apos;en sert pour te
          proposer des titres qui devraient te plaire.
        </EmptyState>
      ) : (
        <>
          <p className="mb-4 max-w-[760px] text-[13.5px] leading-relaxed text-text-muted">
            Comment c&apos;est choisi : on part de tes titres notés {MIN_SEED_RATING}/10 ou plus,
            on récupère pour chacun les recommandations de TMDB, et on retire ce que tu as déjà vu.
            Un titre recommandé par plusieurs de tes coups de cœur, ou dans les genres que tu
            regardes le plus, remonte en tête.
          </p>
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <Segmented
              items={[
                { value: "all" as const, label: "Tout", href: recoHref("all", "") },
                { value: "movie" as const, label: "Films", href: recoHref("movie", "") },
                { value: "tv" as const, label: "Séries", href: recoHref("tv", "") },
              ]}
              value={type}
            />
          </div>
          {topGenres.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              <Link href={recoHref(type, "")} className={chipClass(!genre)}>
                Tous les genres
              </Link>
              {topGenres.map((g) => (
                <Link key={g} href={recoHref(type, g)} className={chipClass(genre === g)}>
                  {g}
                </Link>
              ))}
            </div>
          )}

          {cards.length === 0 ? (
            <EmptyState>
              {recs.length === 0
                ? "TMDB n'a rien renvoyé pour le moment. Réessaie dans un instant."
                : "Aucune recommandation avec ces filtres."}
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
              {cards.map((item) => (
                <CinemaCard key={`${item.mediaType}-${item.id}`} item={item} locations={locationNames} />
              ))}
            </div>
          )}

          {matching.length > visible.length && (
            <div className="mt-8 flex justify-center">
              <Link href={recoHref(type, genre, limit + PAGE_SIZE)} scroll={false} className={ghostButton}>
                Afficher plus
              </Link>
            </div>
          )}
        </>
      )}
    </>
  );
}
