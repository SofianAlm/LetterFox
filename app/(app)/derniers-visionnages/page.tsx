import { createClient } from "@/lib/supabase/server";
import { groupFeedEntries, type FeedEntry } from "@/lib/feed";
import { FeedEntryGroup } from "@/components/FeedEntryGroup";
import { AddEntryButton } from "@/components/AddEntryButton";
import { EmptyState, PageHeader, Segmented } from "@/components/ui";
import { isAdmin } from "@/lib/admin";

const FILTERS = [
  { value: "all", label: "Tout", href: "/derniers-visionnages" },
  { value: "movie", label: "Films", href: "/derniers-visionnages?type=movie" },
  { value: "tv", label: "Séries", href: "/derniers-visionnages?type=tv" },
] as const;

export default async function DerniersVisionnagesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const activeFilter = type === "movie" || type === "tv" ? type : "all";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let query = supabase
    .from("watch_entries")
    .select("*, profiles(display_name, avatar_color), locations(name), reactions(emoji, user_id, profiles(display_name))")
    .order("watched_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);

  if (activeFilter !== "all") query = query.eq("media_type", activeFilter);

  const [{ data }, admin, { data: locationRows }] = await Promise.all([
    query,
    isAdmin(supabase, user?.id),
    supabase.from("locations").select("name").order("name").returns<{ name: string }[]>(),
  ]);
  const entries = (data ?? []) as unknown as FeedEntry[];
  const groups = groupFeedEntries(entries);
  const locations = (locationRows ?? []).map((l) => l.name);

  return (
    <>
      <PageHeader
        title="Derniers visionnages"
        subtitle="Le fil de la bande, du plus récent au plus ancien."
        actions={
          <>
            <Segmented items={[...FILTERS]} value={activeFilter} />
            <AddEntryButton locations={locations} />
          </>
        }
      />

      {groups.length === 0 ? (
        <EmptyState>
          Aucun visionnage enregistré pour l&rsquo;instant — ajoute le premier avec le bouton « Ajouter ».
        </EmptyState>
      ) : (
        <div className="flex flex-col">
          {groups.map((group) => (
            <FeedEntryGroup
              key={group[0].id}
              entries={group}
              currentUserId={user?.id ?? ""}
              isAdmin={admin}
              locations={locations}
            />
          ))}
        </div>
      )}
    </>
  );
}
