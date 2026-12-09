import "server-only";
import { getMovieDetails, getSeasonEpisodes } from "@/lib/tmdb";

type RuntimeTarget = {
  media_type: string;
  tmdb_id: number;
  granularity: string;
  season_number: number | null;
  episode_number: number | null;
};

/** Minutes watched for one entry, from TMDB; null when TMDB has no figure. */
export async function fetchRuntime(e: RuntimeTarget): Promise<number | null> {
  try {
    if (e.media_type === "movie") {
      return (await getMovieDetails(e.tmdb_id)).runtime || null;
    }
    if (e.season_number === null) return null;
    const episodes = await getSeasonEpisodes(e.tmdb_id, e.season_number);
    if (e.granularity === "episode") {
      return episodes.find((ep) => ep.episode_number === e.episode_number)?.runtime || null;
    }
    const total = episodes.reduce((sum, ep) => sum + (ep.runtime ?? 0), 0);
    return total || null;
  } catch {
    return null;
  }
}
