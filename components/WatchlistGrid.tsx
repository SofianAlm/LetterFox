"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { posterUrl } from "@/lib/tmdb-image";
import { initials, avatarColor } from "@/lib/avatar-color";
import { markWatchlistItemWatched, deleteWatchlistItem, toggleWant } from "@/app/actions/watchlist";
import { MarkWatchedPrompt } from "./MarkWatchedPrompt";
import { AddFilmModal } from "./AddFilmModal";
import { AddSeriesModal } from "./AddSeriesModal";
import { CheckIcon, TrashIcon, PlusIcon, HeartIcon } from "./icons";
import { EmptyState, primaryButton } from "./ui";
import type { WatchlistItem } from "@/lib/watchlist";

export function WatchlistGrid({
  items,
  currentUserId,
  locations,
  onAdd,
}: {
  items: WatchlistItem[];
  currentUserId: string;
  locations: string[];
  onAdd: () => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        action={
          <button type="button" onClick={onAdd} className={primaryButton}>
            <PlusIcon className="h-4 w-4" />
            Ajouter à voir
          </button>
        }
      >
        Rien à voir avec ces filtres pour l&rsquo;instant.
      </EmptyState>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-[18px] gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((item) => (
        <WatchlistCard
          key={item.id}
          item={item}
          currentUserId={currentUserId}
          locations={locations}
        />
      ))}
    </div>
  );
}

function WatchlistCard({
  item,
  currentUserId,
  locations,
}: {
  item: WatchlistItem;
  currentUserId: string;
  locations: string[];
}) {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const [addingEntry, setAddingEntry] = useState(false);
  const poster = posterUrl(item.poster_path, "w342");
    const canDelete = item.added_by === currentUserId;
  const iWant = item.wants.some((w) => w.profile_id === currentUserId);

  function markWatched() {
    startTransition(() => {
      markWatchlistItemWatched(item.id);
    });
  }

  return (
    <div>
      <div className="relative aspect-[2/3] overflow-hidden rounded-[12px] bg-surface-3">
        {poster && <Image src={poster} alt="" fill sizes="200px" className="object-cover" />}
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(() => {
              toggleWant(item.id, iWant);
            })
          }
          aria-label={iWant ? "Retirer de mes envies" : "Je veux voir aussi"}
          className={`absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 backdrop-blur ${
            iWant ? "text-red-400" : "text-white hover:text-red-400"
          }`}
        >
          <HeartIcon className="h-3.5 w-3.5" filled={iWant} />
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => setPrompting(true)}
          aria-label="Marquer comme vu"
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur hover:bg-emerald-500"
        >
          <CheckIcon className="h-3.5 w-3.5" />
        </button>
        <div
          className={`absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-1 text-[10.5px] font-bold uppercase tracking-wide text-white backdrop-blur`}
        >
          {item.media_type === "movie" ? "Film" : "Série"}
        </div>
        {canDelete && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (confirming) {
                startTransition(() => {
                  deleteWatchlistItem(item.id);
                });
              } else {
                setConfirming(true);
              }
            }}
            onBlur={() => setConfirming(false)}
            aria-label="Supprimer de la liste"
            className={`absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 backdrop-blur ${
              confirming ? "text-red-400" : "text-white hover:text-red-400"
            }`}
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <h3 className="mt-2.5 line-clamp-2 text-[14px] font-semibold leading-tight">{item.title}</h3>
      {item.genres.length > 0 && (
        <p className="mt-0.5 truncate text-[11px] text-text-faint">{item.genres.join(" · ")}</p>
      )}
      <div className="mt-1 flex items-center gap-1.5 overflow-hidden">
        <span
          className="flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white"
          style={{
            background:
              item.added_by_profile?.avatar_color ??
              avatarColor(item.added_by_profile?.display_name ?? "?"),
          }}
        >
          {initials(item.added_by_profile?.display_name ?? "?")}
        </span>
        <p className="truncate text-[12px] text-text-faint">{item.release_year ?? ""}</p>
      </div>
      {item.wants.length > 0 && (
        <div className="mt-1.5 flex -space-x-1.5">
          {item.wants.slice(0, 5).map((w) => (
            <span
              key={w.profile_id}
              title={w.profiles?.display_name ?? "?"}
              className="flex h-[16px] w-[16px] items-center justify-center rounded-full border border-bg text-[6.5px] font-bold text-white"
              style={{
                background: w.profiles?.avatar_color ?? avatarColor(w.profiles?.display_name ?? "?"),
              }}
            >
              {initials(w.profiles?.display_name ?? "?")}
            </span>
          ))}
        </div>
      )}

      {prompting && (
        <MarkWatchedPrompt
          title={item.title}
          onClose={() => setPrompting(false)}
          onAlreadySeen={() => {
            setPrompting(false);
            markWatched();
          }}
          onJustWatched={() => {
            setPrompting(false);
            setAddingEntry(true);
          }}
        />
      )}

      {addingEntry && item.media_type === "movie" && (
        <AddFilmModal
          onClose={() => setAddingEntry(false)}
          locations={locations}
          initialSelected={{
            id: item.tmdb_id,
            title: item.title,
            release_date: item.release_year ? `${item.release_year}-01-01` : null,
            poster_path: item.poster_path,
            genres: item.genres,
          }}
          onAdded={markWatched}
        />
      )}
      {addingEntry && item.media_type === "tv" && (
        <AddSeriesModal
          onClose={() => setAddingEntry(false)}
          locations={locations}
          initialSelected={{
            id: item.tmdb_id,
            name: item.title,
            first_air_date: item.release_year ? `${item.release_year}-01-01` : null,
            poster_path: item.poster_path,
            genres: item.genres,
          }}
          onAdded={markWatched}
        />
      )}
    </div>
  );
}
