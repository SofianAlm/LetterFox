import { LoginForm } from "@/components/LoginForm";
import { GoogleSignInButton } from "@/components/GoogleButton";
import { LogoIcon } from "@/components/icons";

const ERRORS: Record<string, string> = {
  inconnu:
    "Ce compte Google ne correspond à aucun membre de la bande. Connecte-toi avec ton mot de passe, puis lie Google depuis Réglages.",
  google: "La connexion avec Google a échoué. Réessaie.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { erreur } = await searchParams;
  const message = erreur ? (ERRORS[erreur] ?? ERRORS.google) : null;

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2.5 text-[19px] font-extrabold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-primary text-primary-fg">
            <LogoIcon className="h-[18px] w-[18px]" />
          </span>
          LetterFox
        </div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight">Connexion</h1>
        <p className="mb-7 mt-1 text-text-muted">Le ciné-club privé de Lightning Fox.</p>

        {message && (
          <p className="mb-5 rounded-xl border border-border bg-surface-1 px-3.5 py-3 text-[13.5px] text-red-400">
            {message}
          </p>
        )}

        <GoogleSignInButton />
        <div className="my-6 flex items-center gap-3 text-[12px] text-text-faint">
          <span className="h-px flex-1 bg-border" />
          ou avec ton mot de passe
          <span className="h-px flex-1 bg-border" />
        </div>
        <LoginForm />

        <p className="mt-8 text-center text-xs text-text-faint">
          Accès privé — sur invitation uniquement.
        </p>
      </div>
    </div>
  );
}
