"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_TABS, SETTINGS, activeNavHref } from "@/lib/nav";
import { initials, avatarColor as hashAvatarColor } from "@/lib/avatar-color";
import { CloseIcon, GearIcon, LogInIcon, LogoIcon, MenuIcon } from "./icons";
import { squareButton } from "./ui";

export function TopNav({
  displayName,
  avatarColor,
  actions,
}: {
  displayName: string | null;
  avatarColor: string | null;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = activeNavHref(pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const avatar = displayName && (
    <span
      className="grid h-[30px] w-[30px] flex-shrink-0 place-items-center rounded-full text-[13px] font-bold text-[oklch(20%_0.03_0)]"
      style={{ background: avatarColor ?? hashAvatarColor(displayName) }}
    >
      {initials(displayName)}
    </span>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-4 px-6">
        <Link
          href="/"
          className="flex flex-shrink-0 items-center gap-2.5 text-[17px] font-extrabold tracking-tight"
        >
          <span className="grid h-[26px] w-[26px] place-items-center rounded-lg bg-primary text-primary-fg">
            <LogoIcon className="h-[15px] w-[15px]" />
          </span>
          LetterFox
        </Link>

        <nav className="no-scrollbar hidden flex-1 gap-1 overflow-x-auto lg:flex">
          {NAV_TABS.map((tab) => {
            const isActive = active === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`whitespace-nowrap rounded-full border px-3.5 py-[7px] text-[14px] font-medium transition-colors ${
                  isActive
                    ? "border-border bg-surface-2 text-text"
                    : "border-transparent text-text-muted hover:bg-surface-2 hover:text-text"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden flex-shrink-0 items-center gap-2 lg:flex">
          {actions}
          {displayName ? (
            <span className="flex items-center gap-2 pl-1">
              {avatar}
              <span className="max-w-[120px] truncate text-[14px] font-semibold">
                {displayName}
              </span>
            </span>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 rounded-[10px] bg-primary px-3 py-2 text-[13.5px] font-semibold text-primary-fg"
            >
              <LogInIcon className="h-4 w-4" />
              Se connecter
            </Link>
          )}
          {displayName && (
            <Link
              href={SETTINGS.href}
              aria-label="Réglages"
              title="Réglages"
              className={`${squareButton} ${active === SETTINGS.href ? "border-primary text-text" : ""}`}
            >
              <GearIcon className="h-4 w-4" />
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className={`${squareButton} ml-auto h-10 w-10 lg:hidden`}
        >
          {menuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <>
          <div
            className="absolute inset-x-0 top-16 z-30 h-[100dvh] bg-black/40 lg:hidden"
            onClick={() => setMenuOpen(false)}
            aria-hidden
          />
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-16 z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-bg px-4 pb-5 pt-3 shadow-xl lg:hidden"
          >
            {displayName ? (
              <div className="mb-2 flex items-center justify-between gap-3 px-2 py-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  {avatar}
                  <span className="truncate text-[15px] font-semibold">{displayName}</span>
                </span>
                {actions}
              </div>
            ) : null}

            <nav className="flex flex-col gap-1">
              {NAV_TABS.map((tab) => {
                const isActive = active === tab.href;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-[12px] px-3 py-3 text-[16px] font-medium transition-colors ${
                      isActive ? "bg-surface-2 text-text" : "text-text-muted hover:bg-surface-2 hover:text-text"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-2 border-t border-border pt-2">
              {displayName ? (
                <Link
                  href={SETTINGS.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active === SETTINGS.href ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-[12px] px-3 py-3 text-[16px] font-medium transition-colors ${
                    active === SETTINGS.href
                      ? "bg-surface-2 text-text"
                      : "text-text-muted hover:bg-surface-2 hover:text-text"
                  }`}
                >
                  <GearIcon className="h-[18px] w-[18px]" />
                  Réglages
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-3 text-[16px] font-semibold text-primary"
                >
                  <LogInIcon className="h-[18px] w-[18px]" />
                  Se connecter
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
