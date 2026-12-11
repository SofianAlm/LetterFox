"use client";

import { useState, useTransition } from "react";
import { deleteEntry } from "@/app/actions/watch-entries";
import { EditEntryModal } from "./EditEntryModal";
import { PencilIcon, TrashIcon } from "./icons";
import { squareButton } from "./ui";
import type { FeedEntry } from "@/lib/feed";

export function EntryActions({
  entry,
  currentUserId,
  isAdmin = false,
  path,
}: {
  entry: FeedEntry;
  currentUserId: string;
  isAdmin?: boolean;
  path: string;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (entry.user_id !== currentUserId && !isAdmin) return null;

  return (
    <>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Modifier cet avis"
          className={squareButton}
        >
          <PencilIcon className="h-3.5 w-3.5" />
        </button>
        {confirming ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                await deleteEntry(entry.id, path);
                setConfirming(false);
              })
            }
            className="inline-flex h-8 items-center rounded-[10px] border border-red-400/40 bg-red-400/10 px-2.5 text-[12px] font-bold text-red-400 disabled:opacity-60"
          >
            {isPending ? "…" : "Confirmer"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            onBlur={() => setConfirming(false)}
            aria-label="Supprimer cet avis"
            className={squareButton.replace("hover:text-text", "hover:text-red-400")}
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {editing && <EditEntryModal entry={entry} onClose={() => setEditing(false)} />}
    </>
  );
}
