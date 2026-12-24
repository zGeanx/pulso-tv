import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, House, Search, Tv } from "lucide-react";
import type { ReactNode } from "react";
import { ActivePill } from "@/components/active-pill";
import { Logo } from "@/components/logo";
import { SearchDialog } from "@/components/search-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { useGlobalSearch } from "@/hooks/use-catalog";
import { markMorph } from "@/lib/page-transition";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Início", icon: House, active: /^\/$/ },
  { to: "/agenda", label: "Agenda", icon: CalendarDays, active: /^\/(agenda|evento)/ },
  { to: "/canais", label: "Canais", icon: Tv, active: /^\/cana(is|l)/ },
] as const;

const headButton =
  "press flex h-11 min-w-11 items-center justify-center gap-2.5 rounded-lg px-3 text-[15px] font-medium text-foreground/85 hover:bg-foreground/10";
const tabButton =
  "press flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground aria-[current=page]:text-foreground";

export function PulsoShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const search = useGlobalSearch();
  const active = NAV.findIndex((item) => item.active.test(pathname));
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip pb-[var(--tabs-h)]">
      <header className="head" data-watch={/^\/(canal|evento)\//.test(pathname)}>
        <div className="wrap flex h-full items-center">
          <Link
            to="/"
            className="logo press flex items-center gap-2.5"
            aria-label="Pulso TV, início"
          >
            <Logo className="size-8" />
            <span className="wide text-lg font-semibold">Pulso TV</span>
          </Link>
          <nav
            className="pill-group relative ml-8 hidden gap-1 lg:flex"
            aria-label="Navegação principal"
          >
            <ActivePill on={active} className="bg-foreground/12" />
            {NAV.map(({ to, label }, index) => (
              <Link
                key={to}
                to={to}
                aria-current={index === active ? "page" : undefined}
                className="press relative rounded-lg px-3.5 py-2 text-[15px] font-medium text-foreground/75 hover:text-foreground aria-[current=page]:bg-foreground/12 aria-[current=page]:text-foreground"
              >
                {label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => search.show()}
            aria-label="Buscar"
            className={cn(headButton, "ml-auto hidden lg:flex")}
          >
            <Search className="size-5" />
            Buscar
            <kbd className="rounded border border-foreground/25 px-1.5 font-sans text-xs leading-5 text-foreground/70">
              /
            </kbd>
          </button>
          <ThemeToggle className={cn(headButton, "-mr-3 ml-auto lg:ml-1")} />
        </div>
      </header>

      <main className="flex-1" onClickCapture={markMorph}>
        {children}
      </main>

      <footer className="wrap mt-20 flex flex-col gap-4 border-t py-8 text-[13px] text-muted-foreground sm:flex-row sm:justify-between">
        <p className="max-w-[62ch] leading-relaxed">
          A Pulso TV não hospeda nem armazena conteúdos. Os links são encontrados publicamente na
          internet e apenas incorporamos conteúdos hospedados por terceiros.
        </p>
        <Link to="/disney" className="shrink-0 py-1 hover:text-foreground">
          Disney+ em manutenção
        </Link>
      </footer>

      <nav
        aria-label="Navegação mobile"
        className="tabs fixed inset-x-0 bottom-0 z-40 flex h-[var(--tabs-h)] border-t bg-background/92 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl lg:hidden"
      >
        {active >= 0 && (
          <span
            aria-hidden
            className="tabs-mark"
            style={{ transform: `translateX(${active * 100}%)` }}
          />
        )}
        {NAV.map(({ to, label, icon: Icon }, index) => (
          <Link
            key={to}
            to={to}
            aria-current={index === active ? "page" : undefined}
            className={tabButton}
          >
            <Icon className="size-[22px]" strokeWidth={index === active ? 2.3 : 1.7} />
            {label}
          </Link>
        ))}
        <button type="button" onClick={() => search.show()} className={tabButton}>
          <Search className="size-[22px]" strokeWidth={1.7} />
          Buscar
        </button>
      </nav>

      <SearchDialog search={search} />
    </div>
  );
}
