import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { StatsView } from "@/components/StatsView";
import type { FeedEntry } from "@/lib/feed";

export default async function StatsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const supabase = await createClient();
  const [{ data: entries }, { data: profiles }] = await Promise.all([
    supabase.from("watch_entries").select("*, profiles(display_name, avatar_color), locations(name)"),
    supabase.from("profiles").select("id, display_name, avatar_color").order("display_name"),
  ]);

  // The band lives in France: "today" is the Paris calendar day.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

  return (
    <StatsView
      entries={(entries ?? []) as unknown as FeedEntry[]}
      profiles={profiles ?? []}
      currentUserId={viewer.id}
      today={today}
    />
  );
}
