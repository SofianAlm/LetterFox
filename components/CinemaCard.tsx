"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { wantTitle } from "@/app/actions/watchlist";
import { formatFrDate, formatRuntime, type CinemaItem } from "@/lib/cinema";
import { formatRating } from "@/lib/ratings";
import { posterUrl, profileUrl } from "@/lib/tmdb-image";
import { AddFilmModal } from "./AddFilmModal";
import { AddSeriesModal } from "./AddSeriesModal";
import { BookmarkIcon, CheckIcon, ChevronDownIcon, PlusIcon } from "./icons";

type Details = {
  overview: string;
  runtime: number | null;
  seasons: number | null;
  makers: { label: string; names: string[] };
  cast: { id: number; name: string; character?: string; profile_path: string | null }[];
};

const actionButton =
  "inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface-2 px-3 py-1.5 text-[13px] font-semibold text-text transition-colors hover:bg-surface-3 disabled:opacity-60";

export function CinemaCard({ item, locations }: { item: CinemaItem; locations: string[] }) {
  const [wanted, setWanted] = useState(item.wanted);
  const [error, setError] = useState<string | null>(null);
  const [wanting, startWant] = useTransition();
  const [logging, setLogging] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [details, setDetails] = useState<Details | null>(null);
  const [detailsError, setDetailsError] = useState(false);

  const poster = posterUrl(item.posterPath, "w342");
  const year = item.date ? Number(item.date.slice(0, 4)) : null;
  const kind = item.mediaType === "movie" ? "Film" : "Série";
  const when = item.date
    ? item.mediaType === "movie"
      ? formatFrDate(item.date)
      : `depuis ${item.date.slice(0, 4)}`
    : "date inconnue";

  const toggleDetails = () => {
    setExpanded((e) => !e);
    if (details || detailsError) return;
    fetch(`/api/tmdb/details?type=${item.mediaType}&id=${item.id}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: Details) => setDetails(data))
      .catch(() => setDetailsError(true));
  };

  const want = () => {
    setError(null);
    startWant(async () => {
      const result = await wantTitle({
        media_type: item.mediaType,
        tmdb_id: item.id,
        title: item.title,
        poster_path: item.posterPath,
        release_year: year,
        genres: item.genres,
      });
      if (result.error) setError(result.error);
      else setWanted(true);
    });
  };

  return (
    <article className="flex min-w-0 flex-col rounded-[18px] border border-border bg-surface-1 p-4">
      <div className="flex gap-4">
        <div className="relative aspect-[2/3] w-[92px] flex-shrink-0 overflow-hidden rounded-[10px] bg-surface-3 sm:w-[108px]">
          {poster ? (
            <Image src={poster} alt="" fill sizes="108px" className="object-cover" />
          ) : (
            <div className="grid h-full place-items-center p-2 text-center text-[11px] text-text-faint">
              Pas d&apos;affiche
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-[16px] font-semibold leading-snug text-text">{item.title}</h2>
          <p className="mt-0.5 text-[13px] text-text-muted">
            {kind} · {when}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {item.voteCount > 0 && (
              <span
                className="inline-flex items-baseline gap-1 rounded-lg border border-border bg-surface-2 px-2 py-[2px] text-[12.5px] font-bold text-primary tabular-nums"
                title={`${item.voteCount} votes sur TMDB`}
              >
                {item.vote.toFixed(1).replace(".", ",")}
                <span className="font-medium text-text-faint">TMDB</span>
              </span>
            )}
            {item.genres.slice(0, 3).map((g) => (
              <span
                key={g}
                className="rounded-full bg-surface-2 px-2 py-[2px] text-[12px] text-text-muted"
              >
                {g}
              </span>
            ))}
          </div>

          {item.overview && !expanded && (
            <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-text-muted">
              {item.overview}
            </p>
          )}

          {item.reason && item.reason.liked.length > 0 && (
            <div className="mt-2.5 rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[12.5px] leading-relaxed text-text-muted">
              <p>
                <span className="font-semibold text-text">Pourquoi ? </span>
                Tu as aimé{" "}
                {item.reason.liked.slice(0, 3).map((l, i, shown) => (
                  <span key={l.title}>
                    <span className="font-semibold text-text">{l.title}</span>{" "}
                    <span className="text-text-faint">({formatRating(l.rating)}/10)</span>
                    {i < shown.length - 2 ? ", " : i === shown.length - 2 ? " et " : ""}
                  </span>
                ))}
                {item.reason.liked.length > 3 &&
                  ` et ${item.reason.liked.length - 3} autre${item.reason.liked.length > 4 ? "s" : ""}`}
                {item.reason.liked.length > 1
                  ? " : ce titre revient dans leurs recommandations TMDB."
                  : " : ce titre fait partie de ses recommandations TMDB."}
              </p>
              {item.reason.genres.length > 0 && (
                <p className="mt-0.5">
                  {item.reason.genres.length > 1 ? "Genres" : "Genre"} que tu regardes souvent :{" "}
                  <span className="text-text">{item.reason.genres.join(", ")}</span>.
                </p>
              )}
            </div>
          )}

          {(item.seen || item.seenBy.length > 0) && (
            <p className="mt-2 text-[12.5px] text-text-faint">
              {item.seen ? "Tu l'as déjà vu" : "Vu par"}
              {item.seenBy.length > 0 &&
                `${item.seen ? " · aussi vu par " : " "}${item.seenBy.join(", ")}`}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={want}
          disabled={wanted || wanting}
          className={actionButton}
        >
          {wanted ? (
            <>
              <CheckIcon className="h-3.5 w-3.5 text-primary" /> Dans ma liste
            </>
          ) : (
            <>
              <BookmarkIcon className="h-3.5 w-3.5" /> À voir
            </>
          )}
        </button>
        <button type="button" onClick={() => setLogging(true)} className={actionButton}>
          <PlusIcon className="h-3.5 w-3.5" /> Vu
        </button>
        <button
          type="button"
          onClick={toggleDetails}
          aria-expanded={expanded}
          className="ml-auto inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
        >
          {expanded ? "Masquer le détail" : "Voir le détail"}
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>
      {error && <p className="mt-2 text-[13px] text-red-400">{error}</p>}

      {expanded && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          {(details?.overview || item.overview) && (
            <p className="text-[14px] leading-relaxed text-text">
              {details?.overview || item.overview}
            </p>
          )}
          {!details && !detailsError && (
            <p className="text-[13px] text-text-faint">Chargement du casting…</p>
          )}
          {detailsError && (
            <p className="text-[13px] text-text-faint">Détails indisponibles pour le moment.</p>
          )}
          {details && (
            <>
              <dl className="flex flex-wrap gap-x-6 gap-y-1 text-[13.5px]">
                {details.makers.names.length > 0 && (
                  <div className="flex gap-1.5">
                    <dt className="text-text-faint">{details.makers.label}</dt>
                    <dd className="text-text">{details.makers.names.join(", ")}</dd>
                  </div>
                )}
                {details.runtime ? (
                  <div className="flex gap-1.5">
                    <dt className="text-text-faint">
                      {item.mediaType === "movie" ? "Durée" : "Épisode"}
                    </dt>
                    <dd className="text-text">{formatRuntime(details.runtime)}</dd>
                  </div>
                ) : null}
                {details.seasons ? (
                  <div className="flex gap-1.5">
                    <dt className="text-text-faint">Saisons</dt>
                    <dd className="text-text">{details.seasons}</dd>
                  </div>
                ) : null}
              </dl>

              {details.cast.length > 0 && (
                <div>
                  <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-text-faint">
                    Casting
                  </h3>
                  <ul className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                    {details.cast.map((person) => {
                      const photo = profileUrl(person.profile_path);
                      return (
                        <li key={person.id} className="w-[76px] flex-shrink-0 text-center">
                          <div className="relative mx-auto h-[76px] w-[76px] overflow-hidden rounded-full bg-surface-3">
                            {photo ? (
                              <Image src={photo} alt="" fill sizes="76px" className="object-cover" />
                            ) : (
                              <span className="grid h-full place-items-center text-[20px] font-semibold text-text-faint">
                                {person.name.charAt(0)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-tight text-text">
                            {person.name}
                          </p>
                          {person.character && (
                            <p className="line-clamp-2 text-[11.5px] leading-tight text-text-faint">
                              {person.character}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {logging && item.mediaType === "movie" && (
        <AddFilmModal
          onClose={() => setLogging(false)}
          locations={locations}
          initialSelected={{
            id: item.id,
            title: item.title,
            release_date: item.date,
            poster_path: item.posterPath,
            genres: item.genres,
          }}
        />
      )}
      {logging && item.mediaType === "tv" && (
        <AddSeriesModal
          onClose={() => setLogging(false)}
          locations={locations}
          initialSelected={{
            id: item.id,
            name: item.title,
            first_air_date: item.date,
            poster_path: item.posterPath,
            genres: item.genres,
          }}
        />
      )}
    </article>
  );
}
