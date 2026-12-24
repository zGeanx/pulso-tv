import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { ActivePill } from "@/components/active-pill";
import { cn } from "@/lib/utils";

/** Ponto vermelho só para jogo que está acontecendo; canal usa "No ar". */
export function Live({
  children = "Ao vivo",
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold",
        className,
      )}
    >
      <i className="live-dot" />
      {children}
    </span>
  );
}

export function Section({
  title,
  more,
  children,
}: {
  title: string;
  more?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="wrap mt-12 lg:mt-16">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="wide text-xl font-semibold first-letter:uppercase lg:text-2xl">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  );
}

export function Empty({
  title,
  text,
  children,
  className,
}: {
  title: string;
  text: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto max-w-md px-4 py-20 text-center", className)}>
      <h1 className="wide text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-secondary">{text}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function Retry({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-primary press">
      Tentar de novo
    </button>
  );
}

export function Bone({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-card", className)} />;
}

export function SearchField({
  value,
  onChange,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
}) {
  return (
    <label className={cn("field", className)}>
      <Search className="size-[18px] shrink-0 text-muted-foreground" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        aria-label={label}
        enterKeyHint="search"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Limpar busca"
          className="press -mr-3 grid size-11 shrink-0 place-items-center"
        >
          <X className="size-4" />
        </button>
      )}
    </label>
  );
}

/** Filtros com contagem, em trilho que rola no celular. */
export function Filters<T extends string | null>({
  items,
  value,
  onPick,
  label,
}: {
  items: { key: T; label: string; count: number }[];
  value: T;
  onPick: (key: T) => void;
  label: string;
}) {
  return (
    <div className="rail pill-group relative [--rest:var(--card)]" role="group" aria-label={label}>
      <ActivePill on={`${value} ${items.length}`} className="pill-over bg-primary" />
      {items.map((item) => (
        <button
          key={item.key ?? "todos"}
          type="button"
          aria-pressed={item.key === value}
          onClick={() => onPick(item.key)}
          className={cn(
            "press flex h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-medium",
            item.key === value
              ? "bg-primary text-primary-foreground"
              : "bg-card text-secondary hover:bg-muted",
          )}
        >
          <span className="relative z-2">{item.label}</span>
          <span className="relative z-2 text-[13px] tabular-nums opacity-70">{item.count}</span>
        </button>
      ))}
    </div>
  );
}
