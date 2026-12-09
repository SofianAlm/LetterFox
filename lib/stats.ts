import type { FeedEntry } from "@/lib/feed";

export type Period = "week" | "month" | "year" | "all";

export const PERIODS: { value: Period; label: string; days: number | null }[] = [
  { value: "week", label: "Semaine", days: 7 },
  { value: "month", label: "Mois", days: 30 },
  { value: "year", label: "Année", days: 365 },
  { value: "all", label: "Tout", days: null },
];

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const WEEKDAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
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
  const days = PERIODS.find((p) => p.value === period)!.days;
  if (days === null) return entries;
  const start = addDays(today, -(days - 1));
  return entries.filter((e) => e.watched_on >= start && e.watched_on <= today);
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

/** Minutes watched per day (week), per week (month), per month (year) or per year (all). */
export function minutesByBucket(entries: FeedEntry[], period: Period, today: string): Row[] {
  const minutes = (from: string, to: string) =>
    entries
      .filter((e) => e.watched_on >= from && e.watched_on <= to)
      .reduce((sum, e) => sum + (e.runtime_minutes ?? 0), 0);

  if (period === "week") {
    return Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i - 6);
      return { label: `${WEEKDAYS[weekday(day)]} ${day.slice(8)}`, value: minutes(day, day) };
    });
  }
  if (period === "month") {
    return Array.from({ length: 5 }, (_, i) => {
      const end = addDays(today, -7 * (4 - i));
      const start = addDays(end, -6);
      return { label: `${start.slice(8)}/${start.slice(5, 7)}`, value: minutes(start, end) };
    });
  }
  if (period === "year") {
    const [y, m] = today.split("-").map(Number);
    return Array.from({ length: 12 }, (_, i) => {
      const monthIndex = (m - 12 + i + 12) % 12;
      const year = y - (m - 12 + i < 0 ? 1 : 0);
      const prefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
      return {
        label: MONTHS[monthIndex],
        value: entries
          .filter((e) => e.watched_on.startsWith(prefix))
          .reduce((sum, e) => sum + (e.runtime_minutes ?? 0), 0),
      };
    });
  }
  return countBy(entries, (e) => e.watched_on.slice(0, 4), (e) => e.runtime_minutes ?? 0).sort(
    (a, b) => a.label.localeCompare(b.label),
  );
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

export type CalendarDay = { date: string; count: number; future: boolean };

/** 53 weekly columns (Monday first) ending with the current week. */
export function calendar(entries: FeedEntry[], today: string): CalendarDay[][] {
  const counts = new Map<string, number>();
  for (const e of entries) counts.set(e.watched_on, (counts.get(e.watched_on) ?? 0) + 1);

  const mondayOffset = (weekday(today) + 6) % 7;
  const firstMonday = addDays(today, -mondayOffset - 52 * 7);
  return Array.from({ length: 53 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(firstMonday, w * 7 + d);
      return { date, count: counts.get(date) ?? 0, future: date > today };
    }),
  );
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
