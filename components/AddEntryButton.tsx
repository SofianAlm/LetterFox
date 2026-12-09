"use client";

import { useState } from "react";
import { AddChoiceModal, type AddChoice } from "./AddChoiceModal";
import { AddFilmModal } from "./AddFilmModal";
import { AddFilmChainModal } from "./AddFilmChainModal";
import { AddSeriesModal } from "./AddSeriesModal";
import { PlusIcon } from "./icons";
import { primaryButton } from "./ui";

/** "Ajouter" button: pick film, chain of films or series, then log it. */
export function AddEntryButton({ locations }: { locations: string[] }) {
  const [choosing, setChoosing] = useState(false);
  const [adding, setAdding] = useState<AddChoice | null>(null);
  const close = () => setAdding(null);

  return (
    <>
      <button type="button" onClick={() => setChoosing(true)} className={primaryButton}>
        <PlusIcon className="h-4 w-4" />
        Ajouter
      </button>

      {choosing && (
        <AddChoiceModal
          onClose={() => setChoosing(false)}
          onChoose={(choice) => {
            setChoosing(false);
            setAdding(choice);
          }}
        />
      )}
      {adding === "film" && <AddFilmModal onClose={close} locations={locations} />}
      {adding === "chain" && <AddFilmChainModal onClose={close} locations={locations} />}
      {adding === "series" && <AddSeriesModal onClose={close} locations={locations} />}
    </>
  );
}
