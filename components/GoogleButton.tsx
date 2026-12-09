"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.6 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.1 5.3-4.6 7l7.1 5.5c4.2-3.9 6.6-9.6 6.6-16.9z" />
      <path fill="#FBBC05" d="M10.4 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.8-6.1C1 16.1 0 19.9 0 24s1 7.9 2.6 11.3l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.1-5.5c-2 1.3-4.6 2.1-8.1 2.1-6.4 0-11.7-3.7-13.6-9.3l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

const googleButton =
  "inline-flex items-center justify-center gap-2.5 rounded-[10px] border border-[var(--google-border)] bg-white px-4 py-3 text-[14.5px] font-semibold text-[#1f1f1f] transition-opacity hover:opacity-90 disabled:opacity-60";

function callbackUrl(next: string) {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export function GoogleSignInButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setPending(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl("/") },
    });
    if (error) {
      setPending(false);
      setError("La connexion Google n'est pas disponible pour le moment.");
    }
  }

  return (
    <div>
      <button type="button" onClick={signIn} disabled={pending} className={`${googleButton} w-full`}>
        <GoogleLogo className="h-[18px] w-[18px]" />
        {pending ? "Redirection…" : "Continuer avec Google"}
      </button>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}

export function GoogleLink({ linkedEmail }: { linkedEmail: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function link() {
    setError(null);
    startTransition(async () => {
      const { error } = await createClient().auth.linkIdentity({
        provider: "google",
        options: { redirectTo: callbackUrl("/reglages#compte") },
      });
      if (error) setError("Impossible de lancer la liaison avec Google.");
    });
  }

  function unlink() {
    setError(null);
    startTransition(async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUserIdentities();
      const google = data?.identities.find((i) => i.provider === "google");
      if (!google) return router.refresh();
      const { error } = await supabase.auth.unlinkIdentity(google);
      if (error) setError("Impossible de délier ce compte Google.");
      else router.refresh();
    });
  }

  if (linkedEmail !== null) {
    return (
      <div>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-2 px-3.5 py-3">
          <GoogleLogo className="h-[18px] w-[18px] flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Lié à Google</div>
            <div className="truncate text-[13px] text-text-faint">{linkedEmail || "Compte Google"}</div>
          </div>
          <button
            type="button"
            onClick={unlink}
            disabled={isPending}
            className="rounded-[10px] border border-border bg-surface-1 px-3.5 py-2 text-[13px] font-semibold disabled:opacity-60"
          >
            Délier
          </button>
        </div>
        <p className="mt-2.5 text-[13px] text-rt-fresh">✓ Tu peux te connecter avec Google, sans mot de passe.</p>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={link}
        disabled={isPending}
        className={`${googleButton} w-full sm:w-auto`}
      >
        <GoogleLogo className="h-[18px] w-[18px]" />
        {isPending ? "Redirection…" : "Se connecter avec Google"}
      </button>
      <p className="mt-2.5 text-[13px] text-text-faint">
        Non lié. Tu te connectes encore avec ton mot de passe.
      </p>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}
