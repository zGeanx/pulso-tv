import { Link } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChannelLogo } from "@/components/channel-logo";
import { MatchRow } from "@/components/match-cards";
import type { useGlobalSearch } from "@/hooks/use-catalog";
import { useDrag } from "@/hooks/use-drag";
import { channelName, programLine } from "@/lib/guide";
import { EASE_DRAWER, project, reducedMotion, rubberband } from "@/lib/motion";

const SUGGESTIONS = ["SporTV", "ESPN", "Premiere", "CazéTV", "Brasileirão", "Flamengo"];

/** <dialog> nativo: foco preso, Esc e camada superior vêm do navegador. */
export function SearchDialog({ search }: { search: ReturnType<typeof useGlobalSearch> }) {
  const { open, instant, close, query, setQuery, active, channels, events } = search;
  const ref = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) {
      setLeaving(false);
      dialog.style.transform = "";
      dialog.style.removeProperty("--from");
    }
  }, [open]);
  /** Esc fecha na hora, pelo navegador; botão, fundo e arrasto esperam a folha sair. */
  const dismiss = () => (instant ? close() : setLeaving(true));

  useDrag(top, {
    axis: "y",
    enabled: open,
    onMove: (offset) => {
      const dialog = ref.current;
      if (!dialog) return;
      const shift = offset > 0 ? offset : rubberband(offset, 120);
      dialog.style.transform = `translateY(${shift}px)`;
    },
    onEnd: (offset, velocity) => {
      const dialog = ref.current;
      if (!dialog) return;
      if (velocity >= 0 && project(offset, velocity) > dialog.clientHeight * 0.25) {
        dialog.style.setProperty("--from", `${offset}px`);
        setLeaving(true);
        return;
      }
      const start = dialog.style.transform;
      dialog.style.transform = "";
      dialog.animate([{ transform: start }, { transform: "none" }], {
        duration: reducedMotion() ? 1 : 320,
        easing: EASE_DRAWER,
      });
    },
  });
  return (
    <dialog
      ref={ref}
      aria-label="Busca"
      className="sheet"
      data-instant={instant || undefined}
      data-leaving={leaving || undefined}
      onAnimationEnd={(event) => leaving && event.target === event.currentTarget && close()}
      onClose={close}
      onClick={(event) => event.target === event.currentTarget && dismiss()}
    >
      {open && (
        <>
          <div
            ref={top}
            className="sheet-top sticky top-0 z-10 flex items-center gap-3 border-b bg-card px-4 max-md:pt-3"
          >
            <Search className="size-5 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Time, campeonato ou canal"
              aria-label="Buscar time, campeonato ou canal"
              className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              onClick={dismiss}
              aria-label="Fechar busca"
              className="press grid size-11 place-items-center rounded-lg hover:bg-muted"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="p-4">
            {!active && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="press h-11 rounded-lg bg-muted px-4 text-[15px]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
            {active && channels.length + events.length === 0 && (
              <p className="py-10 text-center text-secondary">
                Nada com “{query}”. Tente o nome do time, do campeonato ou do canal.
              </p>
            )}
            {events.length > 0 && (
              <div className="-mx-2 mb-4">
                <h2 className="px-2 pb-1 text-sm font-medium text-muted-foreground">Jogos</h2>
                {events.map((event) => (
                  <MatchRow key={event.id} event={event} showDay />
                ))}
              </div>
            )}
            {channels.length > 0 && (
              <div className="-mx-2">
                <h2 className="px-2 pb-1 text-sm font-medium text-muted-foreground">Canais</h2>
                {channels.map((channel) => (
                  <Link
                    key={channel.id}
                    to="/canal/$channelId"
                    params={{ channelId: channel.id }}
                    className="row press flex items-center gap-4 rounded-xl p-2"
                  >
                    <ChannelLogo channel={channel} className="h-11 w-[104px]" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{channelName(channel)}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {programLine(channel, Date.now())}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
