// Server-only: reads TMDB_READ_ACCESS_TOKEN. Never import this from a
// Client Component — go through the /api/tmdb/* route handlers instead.
import "server-only";
export { posterUrl } from "@/lib/tmdb-image";

const TMDB_BASE = "https://api.themoviedb.org/3";

function tmdbHeaders() {
  return {
    Authorization: `Bearer ${process.env.TMDB_READ_ACCESS_TOKEN}`,
    accept: "application/json",
  };
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("language", "fr-FR");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const res = await fetch(url, { headers: tmdbHeaders(), next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`TMDB ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export type TmdbMovieResult = {
  id: number;
  title: string;
  release_date: string | null;
  poster_path: string | null;
  genre_ids: number[];
};

export type TmdbTvResult = {
  id: number;
  name: string;
  first_air_date: string | null;
  poster_path: string | null;
  genre_ids: number[];
};

export async function searchMovies(query: string) {
  const data = await tmdbFetch<{ results: TmdbMovieResult[] }>("/search/movie", { query });
  return data.results;
}

export async function searchTv(query: string) {
  const data = await tmdbFetch<{ results: TmdbTvResult[] }>("/search/tv", { query });
  return data.results;
}

export type TmdbCollectionResult = {
  id: number;
  name: string;
  poster_path: string | null;
};

export async function searchCollections(query: string) {
  const data = await tmdbFetch<{ results: TmdbCollectionResult[] }>("/search/collection", {
    query,
  });
  return data.results;
}

export type TmdbCollectionDetails = {
  id: number;
  name: string;
  poster_path: string | null;
  parts: TmdbMovieResult[];
};

export async function getCollectionDetails(collectionId: number) {
  return tmdbFetch<TmdbCollectionDetails>(`/collection/${collectionId}`);
}

export type TmdbGenre = { id: number; name: string };

export async function getMovieGenres() {
  const data = await tmdbFetch<{ genres: TmdbGenre[] }>("/genre/movie/list");
  return data.genres;
}

export async function getTvGenres() {
  const data = await tmdbFetch<{ genres: TmdbGenre[] }>("/genre/tv/list");
  return data.genres;
}

export type TmdbTvDetails = {
  id: number;
  name: string;
  poster_path: string | null;
  overview: string;
  genres: { id: number; name: string }[];
  networks: { id: number; name: string }[];
  in_production: boolean;
  seasons: { season_number: number; name: string; episode_count: number }[];
};

export async function getTvDetails(tvId: number) {
  return tmdbFetch<TmdbTvDetails>(`/tv/${tvId}`);
}

export type TmdbMovieDetails = {
  id: number;
  title: string;
  poster_path: string | null;
  overview: string;
  runtime: number | null;
  release_date: string | null;
  genres: { id: number; name: string }[];
};

export async function getMovieDetails(movieId: number) {
  return tmdbFetch<TmdbMovieDetails>(`/movie/${movieId}`);
}

export type TmdbEpisode = {
  episode_number: number;
  name: string;
  runtime?: number | null;
};

export async function getSeasonEpisodes(tvId: number, seasonNumber: number) {
  const data = await tmdbFetch<{ episodes: TmdbEpisode[] }>(
    `/tv/${tvId}/season/${seasonNumber}`,
  );
  return data.episodes;
}


export type TmdbDiscoverItem = {
  id: number;
  title?: string;
  name?: string;
  release_date?: string | null;
  first_air_date?: string | null;
  poster_path: string | null;
  overview: string;
  genre_ids: number[];
  vote_average: number;
  vote_count: number;
  popularity?: number;
  original_language: string;
};

export type TmdbDiscoverPage = {
  page: number;
  results: TmdbDiscoverItem[];
  total_pages: number;
  total_results: number;
};

export async function discover(mediaType: "movie" | "tv", params: Record<string, string>) {
  return tmdbFetch<TmdbDiscoverPage>(`/discover/${mediaType}`, params);
}

export type TmdbPersonResult = {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string | null;
};

export async function searchPeople(query: string) {
  const data = await tmdbFetch<{ results: TmdbPersonResult[] }>("/search/person", { query });
  return data.results;
}

export async function getPerson(personId: number) {
  return tmdbFetch<TmdbPersonResult>(`/person/${personId}`);
}

type CastMember = { id: number; name: string; character?: string; profile_path: string | null };

export type TitleDetails = {
  overview: string;
  runtime: number | null;
  seasons: number | null;
  makers: { label: string; names: string[] };
  cast: CastMember[];
};

/** Full synopsis, director/creators, runtime and top-billed cast. */
export async function getTitleDetails(mediaType: "movie" | "tv", id: number): Promise<TitleDetails> {
  if (mediaType === "movie") {
    const data = await tmdbFetch<{
      overview: string;
      runtime: number | null;
      credits: { cast: CastMember[]; crew: { name: string; job: string }[] };
    }>(`/movie/${id}`, { append_to_response: "credits" });
    const directors = data.credits.crew.filter((c) => c.job === "Director").map((c) => c.name);
    return {
      overview: data.overview,
      runtime: data.runtime,
      seasons: null,
      makers: { label: directors.length > 1 ? "Réalisation" : "Réalisateur", names: directors },
      cast: data.credits.cast.slice(0, 12),
    };
  }

  const data = await tmdbFetch<{
    overview: string;
    episode_run_time: number[];
    number_of_seasons: number | null;
    created_by: { name: string }[];
    aggregate_credits: {
      cast: { id: number; name: string; profile_path: string | null; roles: { character: string }[] }[];
    };
  }>(`/tv/${id}`, { append_to_response: "aggregate_credits" });
  return {
    overview: data.overview,
    runtime: data.episode_run_time[0] ?? null,
    seasons: data.number_of_seasons,
    makers: { label: "Création", names: data.created_by.map((c) => c.name) },
    cast: data.aggregate_credits.cast.slice(0, 12).map((c) => ({
      id: c.id,
      name: c.name,
      profile_path: c.profile_path,
      character: c.roles[0]?.character,
    })),
  };
}

/** TMDB "recommendations" for a title; results carry the same fields as discover. */
export async function getRecommendations(mediaType: "movie" | "tv", id: number) {
  const data = await tmdbFetch<{ results: TmdbDiscoverItem[] }>(
    `/${mediaType}/${id}/recommendations`,
  );
  return data.results;
}
