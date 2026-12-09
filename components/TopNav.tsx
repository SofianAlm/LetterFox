"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_TABS, SETTINGS, activeNavHref } from "@/lib/nav";
import { initials, avatarColor as hashAvatarColor } from "@/lib/avatar-color";
import { GearIcon, LogInIcon, LogoIcon } from "./icons";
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

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-4 gap-y-2.5 px-6 pb-2.5 pt-3 md:h-16 md:flex-nowrap md:py-0">
        <Link
          href="/"
          className="flex flex-shrink-0 items-center gap-2.5 text-[17px] font-extrabold tracking-tight"
        >
          <span className="grid h-[26px] w-[26px] place-items-center rounded-lg bg-primary text-primary-fg">
            <LogoIcon className="h-[15px] w-[15px]" />
          </span>
          LetterFox
        </Link>

        <nav className="no-scrollbar order-last -mx-6 flex w-[calc(100%+3rem)] gap-1 overflow-x-auto px-6 md:order-none md:mx-0 md:w-auto md:flex-1 md:px-0">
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

        <div className="ml-auto flex flex-shrink-0 items-center gap-2">
          {actions}
          {displayName ? (
            <span className="flex items-center gap-2 pl-1">
              <span
                className="grid h-[30px] w-[30px] place-items-center rounded-full text-[13px] font-bold text-[oklch(20%_0.03_0)]"
                style={{ background: avatarColor ?? hashAvatarColor(displayName) }}
              >
                {initials(displayName)}
              </span>
              <span className="hidden max-w-[120px] truncate text-[14px] font-semibold lg:inline">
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
      </div>
    </header>
  );
}
