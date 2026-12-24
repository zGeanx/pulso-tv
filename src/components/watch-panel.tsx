import { Link, useMatches, useParams } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ActivePill } from "@/components/active-pill";
import { ChannelLogo } from "@/components/channel-logo";
import { Bone, Empty, SearchField } from "@/components/pieces";
import { TeamCrest } from "@/components/team-crest";
import { useDesktop, useHome, useNow, useWatchingId } from "@/hooks/use-catalog";
import { eventChannelNames, type ApiChannel, type ApiSportEvent } from "@/lib/api";
import {
  channelName,
  eventWhen,
  groupByDay,
  programLine,
  programNow,
  searchChannels,
  searchEvents,
} from "@/lib/guide";

const TABS = [
  { key: "jogos", label: "Jogos" },
  { key: "canais", label: "Canais" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const rowsIn = (list: HTMLElement | null) =>
  Array.from(list?.querySelectorAll<HTMLAnchorElement>("a[data-row]") ?? []);

/** Esporte primeiro; o resto em seções, da maior para a menor. */
function sections(sports: ApiChannel[], all: ApiChannel[], query: string) {
  const rest = new Map<string, ApiChannel[]>();
  for (const channel of all) {
    if (channel.category === "Esportes") continue;
    rest.set(channel.category, [...(rest.get(channel.category) ?? []), channel]);
  }
  return [["Esportes", sports] as const, ...[...rest].sort((a, b) => b[1].length - a[1].length)]
    .map(([name, list]) => ({ name, list: searchChannels(list, query) }))
    .filter(({ list }) => list.length > 0);
}

function Group({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="z-10 flex items-baseline justify-between bg-background px-2.5 pb-1.5 pt-4 text-[13px] font-medium text-muted-foreground lg:sticky lg:top-0 lg:pt-3">
      <span className="first-letter:uppercase">{title}</span>
      <span className="tabular-nums">{count}</span>
    </h2>
  );
}

interface RowProps {
  now: number;
  current: boolean;
  /** No desktop o vídeo novo volta à vista; no celular ele já está preso no topo. */
  resetScroll: boolean;
}

function GameRow({ event, now, current, resetScroll }: RowProps & { event: ApiSportEvent }) {
  const when = eventWhen(event, now);
  const [channel, ...more] = eventChannelNames(event);
  return (
    <Link
      to="/evento/$eventId"
      params={{ eventId: event.id }}
      resetScroll={resetScroll}
      data-row
      data-current={current}
      aria-current={current ? "true" : undefined}
      className="watch-row press grid-cols-[52px_36px_minmax(0,1fr)_minmax(0,72px)]"
    >
      <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
        {when.status === "live" && (
          <>
            <i className="-mr-0.5 size-1.5 shrink-0 rounded-full bg-live" />
            <span className="sr-only">Ao vivo, </span>
          </>
        )}
        {when.time}
      </span>
      {event.teams ? (
        <span className="relative size-9" aria-hidden>
          <TeamCrest team={event.teams.home} className="absolute left-0 top-0 size-6" />
          <TeamCrest team={event.teams.away} className="absolute bottom-0 right-0 size-6" />
        </span>
      ) : (
        <span className="grid size-9 place-items-center rounded-md bg-muted text-muted-foreground">
          <Trophy className="size-4" />
        </span>
      )}
      <span className="text-sm font-medium leading-[18px]">
        {event.teams ? (
          <>
            <span className="block truncate">{event.teams.home.name}</span>
            <span className="block truncate">{event.teams.away.name}</span>
          </>
        ) : (
          <span className="line-clamp-2">{event.title}</span>
        )}
      </span>
      <span className="truncate text-right text-xs text-muted-foreground">
        {channel}
        {more.length > 0 && ` +${more.length}`}
      </span>
    </Link>
  );
}

function ChannelRow({ channel, now, current, resetScroll }: RowProps & { channel: ApiChannel }) {
  const program = programNow(channel, now);
  return (
    <Link
      to="/canal/$channelId"
      params={{ channelId: channel.id }}
      resetScroll={resetScroll}
      data-row
      data-current={current}
      aria-current={current ? "true" : undefined}
      className="watch-row press grid-cols-[60px_minmax(0,1fr)]"
    >
      <ChannelLogo channel={channel} className="h-9 w-[60px] rounded-md p-1" />
      <span className="min-w-0 leading-[18px]">
        <span className="block truncate text-sm font-medium">{channelName(channel)}</span>
        <span className="block truncate text-[13px] text-muted-foreground">
          {programLine(channel, now)}
        </span>
        {program && !program.offAir && (
          <span className="mt-1 block h-0.5 rounded-full bg-foreground/15">
            <span
              className="block h-full origin-left rounded-full bg-secondary"
              style={{ transform: `scaleX(${program.progress})` }}
            />
          </span>
        )}
      </span>
    </Link>
  );
}

/**
 * Lista de jogos e canais ao lado do vídeo. Vive no layout de /canal e /evento, então filtro, aba
 * e rolagem continuam onde estavam ao trocar o que está passando.
 */
export function WatchPanel() {
  const home = useHome();
  const now = useNow();
  const desktop = useDesktop();
  const params = useParams({ strict: false }) as { eventId?: string; channelId?: string };
  // Muda no mesmo commit em que a página é trocada; o pathname do location muda antes.
  const page = useMatches({ select: (matches) => matches.at(-1)?.pathname });
  const [picked, setPicked] = useState<Tab | null>(null);
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ row: Element; top: number | null } | null>(null);

  const total = home.live.length + home.upcoming.length;
  const tab: Tab =
    picked ?? (params.channelId || (!home.loading && total === 0) ? "canais" : "jogos");
  const current = useWatchingId(params);
  const live = searchEvents(home.live, query);
  const days = groupByDay(searchEvents(home.upcoming, query));
  const groups = tab === "canais" ? sections(home.sports, home.channels, query) : [];
  const nothing = tab === "jogos" ? live.length + days.length === 0 : groups.length === 0;
  const loading = tab === "jogos" ? home.loading : home.loadingChannels;

  // No desktop a linha atual aparece mesmo quando se chega por busca, endereço ou zapping.
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector("[data-current=true]");
    if (!desktop || !box || !row) return;
    const [outer, inner] = [box.getBoundingClientRect(), row.getBoundingClientRect()];
    if (inner.top < outer.top + 40) box.scrollTop += inner.top - outer.top - 40;
    else if (inner.bottom > outer.bottom) box.scrollTop += inner.bottom - outer.bottom + 8;
  }, [current, tab, loading, desktop]);

  // Um só ponto de Tab na lista; as setas andam entre as linhas.
  useEffect(() => {
    const rows = rowsIn(list.current);
    const active =
      rows.find((row) => row === document.activeElement) ??
      rows.find((row) => row.dataset["current"] === "true") ??
      rows[0];
    for (const row of rows) row.tabIndex = row === active ? 0 : -1;
  });

  // Celular: a altura acima da lista muda com o jogo; a linha tocada continua sob o dedo.
  useLayoutEffect(() => {
    const kept = anchor.current;
    anchor.current = null;
    if (!kept) return;
    if (kept.top === null) {
      // Ainda no topo: o cabeçalho sai, o vídeo encosta e sobra lista.
      const start = document.querySelector(".head")?.getBoundingClientRect().bottom ?? 0;
      if (start > 0) window.scrollBy(0, start);
    } else if (kept.row.isConnected) {
      window.scrollBy(0, kept.row.getBoundingClientRect().top - kept.top);
    }
  }, [page]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const rows = rowsIn(list.current);
    const at = rows.indexOf(event.target as HTMLAnchorElement);
    const to =
      event.key === "ArrowDown"
        ? at + 1
        : event.key === "ArrowUp" && at >= 0
          ? at - 1
          : event.key === "Home" && at >= 0
            ? 0
            : event.key === "End" && at >= 0
              ? rows.length - 1
              : null;
    if (to === null) return;
    event.preventDefault();
    if (to < 0) list.current?.parentElement?.querySelector("input")?.focus();
    else rows[Math.min(to, rows.length - 1)]?.focus();
  }

  const row = { now, resetScroll: desktop };
  return (
    <aside className="watch-panel" aria-label="Jogos e canais">
      <div className="watch-tabs px-4 pb-2 pt-3 lg:px-3">
        <div
          className="pill-group relative grid grid-cols-2 gap-1 rounded-xl bg-card p-1"
          role="group"
        >
          <ActivePill on={tab} className="bg-muted" />
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={(event) => {
                setPicked(key);
                setQuery("");
                list.current?.scrollTo(0, 0);
                // No celular quem rola é a página: a nova lista começa logo abaixo do vídeo.
                const tabs = event.currentTarget.closest(".watch-tabs");
                const panel = tabs?.parentElement;
                if (!tabs || !panel || desktop) return;
                const gone =
                  panel.getBoundingClientRect().top - parseFloat(getComputedStyle(tabs).top);
                if (gone < 0) window.scrollBy(0, gone);
              }}
              className="press relative flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium text-secondary aria-pressed:bg-muted aria-pressed:text-foreground lg:h-9"
            >
              {label}
              <span className="text-[13px] tabular-nums text-muted-foreground">
                {key === "jogos" ? total : home.channels.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div
        className="px-4 pb-1 lg:px-3"
        onKeyDown={(event) => {
          if (!(event.target instanceof HTMLInputElement)) return;
          if (event.key === "Enter") rowsIn(list.current)[0]?.click();
          else if (event.key === "ArrowDown") onKeyDown(event);
        }}
      >
        <SearchField
          value={query}
          onChange={setQuery}
          label={tab === "jogos" ? "Filtrar jogos" : "Filtrar canais"}
          className="h-11"
        />
      </div>

      <div
        ref={list}
        className="watch-list px-1.5 pb-3 lg:px-1"
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          if (!event.target.hasAttribute("data-row")) return;
          for (const item of rowsIn(list.current))
            item.tabIndex = item === (event.target as Element) ? 0 : -1;
        }}
        onClick={(event) => {
          const target = (event.target as Element).closest<HTMLAnchorElement>("a[data-row]");
          const frame = document.querySelector(".watch-frame");
          const panel = event.currentTarget.parentElement;
          if (!target || !frame || !panel || desktop) return;
          // Sem troca de página a âncora ficaria sobrando para a próxima.
          if (target.pathname === window.location.pathname) return;
          // A posição só é corrigida quando a lista já passou por baixo do vídeo.
          const under = panel.getBoundingClientRect().top <= frame.getBoundingClientRect().bottom;
          anchor.current = { row: target, top: under ? target.getBoundingClientRect().top : null };
        }}
      >
        {loading ? (
          <div className="grid gap-1.5 p-2.5" aria-busy="true" aria-label="Carregando">
            {Array.from({ length: 8 }, (_, i) => (
              <Bone key={i} className="h-14" />
            ))}
          </div>
        ) : nothing ? (
          <NoRows
            tab={tab}
            query={query}
            failed={tab === "jogos" ? home.gamesFailed : home.channels.length === 0}
            onClear={() => setQuery("")}
            onRetry={home.refetch}
            onChannels={() => setPicked("canais")}
          />
        ) : tab === "jogos" ? (
          <>
            {live.length > 0 && (
              <section>
                <Group title="Ao vivo" count={live.length} />
                {live.map((event) => (
                  <GameRow key={event.id} event={event} current={event.id === current} {...row} />
                ))}
              </section>
            )}
            {days.map(({ day, events }) => (
              <section key={day}>
                <Group title={day} count={events.length} />
                {events.map((event) => (
                  <GameRow key={event.id} event={event} current={event.id === current} {...row} />
                ))}
              </section>
            ))}
          </>
        ) : (
          groups.map(({ name, list: channels }) => (
            <section key={name}>
              <Group title={name} count={channels.length} />
              {channels.map((channel) => (
                <ChannelRow
                  key={channel.id}
                  channel={channel}
                  current={channel.id === current}
                  {...row}
                />
              ))}
            </section>
          ))
        )}
      </div>
    </aside>
  );
}

function NoRows({
  tab,
  query,
  failed,
  onClear,
  onRetry,
  onChannels,
}: {
  tab: Tab;
  query: string;
  failed: boolean;
  onClear: () => void;
  onRetry: () => void;
  onChannels: () => void;
}) {
  const button = (label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="btn press h-11 px-4 text-sm">
      {label}
    </button>
  );
  if (query) {
    return (
      <Empty className="py-12" title="Nada com esse nome" text="Confira o que foi digitado.">
        {button("Limpar filtro", onClear)}
      </Empty>
    );
  }
  if (tab === "canais") {
    return (
      <Empty className="py-12" title="Os canais não carregaram" text="Verifique sua conexão.">
        {button("Tentar de novo", onRetry)}
      </Empty>
    );
  }
  return (
    <Empty
      className="py-12"
      title={failed ? "Os jogos não carregaram" : "Nenhum jogo marcado"}
      text="Os canais de esporte seguem no ar."
    >
      {failed && button("Tentar de novo", onRetry)}
      {button("Ver canais", onChannels)}
    </Empty>
  );
}
