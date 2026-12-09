import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { initials, avatarColor as hashAvatarColor } from "@/lib/avatar-color";
import { formatFullDate } from "@/lib/date";
import { PageHeader } from "@/components/ui";
import { ProfileEditForm } from "@/components/ProfileEditForm";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemePicker } from "@/components/ThemePicker";
import { TopPicksEditor } from "@/components/TopPicksEditor";
import { PasswordForm } from "@/components/PasswordForm";
import { BackfillButton } from "@/components/BackfillButton";
import { backfillGenres, backfillRuntimes } from "@/app/actions/admin";
import { CreateAccountForm } from "@/components/CreateAccountForm";
import { AccountsList } from "@/components/AccountsList";
import { GoogleLink } from "@/components/GoogleButton";
import { createAdminClient } from "@/lib/supabase/admin";
import { ChevronDownIcon } from "@/components/icons";
import { OpenSectionFromHash } from "@/components/OpenSectionFromHash";
import type { Tables } from "@/lib/database.types";

function Section({
  id,
  title,
  hint,
  defaultOpen = false,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      id={id}
      open={defaultOpen}
      className="group scroll-mt-24 rounded-[18px] border border-border bg-surface-1"
    >
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-[18px] p-5 sm:px-6 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] font-semibold">{title}</h2>
          {hint && <p className="mt-1 text-[13px] text-text-faint">{hint}</p>}
        </div>
        <ChevronDownIcon className="h-5 w-5 flex-shrink-0 text-text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-5 pb-6 pt-5 sm:px-6">{children}</div>
    </details>
  );
}

async function googleLinkedIds(): Promise<string[]> {
  const { data } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  return (data?.users ?? [])
    .filter((u) => u.identities?.some((i) => i.provider === "google"))
    .map((u) => u.id);
}

export default async function ReglagesPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string }>;
}) {
  const { google } = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const supabase = await createClient();
  const [{ data: profileRows }, { data: entries }, { data: picks }, { data: allProfiles }, linked] =
    await Promise.all([
      supabase.from("profiles").select("created_at").eq("id", viewer.id).limit(1),
      supabase
        .from("watch_entries")
        .select("*")
        .eq("user_id", viewer.id)
        .order("watched_on", { ascending: false })
        .returns<Tables<"watch_entries">[]>(),
      supabase.from("top_picks").select("*").eq("user_id", viewer.id),
      viewer.isAdmin
        ? supabase.from("profiles").select("id, display_name, is_admin").order("display_name")
        : Promise.resolve({ data: null }),
      viewer.isAdmin ? googleLinkedIds() : Promise.resolve([] as string[]),
    ]);
  const createdAt = profileRows?.[0]?.created_at;
  const color = viewer.avatarColor ?? hashAvatarColor(viewer.displayName);

  return (
    <>
      <PageHeader title="Réglages" subtitle="Ton compte, ton thème et ton top 3. Clique sur un bloc pour l'ouvrir." />
      <OpenSectionFromHash />
      <div className="flex flex-col gap-4">
        <Section id="profil" title="Profil" hint="Ton nom, ta couleur et la déconnexion.">
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <span
              className="grid h-14 w-14 place-items-center rounded-full text-[18px] font-extrabold text-[oklch(20%_0.03_0)]"
              style={{ background: color }}
            >
              {initials(viewer.displayName)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{viewer.displayName}</div>
              <div className="truncate text-[13px] text-text-faint">
                {viewer.email}
                {createdAt && ` · membre depuis le ${formatFullDate(createdAt.slice(0, 10))}`}
              </div>
            </div>
            <div className="w-full sm:w-auto">
              <SignOutButton />
            </div>
          </div>
          <ProfileEditForm displayName={viewer.displayName} avatarColor={color} />
        </Section>

        <Section
          id="compte"
          title="Compte"
          defaultOpen={google === "erreur"}
          hint="Lie ton compte Google pour te connecter sans mot de passe. À terme, la connexion par mot de passe sera retirée."
        >
          {google === "erreur" && (
            <p className="mb-4 text-[13px] text-red-400">
              La liaison a échoué — ce compte Google est peut-être déjà lié à un autre membre.
            </p>
          )}
          <GoogleLink linkedEmail={viewer.googleEmail} />
        </Section>

        <Section
          id="theme"
          title="Ton thème"
          hint="Enregistré sur ton compte : chacun voit le sien. Clique pour l'appliquer."
        >
          <ThemePicker current={viewer.theme} />
        </Section>

        <Section
          id="top3"
          title="Mon top 3"
          hint="Tes 3 films et tes 3 séries préférés parmi ce que tu as vu. Visibles par la bande dans Tops."
        >
          <TopPicksEditor entries={entries ?? []} picks={picks ?? []} />
        </Section>

        <Section id="securite" title="Sécurité" hint="Changer ton mot de passe.">
          <PasswordForm />
        </Section>

        {viewer.isAdmin && (
          <Section
            id="admin"
            title="Administration"
            hint="Comptes de la bande, liaisons Google et données TMDB."
          >
            <div className="flex flex-col gap-8">
              {allProfiles && (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2 px-3.5 py-3">
                  <span className="text-[22px] font-extrabold tabular-nums">
                    {linked.length}/{allProfiles.length}
                  </span>
                  <span className="text-[13px] text-text-muted">
                    comptes liés à Google
                    {linked.length === allProfiles.length
                      ? " — tout le monde est prêt, les mots de passe peuvent être retirés."
                      : " — les mots de passe restent actifs tant que tout le monde n'est pas lié."}
                  </span>
                </div>
              )}
              <div>
                <h3 className="font-semibold">Données TMDB des titres</h3>
                <p className="mb-4 mt-1 text-[13px] text-text-faint">
                  Les nouveaux ajouts sont complétés automatiquement. Ces boutons rattrapent les
                  titres plus anciens : catégories (comédie, thriller…) et durées, qui alimentent
                  les heures regardées de la page Stats.
                </p>
                <div className="flex flex-wrap gap-6">
                  <BackfillButton action={backfillGenres} label="Récupérer les catégories" unit="titre" />
                  <BackfillButton action={backfillRuntimes} label="Récupérer les durées" unit="visionnage" />
                </div>
              </div>
              <div>
                <h3 className="font-semibold">Créer un compte</h3>
                <p className="mb-4 mt-1 text-[13px] text-text-faint">
                  Pour un nouveau membre de la bande — il pourra changer son mot de passe ensuite.
                </p>
                <CreateAccountForm />
              </div>
              {allProfiles && allProfiles.length > 0 && (
                <div>
                  <h3 className="font-semibold">Comptes existants</h3>
                  <p className="mb-4 mt-1 text-[13px] text-text-faint">
                    Quelqu&rsquo;un a oublié son mot de passe ? Réinitialise-le ici.
                  </p>
                  <AccountsList profiles={allProfiles} googleLinked={linked} />
                </div>
              )}
            </div>
          </Section>
        )}
      </div>
    </>
  );
}
