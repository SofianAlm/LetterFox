"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMovieDetails, getTvDetails } from "@/lib/tmdb";
import { fetchRuntime } from "@/lib/runtime";

async function isCurrentUserAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: rows } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .limit(1)
    .returns<{ is_admin: boolean }[]>();

  return rows?.[0]?.is_admin ?? false;
}

export type CreateAccountState = { error: string | null; success: boolean };

export async function createAccount(
  _prev: CreateAccountState,
  formData: FormData,
): Promise<CreateAccountState> {
  if (!(await isCurrentUserAdmin())) {
    return { error: "Réservé aux administrateurs.", success: false };
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();

  if (!email || !password || !displayName) {
    return { error: "Tous les champs sont obligatoires.", success: false };
  }
  if (password.length < 8) {
    return { error: "Le mot de passe doit faire au moins 8 caractères.", success: false };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (error) {
    return { error: "Impossible de créer ce compte (email déjà utilisé ?).", success: false };
  }

  revalidatePath("/reglages");
  return { error: null, success: true };
}

export type ResetPasswordState = { error: string | null; success: boolean };

export async function resetPassword(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  if (!(await isCurrentUserAdmin())) {
    return { error: "Réservé aux administrateurs.", success: false };
  }

  const userId = String(formData.get("user_id") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!userId || !password) {
    return { error: "Tous les champs sont obligatoires.", success: false };
  }
  if (password.length < 8) {
    return { error: "Le mot de passe doit faire au moins 8 caractères.", success: false };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { password });

  if (error) {
    return { error: "Impossible de réinitialiser ce mot de passe.", success: false };
  }

  return { error: null, success: true };
}

export type BackfillGenresState = {
  error: string | null;
  updated: number | null;
  remaining?: number;
};

const RUNTIME_BATCH = 120;

/** Fills runtime_minutes for entries that have none, a batch per call. */
export async function backfillRuntimes(): Promise<BackfillGenresState> {
  if (!(await isCurrentUserAdmin())) {
    return { error: "Réservé aux administrateurs.", updated: null };
  }

  const supabase = createAdminClient();
  const { data: rows } = await supabase
    .from("watch_entries")
    .select("id, media_type, tmdb_id, granularity, season_number, episode_number")
    .is("runtime_minutes", null);

  const targets = new Map<string, { ids: string[]; row: NonNullable<typeof rows>[number] }>();
  for (const r of rows ?? []) {
    const key = [r.media_type, r.tmdb_id, r.granularity, r.season_number, r.episode_number].join(":");
    const t = targets.get(key);
    if (t) t.ids.push(r.id);
    else targets.set(key, { ids: [r.id], row: r });
  }

  const batch = [...targets.values()].slice(0, RUNTIME_BATCH);
  let updated = 0;
  for (let i = 0; i < batch.length; i += 8) {
    await Promise.all(
      batch.slice(i, i + 8).map(async ({ ids, row }) => {
        const minutes = await fetchRuntime(row);
        if (minutes === null) return;
        const { error } = await supabase
          .from("watch_entries")
          .update({ runtime_minutes: minutes })
          .in("id", ids);
        if (!error) updated += ids.length;
      }),
    );
  }

  revalidatePath("/stats");
  return { error: null, updated, remaining: Math.max(0, targets.size - batch.length) };
}

export async function backfillGenres(): Promise<BackfillGenresState> {
  if (!(await isCurrentUserAdmin())) {
    return { error: "Réservé aux administrateurs.", updated: null };
  }

  const supabase = createAdminClient();
  const [{ data: rows }, { data: wishRows }] = await Promise.all([
    supabase.from("watch_entries").select("media_type, tmdb_id"),
    supabase.from("watchlist_items").select("media_type, tmdb_id"),
  ]);

  const uniquePairs = new Map<string, { media_type: string; tmdb_id: number }>();
  for (const r of [...(rows ?? []), ...(wishRows ?? [])]) {
    uniquePairs.set(`${r.media_type}:${r.tmdb_id}`, r);
  }

  let updated = 0;
  const pairs = [...uniquePairs.values()];
  const chunkSize = 5;

  for (let i = 0; i < pairs.length; i += chunkSize) {
    const chunk = pairs.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (pair) => {
        try {
          const genres =
            pair.media_type === "movie"
              ? (await getMovieDetails(pair.tmdb_id)).genres.map((g) => g.name)
              : (await getTvDetails(pair.tmdb_id)).genres.map((g) => g.name);
          if (genres.length === 0) return;

          const [entries, wishes] = await Promise.all([
            supabase
              .from("watch_entries")
              .update({ genres })
              .eq("media_type", pair.media_type)
              .eq("tmdb_id", pair.tmdb_id),
            supabase
              .from("watchlist_items")
              .update({ genres })
              .eq("media_type", pair.media_type)
              .eq("tmdb_id", pair.tmdb_id),
          ]);
          if (!entries.error && !wishes.error) updated += 1;
        } catch {
          // TMDB lookup failed for this title (deleted, renamed…) — skip it.
        }
      }),
    );
  }

  revalidatePath("/", "layout");
  return { error: null, updated };
}
