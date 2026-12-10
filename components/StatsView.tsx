"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { FeedEntry } from "@/lib/feed";
import {
  DEFAULT_PERIOD,
  calendar,
  countBy,
  formatHours,
  inPeriod,
  includesToday,
  minutesByBucket,
  periodOptions,
  ratingsByPerson,
  streaks,
  topRows,
  totals,
  type CalendarDay,
  type Period,
  type Row,
} from "@/lib/stats";
import { formatRating } from "@/lib/ratings";
import { initials, avatarColor } from "@/lib/avatar-color";
import { PageHeader, card, chipClass, inputBase } from "./ui";
import { ChevronRightIcon } from "./icons";

type Profile = { id: string; display_name: string; avatar_color: string | null };

function bucketTitle(period: Period) {
  return period === "month" ? "Heures regardées par semaine" : "Heures regardées par mois";
}

function Bars({ rows, format = (v) => String(v) }: { rows: Row[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.every((r) => r.value === 0)) {
    return <p className="text-[13px] text-text-faint">Rien sur cette période.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2.5 text-[13px]">
          <span className="w-[96px] flex-shrink-0 truncate text-text-muted" title={r.label}>
            {r.label}
          </span>
          <span className="h-[9px] flex-1 overflow-hidden rounded-full bg-surface-3">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </span>
          <span className="w-[52px] flex-shrink-0 text-right text-text-faint tabular-nums">
            {format(r.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={card}>
      <h2 className="mb-3.5 text-[16px] font-semibold">{title}</h2>
      {children}
    </div>
  );
}

const DAY_HEADERS = ["L", "M", "M", "J", "V", "S", "D"];

function dayTitle(day: CalendarDay) {
  return `${day.date.split("-").reverse().join("/")} : ${day.count} visionnage${day.count > 1 ? "s" : ""}`;
}

/** Short periods: a regular calendar, one row per week, days numbered. */
function MonthGrid({ weeks }: { weeks: CalendarDay[][] }) {
  return (
    <div className="grid max-w-[420px] grid-cols-7 gap-1.5 text-center">
      {DAY_HEADERS.map((d, i) => (
        <span key={i} className="pb-1 text-[11px] font-semibold text-text-faint">
          {d}
        </span>
      ))}
      {weeks.flat().map((day) =>
        day.outside ? (
          <span key={day.date} className="aspect-square" />
        ) : (
          <span
            key={day.date}
            title={dayTitle(day)}
            className="relative grid aspect-square place-items-center overflow-hidden rounded-[8px] text-[12px] font-semibold tabular-nums"
          >
            <span className="absolute inset-0 bg-primary" style={{ opacity: cellOpacity(day.count) }} />
            <span className={`relative ${day.count > 0 ? "text-primary-fg" : "text-text-faint"}`}>
              {Number(day.date.slice(8))}
            </span>
          </span>
        ),
      )}
    </div>
  );
}

function cellOpacity(count: number) {
  if (count === 0) return 0.12;
  if (count === 1) return 0.4;
  if (count === 2) return 0.65;
  return 1;
}

export function StatsView({
  entries,
  profiles,
  currentUserId,
  today,
}: {
  entries: FeedEntry[];
  profiles: Profile[];
  currentUserId: string;
  today: string;
}) {
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [scope, setScope] = useState<string>(currentUserId);

  const scoped = useMemo(
    () => (scope === "all" ? entries : entries.filter((e) => e.user_id === scope)),
    [entries, scope],
  );
  const current = useMemo(() => inPeriod(scoped, period, today), [scoped, period, today]);
  const t = totals(current);
  const weeks = useMemo(() => calendar(scoped, period, today), [scoped, period, today]);
  const run = useMemo(() => streaks(current, today), [current, today]);
  const periodLabel = periodOptions(today).find((p) => p.value === period)?.label ?? "";
  const ongoing = includesToday(period, today);
  const people = profiles.filter((p) => entries.some((e) => e.user_id === p.id));
  const ratings = ratingsByPerson(inPeriod(entries, period, today));
  const scopeName =
    scope === "all" ? "toute la bande" : (profiles.find((p) => p.id === scope)?.display_name ?? "");

  const tiles = [
    { label: "Vus", value: t.seen.toLocaleString("fr-FR") },
    { label: "Films", value: t.films.toLocaleString("fr-FR") },
    { label: "Séries", value: t.series.toLocaleString("fr-FR") },
    { label: "Documentaires", value: t.docs.toLocaleString("fr-FR") },
    { label: "Heures", value: formatHours(t.minutes).replace(" h", "") },
  ];

  return (
    <>
      <PageHeader
        title="Stats"
        subtitle={`Tout ce qui est marqué comme vu — ${scopeName}.`}
        actions={
          <select
            aria-label="Période"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className={`${inputBase} pr-8 font-semibold`}
          >
            {periodOptions(today).map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        }
      />

      {people.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setScope("all")} className={chipClass(scope === "all")}>
            Toute la bande
          </button>
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setScope(p.id)}
              className={`${chipClass(scope === p.id)} py-1 pl-1`}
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

      <div className="mb-5 grid grid-cols-2 gap-3.5 sm:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-border bg-surface-1 p-4">
            <b className="block text-[30px] font-extrabold leading-tight tabular-nums">{tile.value}</b>
            <span className="text-[13px] text-text-muted">{tile.label}</span>
          </div>
        ))}
      </div>
      {t.missingRuntime > 0 && (
        <p className="-mt-2 mb-5 text-[12px] text-text-faint">
          Durée inconnue pour {t.missingRuntime} visionnage{t.missingRuntime > 1 ? "s" : ""} : les
          heures sont sous-estimées.
        </p>
      )}

      <div className={`${card} mb-5`}>
        <h2 className="text-[16px] font-semibold">
          Calendrier de visionnage ·{" "}
          {/^\d/.test(periodLabel) ? periodLabel : periodLabel.toLowerCase()}
        </h2>
        <p className="mb-3.5 mt-1 text-[12px] text-text-faint">
          {ongoing && (
            <>
              Série en cours : <b className="text-text">{run.current} jour{run.current > 1 ? "s" : ""}</b> ·{" "}
            </>
          )}
          {ongoing ? "record" : "Record"} sur la période : {run.record} jour{run.record > 1 ? "s" : ""}
        </p>
        {weeks.length <= 6 ? (
          <MonthGrid weeks={weeks} />
        ) : (
          <div className="no-scrollbar flex gap-[3px] overflow-x-auto pb-1">
            {weeks.map((week) => (
              <div key={week[0].date} className="flex flex-col gap-[3px]">
                {week.map((day) => (
                  <i
                    key={day.date}
                    title={day.outside ? undefined : dayTitle(day)}
                    className="block h-[11px] w-[11px] rounded-[3px] bg-primary"
                    style={{ opacity: day.outside ? 0 : cellOpacity(day.count) }}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Panel title={bucketTitle(period)}>
          <Bars rows={minutesByBucket(current, period, today)} format={formatHours} />
        </Panel>
        <Panel title="Catégories préférées">
          <Bars rows={topRows(countBy(current, (e) => e.genres), 8)} />
        </Panel>
        <Panel title="Par année">
          <Bars
            rows={countBy(scoped, (e) => e.watched_on.slice(0, 4)).sort((a, b) =>
              b.label.localeCompare(a.label),
            )}
          />
        </Panel>
        <Panel title="Où l'on regarde">
          <Bars rows={topRows(countBy(current, (e) => e.locations?.name ?? "Non précisé"), 8)} />
        </Panel>
      </div>

      <div className={`${card} mb-5`}>
        <h2 className="mb-3.5 text-[16px] font-semibold">Notes par personne</h2>
        {ratings.length === 0 ? (
          <p className="text-[13px] text-text-faint">Aucune note sur cette période.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {ratings
              .sort((a, b) => b.count - a.count)
              .map((r) => {
                const p = profiles.find((x) => x.id === r.userId);
                const max = Math.max(1, ...r.histogram);
                return (
                  <div key={r.userId} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="flex w-[150px] items-center gap-2 text-[14px] font-semibold">
                      <span
                        className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full text-[10px] font-extrabold text-[oklch(20%_0.03_0)]"
                        style={{ background: p?.avatar_color ?? avatarColor(p?.display_name ?? "?") }}
                      >
                        {initials(p?.display_name ?? "?")}
                      </span>
                      <span className="truncate">{p?.display_name ?? "?"}</span>
                    </span>
                    <span className="w-[130px] whitespace-nowrap text-[13px] text-text-muted">
                      <b className="text-primary">{formatRating(r.average)}</b> moy. · {r.count} note
                      {r.count > 1 ? "s" : ""}
                    </span>
                    <span className="flex h-8 flex-1 items-end gap-[3px]" aria-label="Répartition des notes de 0 à 10">
                      {r.histogram.map((n, score) => (
                        <span key={score} className="flex flex-1 flex-col items-center gap-0.5">
                          <span
                            className="block w-full rounded-sm bg-primary"
                            style={{ height: `${Math.max(2, (n / max) * 22)}px`, opacity: n ? 1 : 0.2 }}
                            title={`${score} : ${n}`}
                          />
                          <span className="text-[9px] text-text-faint">{score}</span>
                        </span>
                      ))}
                    </span>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <Link
        href="/tops"
        className={`${card} flex items-center justify-between transition-colors hover:border-border-strong`}
      >
        <span>
          <span className="block text-[16px] font-semibold">Tops</span>
          <span className="text-[13px] text-text-muted">Le top 3 films et séries de chacun.</span>
        </span>
        <ChevronRightIcon className="h-5 w-5 text-text-faint" />
      </Link>
    </>
  );
}
