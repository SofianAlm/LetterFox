import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_THEME } from "@/lib/themes";

export type Viewer = {
  id: string;
  email: string | null;
  displayName: string;
  avatarColor: string | null;
  theme: string;
  isAdmin: boolean;
  /** E-mail of the linked Google account, if any. */
  googleEmail: string | null;
};

export function googleEmail(
  identities: { provider: string; identity_data?: { [key: string]: unknown } }[] | undefined,
): string | null {
  const google = identities?.find((i) => i.provider === "google");
  if (!google) return null;
  const email = google.identity_data?.email;
  return typeof email === "string" ? email : "";
}

/** The signed-in user and their profile, fetched once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: rows } = await supabase
    .from("profiles")
    .select("display_name, avatar_color, theme, is_admin")
    .eq("id", user.id)
    .limit(1);
  const profile = rows?.[0];

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: profile?.display_name ?? user.email ?? "?",
    avatarColor: profile?.avatar_color ?? null,
    theme: profile?.theme ?? DEFAULT_THEME,
    isAdmin: profile?.is_admin ?? false,
    googleEmail: googleEmail(user.identities),
  };
});
