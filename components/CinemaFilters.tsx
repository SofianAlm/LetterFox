"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  LANGUAGES,
  PERIOD_OPTIONS,
  PROVIDERS,
  SORT_LABELS,
  cinemaQuery,
  effectiveSort,
  type CinemaFilters as Filters,
  type CinemaSort,
} from "@/lib/cinema";
import { Segmented, Select, chipClass, control, toolbarButton } from "./ui";
import { ChevronDownIcon, CloseIcon, SearchIcon } from "./icons";

type Person = { id: number; name: string; known_for_department: string | null };

export function CinemaFilters({
  filters,
  genres,
  personName,
}: {
  filters: Filters;
  genres: { id: number; name: string }[];
  personName: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const advancedCount =
    (filters.genre ? 1 : 0) +
    (filters.person ? 1 : 0) +
    (filters.lang ? 1 : 0) +
    (filters.providers.length ? 1 : 0) +
    (filters.hideSeen ? 1 : 0);
  const [open, setOpen] = useState(advancedCount > 0);

  const navigate = (next: Partial<Filters>) => {
    startTransition(() => {
      router.push(cinemaQuery({ ...filters, page: 1, ...next }), { scroll: false });
    });
  };

  const toggleProvider = (id: string) =>
    navigate({
      providers: filters.providers.includes(id)
        ? filters.providers.filter((p) => p !== id)
        : [...filters.providers, id],
    });

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <Segmented
          items={[
            { value: "all", label: "Tout" },
            { value: "movie", label: "Films" },
            { value: "tv", label: "Séries" },
          ]}
          value={filters.type}
          onChange={(type) =>
            navigate({ type, genre: "", person: type === "tv" ? "" : filters.person, sort: "" })
          }
        />

        <Select
          aria-label="Période"
          value={filters.period}
          onChange={(e) => navigate({ period: e.target.value as Filters["period"] })}
        >
          {PERIOD_OPTIONS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Tri"
          value={effectiveSort(filters)}
          onChange={(e) => navigate({ sort: e.target.value as CinemaSort })}
        >
          {(Object.keys(SORT_LABELS) as CinemaSort[]).map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[s]}
            </option>
          ))}
        </Select>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={toolbarButton}
        >
          Filtres
          {advancedCount > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-fg">
              {advancedCount}
            </span>
          )}
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {pending && <span className="text-[13px] text-text-faint">Chargement…</span>}
      </div>

      {filters.period === "custom" && (
        <div className="flex flex-wrap items-center gap-2 text-[14px] text-text-muted">
          <span>Du</span>
          <input
            type="date"
            aria-label="Date de début"
            defaultValue={filters.from}
            onChange={(e) => e.target.value && navigate({ from: e.target.value })}
            className={control}
          />
          <span>au</span>
          <input
            type="date"
            aria-label="Date de fin"
            defaultValue={filters.to}
            onChange={(e) => e.target.value && navigate({ to: e.target.value })}
            className={control}
          />
        </div>
      )}

      {open && (
        <div className="grid gap-4 rounded-[18px] border border-border bg-surface-1 p-[18px] sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text-muted">
            Genre
            <Select
              value={filters.genre}
              onChange={(e) => navigate({ genre: e.target.value })}
            >
              <option value="">Tous les genres</option>
              {genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </label>

          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-text-muted">
            Langue d&apos;origine
            <Select
              value={filters.lang}
              onChange={(e) => navigate({ lang: e.target.value })}
            >
              <option value="">Toutes les langues</option>
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
          </label>

          <div className="flex flex-col gap-1.5 text-[13px] font-medium text-text-muted sm:col-span-2">
            Acteur ou réalisateur
            {filters.type === "tv" ? (
              <p className="text-[13px] font-normal text-text-faint">
                TMDB ne permet ce filtre que pour les films.
              </p>
            ) : filters.type === "all" && filters.person ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ person: "" })}
                  className={chipClass(true)}
                >
                  {personName ?? "Personne sélectionnée"}
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
                <span className="text-[12.5px] font-normal text-text-faint">
                  Seuls les films s&apos;affichent avec ce filtre.
                </span>
              </div>
            ) : filters.person ? (
              <div>
                <button
                  type="button"
                  onClick={() => navigate({ person: "" })}
                  className={chipClass(true)}
                >
                  {personName ?? "Personne sélectionnée"}
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <PersonSearch onPick={(p) => navigate({ person: String(p.id) })} />
            )}
          </div>

          <div className="flex flex-col gap-1.5 text-[13px] font-medium text-text-muted sm:col-span-2">
            Sur nos abonnements
            <div className="flex flex-wrap gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleProvider(p.id)}
                  aria-pressed={filters.providers.includes(p.id)}
                  className={chipClass(filters.providers.includes(p.id))}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-text">
              <input
                type="checkbox"
                checked={filters.hideSeen}
                onChange={(e) => navigate({ hideSeen: e.target.checked })}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              Masquer le déjà-vu
            </label>
            {advancedCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  navigate({ genre: "", person: "", lang: "", providers: [], hideSeen: false })
                }
                className="text-[13px] font-semibold text-primary hover:underline"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PersonSearch({ onPick }: { onPick: (person: Person) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Person[]>([]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timeout = setTimeout(() => {
      fetch(`/api/tmdb/search-person?q=${encodeURIComponent(query)}`)
        .then((res) => res.json())
        .then((data) => setResults(data.results ?? []))
        .catch(() => setResults([]));
    }, 300);
    return () => clearTimeout(timeout);
  }, [query]);

  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-faint" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Ex. Denis Villeneuve, Zendaya…"
        className={`${control} w-full pl-9 font-normal`}
      />
      {results.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-[12px] border border-border-strong bg-surface-2 shadow-lg">
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  onPick(p);
                }}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[14px] font-normal text-text hover:bg-surface-3"
              >
                {p.name}
                {p.known_for_department && (
                  <span className="text-[12px] text-text-faint">
                    {p.known_for_department === "Directing"
                      ? "Réalisation"
                      : p.known_for_department === "Acting"
                        ? "Acteur·rice"
                        : p.known_for_department}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
