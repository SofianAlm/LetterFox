"use client";

import { Modal } from "./Modal";
import { FilmIcon, LayersIcon, TvIcon } from "./icons";

export type AddChoice = "film" | "chain" | "series";

const CHOICES: { value: AddChoice; label: string; hint: string; Icon: typeof FilmIcon }[] = [
  { value: "film", label: "Un film", hint: "Ajouter un seul film", Icon: FilmIcon },
  {
    value: "chain",
    label: "Chaîne de films",
    hint: "Plusieurs films à la fois — saga ou films sans rapport",
    Icon: LayersIcon,
  },
  { value: "series", label: "Une série", hint: "Une saison entière ou un épisode", Icon: TvIcon },
];

export function AddChoiceModal({
  onClose,
  onChoose,
}: {
  onClose: () => void;
  onChoose: (choice: AddChoice) => void;
}) {
  return (
    <Modal title="Ajouter un visionnage" onClose={onClose} width={440}>
      <div className="flex flex-col gap-3 p-6">
        {CHOICES.map(({ value, label, hint, Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => onChoose(value)}
            className="flex items-center gap-3.5 rounded-[14px] border border-border bg-surface-2 p-4 text-left transition-colors hover:border-primary"
          >
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-[14.5px] font-semibold">{label}</span>
              <span className="block text-xs text-text-faint">{hint}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
