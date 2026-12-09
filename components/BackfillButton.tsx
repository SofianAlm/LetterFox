"use client";

import { useState, useTransition } from "react";
import type { BackfillGenresState } from "@/app/actions/admin";
import { primaryButton } from "./ui";

export function BackfillButton({
  action,
  label,
  unit,
}: {
  action: () => Promise<BackfillGenresState>;
  label: string;
  unit: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<BackfillGenresState | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={isPending}
        onClick={() => startTransition(async () => setResult(await action()))}
        className={primaryButton}
      >
        {isPending ? "Récupération en cours…" : result?.remaining ? "Continuer" : label}
      </button>
      {result?.error && <p className="mt-3 text-sm text-red-400">{result.error}</p>}
      {result && !result.error && (
        <p className="mt-3 text-sm text-text-muted">
          {result.updated} {unit}
          {(result.updated ?? 0) > 1 ? "s" : ""} mis à jour
          {result.remaining ? ` — encore ${result.remaining} à traiter, relance le bouton.` : "."}
        </p>
      )}
    </div>
  );
}
