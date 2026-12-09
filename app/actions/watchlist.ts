"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ensureGenres, parseGenreList } from "@/lib/genres";

export type AddWatchlistState = { error: string | null };

export async function addWatchlistItem(
  _prev: AddWatchlistState,
  formData: FormData,
): Promise<AddWatchlistState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Non connecté." };

  const mediaType = formData.get("media_type") === "tv" ? "tv" : "movie";

  const genres = await ensureGenres(
    mediaType,
    Number(formData.get("tmdb_id")),
    parseGenreList(formData.get("genres")),
  );

  const { data: inserted, error } = await supabase
    .from("watchlist_items")
    .insert({
      media_type: mediaType,
      tmdb_id: Number(formData.get("tmdb_id")),
      title: String(formData.get("title")),
      poster_path: (formData.get("poster_path") as string) || null,
      release_year: formData.get("release_year") ? Number(formData.get("release_year")) : null,
      genres,
      added_by: user.id,
    })
    .select("id")
    .returns<{ id: string }[]>();

  if (error) {
    if (error.code === "23505") return { error: "Déjà dans la liste à voir." };
    return { error: "Impossible d'ajouter cet élément." };
  }

  if (inserted?.[0]) {
    await supabase.from("watchlist_wants").insert({ item_id: inserted[0].id, profile_id: user.id });
  }

  revalidatePath("/watchlist");
  return { error: null };
}

export async function toggleWant(itemId: string, currentlyWanted: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  if (currentlyWanted) {
    await supabase
      .from("watchlist_wants")
      .delete()
      .eq("item_id", itemId)
      .eq("profile_id", user.id);
  } else {
    await supabase.from("watchlist_wants").insert({ item_id: itemId, profile_id: user.id });
  }

  revalidatePath("/watchlist");
}

export async function markWatchlistItemWatched(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("watchlist_items")
    .update({ watched: true, watched_by: user.id, watched_at: new Date().toISOString() })
    .eq("id", itemId);

  revalidatePath("/watchlist");
}

export async function deleteWatchlistItem(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("watchlist_items").delete().eq("id", itemId).eq("added_by", user.id);
  revalidatePath("/watchlist");
}

export type WantTitleInput = {
  media_type: "movie" | "tv";
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  release_year: number | null;
  genres: string[];
};

/**
 * Quick "à voir" from Cinéma / Pour moi: adds the title to the shared list
 * if needed, then records that the current user wants to see it.
 */
export async function wantTitle(input: WantTitleInput): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Non connecté." };

  const mediaType = input.media_type === "tv" ? "tv" : "movie";
  const tmdbId = Number(input.tmdb_id);
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return { error: "Titre invalide." };

  const { data: existing } = await supabase
    .from("watchlist_items")
    .select("id, watched")
    .eq("media_type", mediaType)
    .eq("tmdb_id", tmdbId)
    .returns<{ id: string; watched: boolean }[]>();

  let itemId = existing?.[0]?.id;
  if (itemId && existing?.[0]?.watched) {
    // Back on the list: someone wants to see it again.
    await supabase
      .from("watchlist_items")
      .update({ watched: false, watched_by: null, watched_at: null })
      .eq("id", itemId);
  }

  if (!itemId) {
    const genres = await ensureGenres(mediaType, tmdbId, input.genres ?? []);
    const { data: inserted, error } = await supabase
      .from("watchlist_items")
      .insert({
        media_type: mediaType,
        tmdb_id: tmdbId,
        title: String(input.title).slice(0, 300),
        poster_path: input.poster_path || null,
        release_year: input.release_year ?? null,
        genres,
        added_by: user.id,
      })
      .select("id")
      .returns<{ id: string }[]>();
    if (error || !inserted?.[0]) return { error: "Impossible d'ajouter ce titre." };
    itemId = inserted[0].id;
  }

  const { error } = await supabase
    .from("watchlist_wants")
    .insert({ item_id: itemId, profile_id: user.id });
  if (error && error.code !== "23505") return { error: "Impossible d'ajouter ce titre." };

  revalidatePath("/watchlist");
  revalidatePath("/pour-moi");
  return { error: null };
}
