import Link from "next/link";
import { formatRating } from "@/lib/ratings";
import { ChevronDownIcon } from "./icons";

export const card = "rounded-[18px] border border-border bg-surface-1 p-[18px]";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 min-h-10 rounded-[14px] bg-primary px-4 py-2 text-[14px] font-semibold text-primary-fg transition-opacity hover:opacity-90 disabled:opacity-60";

export const ghostButton =
  "inline-flex items-center justify-center gap-2 min-h-10 rounded-[14px] border border-border bg-surface-1 px-4 py-2 text-[14px] font-semibold text-text transition-colors hover:bg-surface-2 disabled:opacity-60";

export const squareButton =
  "grid h-8 w-8 flex-shrink-0 place-items-center rounded-[10px] border border-border bg-surface-2 text-text-muted transition-colors hover:bg-surface-3 hover:text-text disabled:opacity-60";

export const inputBase =
  "rounded-[10px] border border-border-strong bg-surface-1 px-3 py-2 text-[14px] text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-ring";

/** Every control in a filter bar is 40px tall, so they line up. */
export const control = `${inputBase} h-10`;

/** Button sitting in a filter bar next to selects and segmented controls. */
export const toolbarButton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-border-strong bg-surface-1 px-3.5 text-[14px] font-semibold text-text transition-colors hover:bg-surface-2 disabled:opacity-60";

/** Square icon-only button of the same height as the other filter controls. */
export const toolbarIconButton =
  "inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[10px] border border-border-strong bg-surface-1 text-text transition-colors hover:bg-surface-2 disabled:opacity-60";

/** Native select with the site's own chevron, so every dropdown looks the same. */
export function Select({
  className = "",
  wrapperClassName = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select {...props} className={`${control} w-full cursor-pointer appearance-none pr-9 ${className}`} />
      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
    </div>
  );
}

export function chipClass(active: boolean) {
  return `inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] transition-colors ${
    active
      ? "border-transparent bg-primary font-semibold text-primary-fg"
      : "border-border text-text-muted hover:border-border-strong hover:text-text"
  }`;
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[36px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-[15px] text-text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export type SegmentedItem<T extends string> = {
  value: T;
  label: string;
  count?: number;
  href?: string;
};

export function Segmented<T extends string>({
  items,
  value,
  onChange,
}: {
  items: SegmentedItem<T>[];
  value: T;
  onChange?: (value: T) => void;
}) {
  return (
    <div className="no-scrollbar inline-flex h-10 max-w-full overflow-x-auto rounded-full border border-border bg-surface-2 p-[3px]">
      {items.map((item) => {
        const active = item.value === value;
        const className = `flex items-center whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-medium transition-colors ${
          active ? "bg-surface-1 text-text shadow-[0_1px_2px_rgba(0,0,0,0.25)]" : "text-text-muted hover:text-text"
        }`;
        const content = (
          <>
            {item.label}
            {item.count !== undefined && (
              <span className="ml-1.5 text-[12px] text-text-faint tabular-nums">{item.count}</span>
            )}
          </>
        );
        return item.href ? (
          <Link key={item.value} href={item.href} className={className}>
            {content}
          </Link>
        ) : (
          <button
            key={item.value}
            type="button"
            onClick={onChange ? () => onChange(item.value) : undefined}
            className={className}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[18px] border-[1.5px] border-dashed border-border-strong px-6 py-9 text-center text-text-muted">
      <p>{children}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function RatingPill({ rating }: { rating: number | null }) {
  return (
    <span className="inline-flex h-8 flex-shrink-0 items-center gap-1 rounded-[10px] border border-border bg-surface-2 px-2.5 text-[13px] font-bold text-primary tabular-nums">
      {formatRating(rating)}
      <span className="font-medium text-text-faint">/10</span>
    </span>
  );
}
