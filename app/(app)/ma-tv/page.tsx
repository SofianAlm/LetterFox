import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Library } from "@/components/Library";
import { computeAutoWatching } from "@/lib/series-watching";
import type { FeedEntry } from "@/lib/feed";

export default async function MaTvPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: entries }, { data: me }, { data: locations }, { data: progress }] =
    await Promise.all([
      supabase
        .from("watch_entries")
        .select("*, profiles(display_name, avatar_color), locations(name)")
        .eq("user_id", user.id)
        .order("watched_on", { ascending: false }),
      supabase.from("profiles").select("id, display_name, avatar_color").eq("id", user.id),
      supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
      supabase
        .from("series_progress")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  const mine = (entries ?? []) as unknown as FeedEntry[];
  const autoWatching = await computeAutoWatching(mine.filter((e) => e.media_type === "tv"));
  const name = me?.[0]?.display_name;

  return (
    <Library
      variant="mine"
      title="Ma TV"
      subtitle={name ? `Seulement ce que toi, ${name}, as vu.` : "Seulement ce que tu as vu."}
      entries={mine}
      profiles={me ?? []}
      locations={(locations ?? []).map((l) => l.name)}
      currentUserId={user.id}
      initialType={type === "movie" || type === "tv" ? type : "all"}
      autoWatching={autoWatching}
      manualWatching={progress ?? []}
    />
  );
}
