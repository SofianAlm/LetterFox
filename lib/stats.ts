import type { FeedEntry } from "@/lib/feed";

/** "month" = last 30 days, "12m" = last 12 months, or a calendar year ("2025"). */
export type Period = string;

export const DEFAULT_PERIOD: Period = "12m";
const FIRST_YEAR = 2023;

export function periodOptions(today: string): { value: Period; label: string }[] {
  const thisYear = Number(today.slice(0, 4));
  const years = [];
  for (let y = thisYear; y >= FIRST_YEAR; y--) years.push({ value: String(y), label: String(y) });
  return [
    { value: "month", label: "Dernier mois" },
    { value: "12m", label: "12 derniers mois" },
    ...years,
  ];
}

const isYear = (period: Period) => /^\d{4}$/.test(period);

/** Inclusive YYYY-MM-DD bounds of a period. */
export function periodRange(period: Period, today: string) {
  if (isYear(period)) return { from: `${period}-01-01`, to: `${period}-12-31` };
  if (period === "month") return { from: addDays(today, -29), to: today };
  return { from: addDays(today, -364), to: today };
}

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const DOCUMENTARY = "Documentaire";

/** YYYY-MM-DD arithmetic in UTC, so local time zones never shift a day. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekday(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function inPeriod(entries: FeedEntry[], period: Period, today: string): FeedEntry[] {
  const { from, to } = periodRange(period, today);
  return entries.filter((e) => e.watched_on >= from && e.watched_on <= to);
}

export function totals(entries: FeedEntry[]) {
  return {
    seen: entries.length,
    films: entries.filter((e) => e.media_type === "movie").length,
    series: entries.filter((e) => e.media_type === "tv").length,
    docs: entries.filter((e) => e.genres.includes(DOCUMENTARY)).length,
    minutes: entries.reduce((sum, e) => sum + (e.runtime_minutes ?? 0), 0),
    missingRuntime: entries.filter((e) => e.runtime_minutes === null).length,
  };
}

export type Row = { label: string; value: number };

function monthRow(entries: FeedEntry[], year: number, monthIndex: number): Row {
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  return {
    label: MONTHS[monthIndex],
    value: entries
      .filter((e) => e.watched_on.startsWith(prefix))
      .reduce((sum, e) => sum + (e.runtime_minutes ?? 0), 0),
  };
}

/** Minutes watched per week (last month), per month (12 months or a calendar year). */
export function minutesByBucket(entries: FeedEntry[], period: Period, today: string): Row[] {
  if (period === "month") {
    return Array.from({ length: 5 }, (_, i) => {
      const end = addDays(today, -7 * (4 - i));
      const start = addDays(end, -6);
      return {
        label: `${start.slice(8)}/${start.slice(5, 7)}`,
        value: entries
          .filter((e) => e.watched_on >= start && e.watched_on <= end)
          .reduce((sum, e) => sum + (e.runtime_minutes ?? 0), 0),
      };
    });
  }
  if (isYear(period)) {
    return Array.from({ length: 12 }, (_, i) => monthRow(entries, Number(period), i));
  }
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const offset = m - 12 + i; // months relative to January of this year
    return monthRow(entries, offset < 0 ? y - 1 : y, (offset + 12) % 12);
  });
}

export function countBy(
  entries: FeedEntry[],
  key: (e: FeedEntry) => string | string[] | null | undefined,
  weight: (e: FeedEntry) => number = () => 1,
): Row[] {
  const map = new Map<string, number>();
  for (const e of entries) {
    const k = key(e);
    for (const label of Array.isArray(k) ? k : k ? [k] : []) {
      map.set(label, (map.get(label) ?? 0) + weight(e));
    }
  }
  return [...map].map(([label, value]) => ({ label, value }));
}

export function topRows(rows: Row[], limit: number): Row[] {
  return [...rows].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label)).slice(0, limit);
}

export type CalendarDay = { date: string; count: number; outside: boolean };

/**
 * Weekly columns (Monday first) covering the period. Days before its start,
 * after its end or after today are `outside` and drawn invisible.
 */
export function calendar(entries: FeedEntry[], period: Period, today: string): CalendarDay[][] {
  const { from, to } = periodRange(period, today);
  const counts = new Map<string, number>();
  for (const e of entries) counts.set(e.watched_on, (counts.get(e.watched_on) ?? 0) + 1);

  const firstMonday = addDays(from, -((weekday(from) + 6) % 7));
  const weeks: CalendarDay[][] = [];
  for (let start = firstMonday; start <= to; start = addDays(start, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, d) => {
        const date = addDays(start, d);
        return {
          date,
          count: counts.get(date) ?? 0,
          outside: date < from || date > to || date > today,
        };
      }),
    );
  }
  return weeks;
}

/** Whether the period runs up to today (so an ongoing streak makes sense). */
export function includesToday(period: Period, today: string) {
  const { from, to } = periodRange(period, today);
  return from <= today && today <= to;
}

/** Consecutive days with at least one viewing: ongoing run and best ever. */
export function streaks(entries: FeedEntry[], today: string) {
  const days = [...new Set(entries.map((e) => e.watched_on))].sort();
  let record = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of days) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    record = Math.max(record, run);
    previous = day;
  }
  const set = new Set(days);
  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, record };
}

export type PersonRatings = {
  userId: string;
  count: number;
  average: number | null;
  histogram: number[];
};

/** Rating spread per person, one bucket per whole point (0–10). */
export function ratingsByPerson(entries: FeedEntry[]): PersonRatings[] {
  const map = new Map<string, number[]>();
  for (const e of entries) {
    if (e.rating === null || !e.user_id) continue;
    const list = map.get(e.user_id) ?? [];
    list.push(e.rating);
    map.set(e.user_id, list);
  }
  return [...map].map(([userId, ratings]) => {
    const histogram = Array.from({ length: 11 }, () => 0);
    for (const r of ratings) histogram[Math.min(10, Math.floor(r))] += 1;
    return {
      userId,
      count: ratings.length,
      average: ratings.reduce((a, b) => a + b, 0) / ratings.length,
      histogram,
    };
  });
}

export function formatHours(minutes: number): string {
  if (minutes === 0) return "0 h";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.round(minutes / 60).toLocaleString("fr-FR")} h`;
}
