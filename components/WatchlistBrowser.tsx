"use client";

import { useMemo, useState } from "react";
import { WatchlistGrid } from "./WatchlistGrid";
import { AddWatchlistModal } from "./AddWatchlistModal";
import { PlusIcon, SearchIcon } from "./icons";
import { Segmented, chipClass, inputBase, primaryButton } from "./ui";
import { initials, avatarColor } from "@/lib/avatar-color";
import type { WatchlistItem } from "@/lib/watchlist";

type Profile = { id: string; display_name: string; avatar_color: string | null };
type TypeFilter = "all" | "movie" | "tv";

function normalize(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function WatchlistBrowser({
  items,
  profiles,
  locations,
  currentUserId,
}: {
  items: WatchlistItem[];
  profiles: Profile[];
  locations: string[];
  currentUserId: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  // "Ma liste": what I want to see, by default — the whole band's list is one click away.
  const [selectedWanters, setSelectedWanters] = useState<Set<string>>(
    () => new Set([currentUserId]),
  );
  const [wantMode, setWantMode] = useState<"any" | "all">("any");
  const [genreFilter, setGenreFilter] = useState<string>("all");

  const availableGenres = useMemo(() => {
    const names = new Set<string>();
    for (const item of items) {
      if (typeFilter !== "all" && item.media_type !== typeFilter) continue;
      for (const g of item.genres) names.add(g);
    }
    return [...names].sort((a, b) => a.localeCompare(b, "fr"));
  }, [items, typeFilter]);

  function toggleWanter(id: string) {
    setSelectedWanters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Everything but the type, so the segmented control can show counts.
  const matching = useMemo(() => {
    const q = normalize(query.trim());
    return items.filter((item) => {
      if (q && !normalize(item.title).includes(q)) return false;
      if (genreFilter !== "all" && !item.genres.includes(genreFilter)) return false;
      if (selectedWanters.size > 0) {
        const wanterIds = new Set(item.wants.map((w) => w.profile_id));
        const hits = [...selectedWanters].filter((id) => wanterIds.has(id)).length;
        if (wantMode === "all" ? hits < selectedWanters.size : hits === 0) return false;
      }
      return true;
    });
  }, [items, query, genreFilter, selectedWanters, wantMode]);

  const filtered =
    typeFilter === "all" ? matching : matching.filter((i) => i.media_type === typeFilter);
  const countOf = (t: TypeFilter) =>
    t === "all" ? matching.length : matching.filter((i) => i.media_type === t).length;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <Segmented
          items={[
            { value: "all" as const, label: "Tout", count: countOf("all") },
            { value: "movie" as const, label: "Films", count: countOf("movie") },
            { value: "tv" as const, label: "Séries", count: countOf("tv") },
          ]}
          value={typeFilter}
          onChange={(t) => {
            setTypeFilter(t);
            setGenreFilter("all");
          }}
        />
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher dans la liste…"
            className={`${inputBase} w-full pl-9`}
          />
        </div>
        {availableGenres.length > 0 && (
          <select
            aria-label="Genre"
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className={`${inputBase} pr-8`}
          >
            <option value="all">Tous les genres</option>
            {availableGenres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        )}
        <button type="button" onClick={() => setOpen(true)} className={primaryButton}>
          <PlusIcon className="h-4 w-4" />
          Ajouter à voir
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[13px] text-text-faint">Envies de</span>
        <button
          type="button"
          onClick={() => setSelectedWanters(new Set())}
          className={chipClass(selectedWanters.size === 0)}
        >
          Toute la bande
        </button>
        {profiles.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => toggleWanter(p.id)}
            aria-pressed={selectedWanters.has(p.id)}
            className={chipClass(selectedWanters.has(p.id))}
          >
            <span
              className="grid h-[18px] w-[18px] place-items-center rounded-full text-[8px] font-bold text-white"
              style={{ background: p.avatar_color ?? avatarColor(p.display_name) }}
            >
              {initials(p.display_name)}
            </span>
            {p.id === currentUserId ? "Moi" : p.display_name}
          </button>
        ))}
        {selectedWanters.size >= 2 && (
          <Segmented
            items={[
              { value: "any" as const, label: "Chacun" },
              { value: "all" as const, label: "En commun" },
            ]}
            value={wantMode}
            onChange={setWantMode}
          />
        )}
      </div>

      <WatchlistGrid
        items={filtered}
        currentUserId={currentUserId}
        locations={locations}
        onAdd={() => setOpen(true)}
      />
      {open && <AddWatchlistModal onClose={() => setOpen(false)} />}
    </>
  );
}
