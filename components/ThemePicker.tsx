"use client";

import { useState, useTransition } from "react";
import { setTheme } from "@/app/actions/profile";
import { THEMES } from "@/lib/themes";

export function ThemePicker({ current }: { current: string }) {
  const [selected, setSelected] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function choose(id: string) {
    const previous = selected;
    setSelected(id);
    setError(null);
    document.documentElement.setAttribute("data-theme", id);
    startTransition(async () => {
      const result = await setTheme(id);
      if (result.error) {
        setSelected(previous);
        document.documentElement.setAttribute("data-theme", previous);
        setError(result.error);
      }
    });
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {THEMES.map((t) => {
          const active = t.id === selected;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => choose(t.id)}
              aria-pressed={active}
              className={`rounded-[14px] border-2 bg-surface-1 p-2.5 text-left transition-colors ${
                active ? "border-primary" : "border-border hover:border-border-strong"
              }`}
            >
              <span className="mb-2 flex gap-1">
                {[t.bg, t.primary, t.s2].map((c, i) => (
                  <i key={i} className="block h-[26px] flex-1 rounded-md" style={{ background: `oklch(${c})` }} />
                ))}
              </span>
              <span className="block text-[13px] font-semibold">{t.name}</span>
              <span className="block text-[11px] text-text-faint">
                {t.scheme === "dark" ? "Sombre" : "Clair"}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 min-h-[18px] text-[12px] text-text-faint">
        {error ? <span className="text-red-400">{error}</span> : isPending ? "Enregistrement…" : null}
      </p>
    </div>
  );
}
