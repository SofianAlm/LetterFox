import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SeriesBrowser } from "@/components/SeriesBrowser";
import { computeAutoWatching } from "@/lib/series-watching";
import type { FeedEntry } from "@/lib/feed";

export default async function SeriesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: entries }, { data: profiles }, { data: locations }, { data: progress }] =
    await Promise.all([
      supabase
        .from("watch_entries")
        .select(
          "*, profiles(display_name, avatar_color), locations(name), reactions(emoji, user_id, profiles(display_name))",
        )
        .eq("media_type", "tv")
        .order("watched_on", { ascending: false }),
      supabase.from("profiles").select("id, display_name, avatar_color").order("display_name"),
      supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
      supabase.from("series_progress").select("*").order("created_at", { ascending: false }),
    ]);

  const tvEntries = (entries ?? []) as unknown as FeedEntry[];
  const autoWatching = await computeAutoWatching(tvEntries);

  return (
    <div>
      <SeriesBrowser
        entries={tvEntries}
        profiles={profiles ?? []}
        locations={(locations ?? []).map((l) => l.name)}
        currentUserId={user.id}
        autoWatching={autoWatching}
        manualWatching={progress ?? []}
      />
    </div>
  );
}
