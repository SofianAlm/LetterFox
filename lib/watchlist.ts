import type { Tables } from "@/lib/database.types";

export type WatchlistItem = Tables<"watchlist_items"> & {
  added_by_profile: { display_name: string; avatar_color: string | null } | null;
  wants: {
    profile_id: string;
    profiles: { display_name: string; avatar_color: string | null } | null;
  }[];
};

export const WATCHLIST_SELECT =
  "*, added_by_profile:profiles!watchlist_items_added_by_fkey(display_name, avatar_color), wants:watchlist_wants(profile_id, profiles(display_name, avatar_color))";
