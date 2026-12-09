import "server-only";
import { getMovieDetails, getTvDetails } from "@/lib/tmdb";

export function parseGenreList(raw: FormDataEntryValue | null | unknown): string[] {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) return parsed.filter((g): g is string => typeof g === "string");
  } catch {
    // malformed input: fall through to empty
  }
  return [];
}

/** Genres sent by the browser when present, otherwise TMDB's own (fr-FR). */
export async function ensureGenres(
  mediaType: "movie" | "tv",
  tmdbId: number,
  provided: string[],
): Promise<string[]> {
  if (provided.length > 0) return provided;
  try {
    const details =
      mediaType === "movie" ? await getMovieDetails(tmdbId) : await getTvDetails(tmdbId);
    return details.genres.map((g) => g.name);
  } catch {
    return [];
  }
}
