import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const fail = (reason: string) => NextResponse.redirect(`${origin}/login?erreur=${reason}`);

  if (searchParams.get("error")) {
    // Linking from Réglages fails here when that Google account already
    // belongs to someone else.
    return next.startsWith("/reglages")
      ? NextResponse.redirect(`${origin}/reglages?google=erreur#compte`)
      : fail("google");
  }
  if (!code) return fail("google");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail("google");

  // Invite-only: every LetterFox account was created by an admin with an
  // e-mail identity. Google sign-in matching that e-mail is linked to it by
  // Supabase; anything else is a brand-new Google-only user — a duplicate
  // we refuse and remove.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && !user.identities?.some((i) => i.provider === "email")) {
    await supabase.auth.signOut();
    await createAdminClient().auth.admin.deleteUser(user.id);
    return fail("inconnu");
  }

  return NextResponse.redirect(`${origin}${next}`);
}
