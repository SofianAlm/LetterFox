"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { FeedEntry } from "@/lib/feed";
import type { Tables } from "@/lib/database.types";
import type { AutoWatchingItem } from "@/lib/series-watching";
import { latestSeason, titleAverage, titleKey, type TitleSummary } from "@/lib/aggregate";
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  activeFilterCount,
  distinctGenres,
  distinctLocations,
  filterLibrary,
  latestComment,
  latestEntry,
  type LibraryFilters,
  type LibraryType,
} from "@/lib/library";
import { formatRating } from "@/lib/ratings";
import { formatShortDate } from "@/lib/date";
import { posterUrl } from "@/lib/tmdb-image";
import { initials, avatarColor } from "@/lib/avatar-color";
import { AddChoiceModal, type AddChoice } from "./AddChoiceModal";
import { AddFilmModal } from "./AddFilmModal";
import { AddFilmChainModal } from "./AddFilmChainModal";
import { AddSeriesModal } from "./AddSeriesModal";
import { SeriesWatchingGrid } from "./SeriesWatchingGrid";
import { ChevronDownIcon, PencilIcon, PlusIcon, SearchIcon } from "./icons";
import { EditEntryModal } from "./EditEntryModal";
import { EntryActions } from "./EntryActions";
import { Modal } from "./Modal";
import {
  EmptyState,
  PageHeader,
  RatingPill,
  Segmented,
  card,
  chipClass,
  ghostButton,
  Select,
  control,
  toolbarButton,
  toolbarIconButton,
  squareButton,
  primaryButton,
} from "./ui";

type Profile = { id: string; display_name: string; avatar_color: string | null };
type View = LibraryType | "watching";

const RATING_STEPS = Array.from({ length: 11 }, (_, i) => i);

function detailHref(s: TitleSummary) {
  return `${s.mediaType === "movie" ? "/films" : "/series"}/${s.tmdbId}`;
}

function viewingLabel(s: TitleSummary) {
  const n = s.entries.length;
  if (s.mediaType === "tv") return n > 1 ? `${n} visionnages` : "1 visionnage";
  return n > 1 ? `vu ${n} fois` : "vu 1 fois";
}

export function Library({
  variant,
  title,
  subtitle,
  entries,
  profiles,
  locations,
  currentUserId,
  initialType,
  autoWatching,
  manualWatching,
}: {
  variant: "band" | "mine";
  title: string;
  subtitle: string;
  entries: FeedEntry[];
  profiles: Profile[];
  locations: string[];
  currentUserId: string;
  initialType: LibraryType;
  autoWatching: AutoWatchingItem[];
  manualWatching: Tables<"series_progress">[];
}) {
  const [filters, setFilters] = useState<LibraryFilters>({ ...DEFAULT_FILTERS, type: initialType });
  const [view, setView] = useState<View>(initialType);
  const [showFilters, setShowFilters] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [adding, setAdding] = useState<AddChoice | null>(null);
  const [quickAdd, setQuickAdd] = useState<TitleSummary | null>(null);

  const set = (patch: Partial<LibraryFilters>) => setFilters((f) => ({ ...f, ...patch }));

  const results = useMemo(() => filterLibrary(entries, filters), [entries, filters]);
  const counts = useMemo(() => {
    const count = (type: LibraryType) => filterLibrary(entries, { ...filters, type }).length;
    return { all: count("all"), movie: count("movie"), tv: count("tv") };
  }, [entries, filters]);
  const genres = useMemo(() => distinctGenres(entries), [entries]);
  const places = useMemo(() => distinctLocations(entries), [entries]);
  const people = profiles.filter((p) => entries.some((e) => e.user_id === p.id));

  const watchingKeys = new Set(autoWatching.map((a) => `${a.userId}:${a.tmdbId}`));
  const watchingCount =
    autoWatching.filter((a) => a.userId === currentUserId).length +
    manualWatching.filter(
      (m) => m.user_id === currentUserId && !watchingKeys.has(`${m.user_id}:${m.tmdb_id}`),
    ).length;

  const extraFilters = activeFilterCount(filters);

  function changeView(next: View) {
    setView(next);
    if (next !== "watching") set({ type: next });
  }

  function changeSort(value: string) {
    const option = SORT_OPTIONS.find((o) => o.value === value)!;
    set({ sort: option.value, dir: option.defaultDir });
  }

  function closeAdd() {
    setAdding(null);
    setQuickAdd(null);
  }

  const source = quickAdd ? latestEntry(quickAdd) : undefined;

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <button type="button" onClick={() => setChoosing(true)} className={primaryButton}>
            <PlusIcon className="h-4 w-4" />
            Ajouter
          </button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <Segmented
          value={view}
          onChange={changeView}
          items={[
            { value: "all", label: "Tout", count: counts.all },
            { value: "movie", label: "Films", count: counts.movie },
            { value: "tv", label: "Séries", count: counts.tv },
            { value: "watching", label: "En cours", count: watchingCount },
          ]}
        />
        {view !== "watching" && (
          <>
            <div className="relative min-w-[180px] flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-faint" />
              <input
                value={filters.query}
                onChange={(e) => set({ query: e.target.value })}
                placeholder="Rechercher un titre…"
                className={`${control} w-full pl-9`}
              />
            </div>
            <Select
              value={filters.sort}
              onChange={(e) => changeSort(e.target.value)}
              aria-label="Trier par"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => set({ dir: filters.dir === "asc" ? "desc" : "asc" })}
              aria-label={filters.dir === "asc" ? "Ordre croissant" : "Ordre décroissant"}
              title={filters.dir === "asc" ? "Croissant" : "Décroissant"}
              className={toolbarIconButton}
            >
              <ChevronDownIcon
                className={`h-4 w-4 transition-transform ${filters.dir === "asc" ? "rotate-180" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={toolbarButton}
            >
              Filtres
              {extraFilters > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-fg">
                  {extraFilters}
                </span>
              )}
              <ChevronDownIcon
                className={`h-4 w-4 transition-transform ${showFilters ? "rotate-180" : ""}`}
              />
            </button>
          </>
        )}
      </div>

      {view !== "watching" && variant === "band" && people.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => set({ person: null })}
            className={chipClass(filters.person === null)}
          >
            Tout le monde
          </button>
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => set({ person: filters.person === p.id ? null : p.id })}
              className={`${chipClass(filters.person === p.id)} py-1 pl-1`}
            >
              <span
                className="grid h-[22px] w-[22px] place-items-center rounded-full text-[9.5px] font-extrabold text-[oklch(20%_0.03_0)]"
                style={{ background: p.avatar_color ?? avatarColor(p.display_name) }}
              >
                {initials(p.display_name)}
              </span>
              {p.display_name}
            </button>
          ))}
        </div>
      )}

      {view !== "watching" && showFilters && (
        <div className={`${card} mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6`}>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-text-faint">
            Note min.
            <Select
              value={filters.minRating ?? ""}
              onChange={(e) => set({ minRating: e.target.value === "" ? null : Number(e.target.value) })}
            >
              <option value="">—</option>
              {RATING_STEPS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-text-faint">
            Note max.
            <Select
              value={filters.maxRating ?? ""}
              onChange={(e) => set({ maxRating: e.target.value === "" ? null : Number(e.target.value) })}
            >
              <option value="">—</option>
              {RATING_STEPS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-text-faint">
            Vu depuis le
            <input
              type="date"
              value={filters.from}
              onChange={(e) => set({ from: e.target.value })}
              className={control}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-text-faint">
            Jusqu&rsquo;au
            <input
              type="date"
              value={filters.to}
              onChange={(e) => set({ to: e.target.value })}
              className={control}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-text-faint">
            Genre
            <Select value={filters.genre} onChange={(e) => set({ genre: e.target.value })}>
              <option value="">Tous</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-text-faint">
            Lieu
            <Select
              value={filters.location}
              onChange={(e) => set({ location: e.target.value })}
            >
              <option value="">Partout</option>
              {places.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </label>
          {extraFilters > 0 && (
            <button
              type="button"
              onClick={() =>
                set({ minRating: null, maxRating: null, from: "", to: "", genre: "", location: "" })
              }
              className={`${ghostButton} col-span-2 sm:col-span-3 lg:col-span-6`}
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      )}

      {view === "watching" ? (
        <SeriesWatchingGrid
          autoItems={autoWatching}
          manualItems={manualWatching}
          profiles={profiles}
          locations={locations}
          currentUserId={currentUserId}
        />
      ) : results.length === 0 ? (
        <EmptyState
          action={
            <button type="button" onClick={() => setChoosing(true)} className={primaryButton}>
              <PlusIcon className="h-4 w-4" />
              Ajouter un visionnage
            </button>
          }
        >
          Aucun titre ne correspond.
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-[13px] text-text-faint">
            {results.length} titre{results.length > 1 ? "s" : ""}
          </p>
          {variant === "band" ? (
            <div className="grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
              {results.map((s) => (
                <PosterCard
                  key={titleKey(s)}
                  summary={s}
                  profiles={profiles}
                  onQuickAdd={() => {
                    setQuickAdd(s);
                    setAdding(s.mediaType === "movie" ? "film" : "series");
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {results.map((s) => (
                <ListRow key={titleKey(s)} summary={s} currentUserId={currentUserId} />
              ))}
            </div>
          )}
        </>
      )}

      {choosing && (
        <AddChoiceModal
          onClose={() => setChoosing(false)}
          onChoose={(choice) => {
            setChoosing(false);
            setQuickAdd(null);
            setAdding(choice);
          }}
        />
      )}
      {adding === "film" && (
        <AddFilmModal
          onClose={closeAdd}
          locations={locations}
          initialSelected={
            quickAdd
              ? {
                  id: quickAdd.tmdbId,
                  title: quickAdd.title,
                  release_date: quickAdd.year ? `${quickAdd.year}-01-01` : null,
                  poster_path: quickAdd.posterPath,
                  genres: source?.genres,
                }
              : undefined
          }
          initialWatchedOn={source?.watched_on}
          initialLanguage={source?.language === "VF" ? "VF" : "VO"}
          initialLocation={source?.locations?.name ?? undefined}
        />
      )}
      {adding === "chain" && <AddFilmChainModal onClose={closeAdd} locations={locations} />}
      {adding === "series" && (
        <AddSeriesModal
          onClose={closeAdd}
          locations={locations}
          initialSelected={
            quickAdd
              ? {
                  id: quickAdd.tmdbId,
                  name: quickAdd.title,
                  first_air_date: quickAdd.year ? `${quickAdd.year}-01-01` : null,
                  poster_path: quickAdd.posterPath,
                  genres: source?.genres,
                }
              : undefined
          }
          initialWatchedOn={source?.watched_on}
          initialLanguage={source?.language === "VF" ? "VF" : "VO"}
          initialLocation={source?.locations?.name ?? undefined}
          initialGranularity={source?.granularity === "episode" ? "episode" : "season"}
          initialSeasonNumber={source?.season_number ?? undefined}
          initialEpisodeNumber={source?.episode_number ?? undefined}
        />
      )}
    </>
  );
}

function PosterCard({
  summary,
  profiles,
  onQuickAdd,
}: {
  summary: TitleSummary;
  profiles: Profile[];
  onQuickAdd: () => void;
}) {
  const poster = posterUrl(summary.posterPath, "w342");
  const last = latestEntry(summary);
  const who = [...new Set(summary.entries.map((e) => e.user_id))]
    .map((id) => profiles.find((p) => p.id === id)?.display_name)
    .filter((n): n is string => !!n);

  return (
    <Link href={detailHref(summary)} className="group block">
      <div className="relative aspect-[2/3] overflow-hidden rounded-[10px] bg-surface-2">
        {poster && <Image src={poster} alt="" fill sizes="180px" className="object-cover" />}
        <span className="absolute left-[7px] top-[7px] rounded-[7px] bg-black/55 px-1.5 py-[3px] text-[9.5px] font-extrabold tracking-wide text-white">
          {summary.mediaType === "movie" ? "FILM" : "SÉRIE"}
        </span>
        <span className="absolute right-[7px] top-[7px] rounded-[7px] bg-black/60 px-1.5 py-[3px] text-[11px] font-bold text-white tabular-nums backdrop-blur">
          {formatRating(titleAverage(summary))}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onQuickAdd();
          }}
          aria-label={summary.mediaType === "movie" ? "Ajouter ce film" : "Ajouter cette série"}
          className="absolute bottom-[7px] left-[7px] flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-bold text-white backdrop-blur transition-opacity md:opacity-0 md:group-hover:opacity-100"
        >
          <PlusIcon className="h-3 w-3" />
          Ajouter
        </button>
      </div>
      <div className="mt-2 line-clamp-2 text-[13px] font-semibold leading-tight">{summary.title}</div>
      <div className="mt-0.5 truncate text-[12px] text-text-faint">
        {who.length > 2 ? `${who.slice(0, 2).join(", ")} +${who.length - 2}` : who.join(", ")}
      </div>
      <div className="truncate text-[12px] text-text-faint">
        {summary.mediaType === "tv" && `S${latestSeason(summary)} · `}
        {formatShortDate(last.watched_on)}
        {summary.entries.length > 1 && ` · ×${summary.entries.length}`}
      </div>
    </Link>
  );
}

function ListRow({ summary, currentUserId }: { summary: TitleSummary; currentUserId: string }) {
  const [editing, setEditing] = useState(false);
  const poster = posterUrl(summary.posterPath, "w92");
  const last = latestEntry(summary);
  const comment = latestComment(summary);
  const genres = summary.entries.find((e) => e.genres.length)?.genres ?? [];
  const details = [
    genres.slice(0, 2).join(" · "),
    formatShortDate(last.watched_on),
    last.locations?.name,
    viewingLabel(summary),
  ].filter(Boolean);
  const mine = summary.entries.filter((e) => e.user_id === currentUserId);

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-1 pr-3 transition-colors hover:border-border-strong">
      <Link
        href={detailHref(summary)}
        className="flex min-w-0 flex-1 items-center gap-3.5 py-2.5 pl-3.5"
      >
        <span className="relative h-[60px] w-10 flex-shrink-0 overflow-hidden rounded-[7px] bg-surface-2">
          {poster && <Image src={poster} alt="" fill sizes="40px" className="object-cover" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">
            {summary.title}
            <span className="text-[12px] font-normal text-text-faint">
              {" "}
              · {summary.mediaType === "movie" ? "Film" : `Série · S${latestSeason(summary)}`}
            </span>
          </div>
          <div className="truncate text-[12px] text-text-faint">{details.join(" · ")}</div>
          {comment && (
            <p className="mt-0.5 truncate text-[13px] italic text-text-muted">« {comment} »</p>
          )}
        </div>
        <RatingPill rating={titleAverage(summary)} />
      </Link>
      {mine.length > 0 && (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Modifier ${summary.title}`}
          title="Modifier"
          className={squareButton}
        >
          <PencilIcon className="h-3.5 w-3.5" />
        </button>
      )}
      {editing &&
        (mine.length === 1 ? (
          <EditEntryModal entry={mine[0]} onClose={() => setEditing(false)} />
        ) : (
          <EntriesModal
            title={summary.title}
            entries={mine}
            currentUserId={currentUserId}
            onClose={() => setEditing(false)}
          />
        ))}
    </div>
  );
}

/** Several viewings of one title: pick which one to edit or delete. */
function EntriesModal({
  title,
  entries,
  currentUserId,
  onClose,
}: {
  title: string;
  entries: FeedEntry[];
  currentUserId: string;
  onClose: () => void;
}) {
  const sorted = [...entries].sort((a, b) => b.watched_on.localeCompare(a.watched_on));
  return (
    <Modal title={`Modifier — ${title}`} onClose={onClose} width={520}>
      <div className="flex flex-col gap-2 p-5">
        <p className="mb-1 text-[13px] text-text-faint">
          Tu as {sorted.length} visionnages pour ce titre. Choisis celui à modifier.
        </p>
        {sorted.map((e) => {
          const what =
            e.media_type === "tv"
              ? e.granularity === "episode"
                ? `S${e.season_number}E${e.episode_number}`
                : `Saison ${e.season_number}`
              : e.is_rewatch
                ? "Revu"
                : "Film";
          return (
            <div
              key={e.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface-1 px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold">
                  {formatShortDate(e.watched_on)} · {what}
                </div>
                <div className="truncate text-[12px] text-text-faint">
                  {[e.language, e.locations?.name, e.comment && `« ${e.comment} »`]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
              <RatingPill rating={e.rating} />
              <EntryActions entry={e} currentUserId={currentUserId} path="/ma-tv" />
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
