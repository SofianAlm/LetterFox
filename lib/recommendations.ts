// Server-only: "Pour moi" recommendations (A3), built from the titles the
// viewer rated 7 or more, weighted by their favourite genres.
import "server-only";
import { getRecommendations, type TmdbDiscoverItem } from "@/lib/tmdb";

export type RatedEntry = {
  media_type: string;
  tmdb_id: number;
  title: string;
  rating: number | null;
  genres: string[];
  watched_on: string;
};

export type Recommendation = {
  mediaType: "movie" | "tv";
  item: TmdbDiscoverItem;
  score: number;
  /** Liked titles whose TMDB recommendations include this one, best first. */
  because: { title: string; rating: number }[];
  /** This title's genres that the viewer watches most, best first. */
  genres: string[];
};

const MAX_SEEDS = 12;
export const MIN_SEED_RATING = 7;

/** One seed per title: its best rating, most recent first on ties. */
export function pickSeeds(entries: RatedEntry[]) {
  const best = new Map<string, RatedEntry>();
  for (const e of entries) {
    if (e.rating === null || e.rating < MIN_SEED_RATING) continue;
    if (e.media_type !== "movie" && e.media_type !== "tv") continue;
    const key = `${e.media_type}-${e.tmdb_id}`;
    const prev = best.get(key);
    if (
      !prev ||
      (e.rating ?? 0) > (prev.rating ?? 0) ||
      (e.rating === prev.rating && e.watched_on > prev.watched_on)
    ) {
      best.set(key, e);
    }
  }
  return [...best.values()]
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.watched_on.localeCompare(a.watched_on))
    .slice(0, MAX_SEEDS);
}

/** Share of the viewer's titles in each genre, 0–1. */
export function genreAffinity(entries: RatedEntry[]) {
  const titles = new Map<string, string[]>();
  for (const e of entries) titles.set(`${e.media_type}-${e.tmdb_id}`, e.genres);
  const counts = new Map<string, number>();
  for (const genres of titles.values()) {
    for (const g of genres) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  const max = Math.max(1, ...counts.values());
  return new Map([...counts].map(([g, n]) => [g, n / max]));
}

export async function recommend({
  entries,
  libraryKeys,
  genreName,
}: {
  /** All of the viewer's watch entries. */
  entries: RatedEntry[];
  /** `${media_type}-${tmdb_id}` of everything already in the viewer's library. */
  libraryKeys: Set<string>;
  /** TMDB genre id → French name, for both media types. */
  genreName: (mediaType: "movie" | "tv", id: number) => string | undefined;
}): Promise<Recommendation[]> {
  const seeds = pickSeeds(entries);
  const affinity = genreAffinity(entries);

  const lists = await Promise.all(
    seeds.map((seed) =>
      getRecommendations(seed.media_type as "movie" | "tv", seed.tmdb_id)
        .then((results) => ({ seed, results }))
        .catch(() => ({ seed, results: [] as TmdbDiscoverItem[] })),
    ),
  );

  const byKey = new Map<string, Recommendation>();
  for (const { seed, results } of lists) {
    const mediaType = seed.media_type as "movie" | "tv";
    // A 10/10 counts for more than a 7/10.
    const weight = (seed.rating ?? MIN_SEED_RATING) - (MIN_SEED_RATING - 1);
    results.slice(0, 20).forEach((item, rank) => {
      const key = `${mediaType}-${item.id}`;
      if (libraryKeys.has(key)) return;
      const rec = byKey.get(key) ?? { mediaType, item, score: 0, because: [], genres: [] };
      rec.score += weight * (1 - rank / 25);
      if (!rec.because.some((b) => b.title === seed.title)) {
        rec.because.push({ title: seed.title, rating: seed.rating ?? MIN_SEED_RATING });
      }
      byKey.set(key, rec);
    });
  }

  for (const rec of byKey.values()) {
    const names = rec.item.genre_ids
      .map((id) => genreName(rec.mediaType, id))
      .filter((n): n is string => !!n);
    const fit = names.length
      ? names.reduce((sum, n) => sum + (affinity.get(n) ?? 0), 0) / names.length
      : 0;
    // Favourite genres and well-rated titles float up; obscure ones sink.
    rec.score *= 1 + fit;
    rec.because.sort((a, b) => b.rating - a.rating);
    rec.genres = names
      .filter((n) => (affinity.get(n) ?? 0) >= 0.25)
      .sort((a, b) => (affinity.get(b) ?? 0) - (affinity.get(a) ?? 0))
      .slice(0, 3);
    if (rec.item.vote_count < 50) rec.score *= 0.6;
  }

  return [...byKey.values()].sort((a, b) => b.score - a.score);
}
