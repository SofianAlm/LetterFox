import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Library } from "@/components/Library";
import { computeAutoWatching } from "@/lib/series-watching";
import type { FeedEntry } from "@/lib/feed";

export default async function LetterFoxTvPage({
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

  const [{ data: entries }, { data: profiles }, { data: locations }, { data: progress }] =
    await Promise.all([
      supabase
        .from("watch_entries")
        .select("*, profiles(display_name, avatar_color), locations(name)")
        .order("watched_on", { ascending: false }),
      supabase.from("profiles").select("id, display_name, avatar_color").order("display_name"),
      supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
      supabase.from("series_progress").select("*").order("created_at", { ascending: false }),
    ]);

  const all = (entries ?? []) as unknown as FeedEntry[];
  const autoWatching = await computeAutoWatching(all.filter((e) => e.media_type === "tv"));

  return (
    <Library
      variant="band"
      title="LetterFox TV"
      subtitle="Tout ce que la bande a vu. Recherche et filtres."
      entries={all}
      profiles={profiles ?? []}
      locations={(locations ?? []).map((l) => l.name)}
      currentUserId={user.id}
      initialType={type === "movie" || type === "tv" ? type : "all"}
      autoWatching={autoWatching}
      manualWatching={progress ?? []}
    />
  );
}
