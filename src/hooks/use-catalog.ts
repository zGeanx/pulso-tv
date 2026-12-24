import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  useChannel,
  useChannelCategories,
  useChannels,
  useSport,
  useSports,
} from "@/hooks/use-api";
import { headlineEvents, isWomensBroadcast } from "@/lib/agenda-rank";
import {
  channelsForEvent,
  decorateChannelsWithEvents,
  eventsForChannel,
  getEventEffectiveStatus,
  pickLiveNow,
  type ApiChannel,
  type ApiSportEvent,
} from "@/lib/api";
import { groupBrands, groupByDay, searchChannels, searchEvents, sportsChannels } from "@/lib/guide";

const NO_EVENTS: ApiSportEvent[] = [];
const NO_CHANNELS: ApiChannel[] = [];

/** Relógio: re-renderiza no intervalo e devolve o horário em ms. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

const DESKTOP = "(min-width: 1024px)";

export function useDesktop(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(DESKTOP);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

/**
 * `settled` fica verdadeiro depois da primeira resposta de todas as fontes. Buscar de novo não
 * volta a ser "carregando": senão, um componente que só aparece fora do carregamento monta, refaz
 * a busca, some e recomeça o ciclo sem parar. `failed` = alguma fonte falhou, então o que falta na
 * lista pode só não ter chegado.
 */
function useSourceState({ isComplete, hasFailure }: { isComplete: boolean; hasFailure: boolean }) {
  const settled = useRef(false);
  const failed = useRef(false);
  if (isComplete) settled.current = true;
  if (hasFailure) failed.current = true;
  else if (isComplete) failed.current = false;
  return { settled: settled.current, failed: failed.current };
}

function useGames() {
  const sports = useSports();
  const { settled, failed } = useSourceState(sports);
  const events = sports.data ?? NO_EVENTS;
  return {
    events,
    settled,
    failed,
    loading: !settled && events.length === 0,
    refetch: () => void sports.refetch(),
  };
}

/** Só jogo que já começou entra como programa atual do canal. */
function useChannelList() {
  const catalog = useChannels();
  const { settled, failed } = useSourceState(catalog);
  const { events } = useGames();
  const live = useMemo(
    () => events.filter((event) => getEventEffectiveStatus(event) === "live"),
    [events],
  );
  const channels = useMemo(
    () => decorateChannelsWithEvents(catalog.data ?? NO_CHANNELS, live),
    [catalog.data, live],
  );
  return {
    channels,
    settled,
    failed,
    loading: !settled && channels.length === 0,
    error: settled && channels.length === 0,
    refetch: () => void catalog.refetch(),
  };
}

/** Na home, transmissão feminina não é destaque: some do palco e o cartão mostra a categoria. */
function withoutWomensTitle(channel: ApiChannel): ApiChannel {
  const current = channel.epg?.current;
  if (!current || !isWomensBroadcast(current.title)) return channel;
  const plain = { ...current, title: channel.category, description: null, image: null };
  return { ...channel, epg: { current: plain, next: null } };
}

export function useHome() {
  const games = useGames();
  const catalog = useChannelList();
  const categories = useCategories(catalog.channels);
  const headline = headlineEvents(games.events);
  const live = headline.filter((event) => getEventEffectiveStatus(event) === "live");
  const upcoming = headline.filter((event) => getEventEffectiveStatus(event) === "upcoming");
  const empty = live.length + upcoming.length === 0;
  return {
    // Uma fonte pode responder vazia antes da outra: "sem jogos" só depois das duas.
    loading: empty && (!games.settled || catalog.loading),
    loadingChannels: catalog.loading,
    error: empty && catalog.error,
    gamesFailed: empty && games.failed,
    refetch: () => {
      games.refetch();
      catalog.refetch();
    },
    /** Do mais relevante para o menos. */
    live,
    /** Em ordem de horário. */
    upcoming,
    /** Canais de esporte no ar, um por marca. */
    onAir: useMemo(
      () =>
        pickLiveNow(
          catalog.channels.filter(({ epg }) => !isWomensBroadcast(epg?.current?.title ?? "")),
          5,
        ),
      [catalog.channels],
    ),
    sports: useMemo(() => sportsChannels(catalog.channels), [catalog.channels]),
    /** Os mesmos canais de esporte, com a regra de destaque da home. */
    sportsCards: useMemo(
      () => sportsChannels(catalog.channels).map(withoutWomensTitle),
      [catalog.channels],
    ),
    channels: catalog.channels,
    liveByChannel: useLiveByChannel(catalog.channels),
    categories,
  };
}

function useCategories(channels: ApiChannel[]) {
  const { data } = useChannelCategories();
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const { category } of channels) counts.set(category, (counts.get(category) ?? 0) + 1);
    return data
      .map(({ name }) => ({ name, count: counts.get(name) ?? 0 }))
      .filter(({ count }) => count > 0)
      .sort(
        (a, b) =>
          Number(b.name === "Esportes") - Number(a.name === "Esportes") || b.count - a.count,
      );
  }, [data, channels]);
}

/** Jogo ao vivo de cada canal, pelo id do canal. */
function useLiveByChannel(channels: ApiChannel[]): Map<string, ApiSportEvent> {
  const { events } = useGames();
  return useMemo(() => {
    const map = new Map<string, ApiSportEvent>();
    for (const event of events) {
      if (getEventEffectiveStatus(event) !== "live") continue;
      for (const channel of channelsForEvent(event, channels)) {
        if (!map.has(channel.id)) map.set(channel.id, event);
      }
    }
    return map;
  }, [events, channels]);
}

export const AGENDA_TABS = [
  { key: "all", label: "Todos" },
  { key: "live", label: "Ao vivo" },
  { key: "upcoming", label: "Próximos" },
  { key: "finished", label: "Encerrados" },
] as const;
export type AgendaTab = (typeof AGENDA_TABS)[number]["key"];

export function useAgenda() {
  const { events, loading, failed, refetch } = useGames();
  const [tab, setTab] = useState<AgendaTab>("all");
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const byTab = useMemo(() => {
    const all = headlineEvents(events);
    const by = (status: string) => all.filter((e) => getEventEffectiveStatus(e) === status);
    const live = by("live");
    const upcoming = by("upcoming");
    return { all: [...live, ...upcoming], live, upcoming, finished: by("finished") };
  }, [events]);
  const list = useMemo(() => searchEvents(byTab[tab], deferred), [byTab, tab, deferred]);
  return {
    tab,
    setTab,
    query,
    setQuery,
    counts: {
      all: byTab.all.length,
      live: byTab.live.length,
      upcoming: byTab.upcoming.length,
      finished: byTab.finished.length,
    } satisfies Record<AgendaTab, number>,
    groups: useMemo(() => groupByDay(list), [list]),
    loading,
    error: failed && events.length === 0,
    refetch,
  };
}

const PAGE = 24;

export function useChannelBrowser() {
  const { channels, loading, error, refetch } = useChannelList();
  const categories = useCategories(channels);
  const navigate = useNavigate();
  const search = useRouterState({ select: (s) => s.location.search as { categoria?: string } });
  const known = categories.some(({ name }) => name === search.categoria);
  const category = search.categoria && (known || loading) ? search.categoria : null;
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const deferred = useDeferredValue(query);
  const brands = useMemo(() => {
    const scope = category ? channels.filter((c) => c.category === category) : channels;
    const sports = sportsChannels(scope);
    const rest = scope
      .filter((c) => !sports.includes(c))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true }));
    return groupBrands(searchChannels([...sports, ...rest], deferred));
  }, [channels, category, deferred]);
  useEffect(() => setLimit(PAGE), [category, deferred]);
  return {
    /** null = todas */
    category,
    setCategory: (name: string | null) =>
      void navigate({
        to: "/canais",
        search: { categoria: name ?? undefined },
        replace: true,
        resetScroll: false,
      }),
    categories,
    total: channels.length,
    query,
    setQuery,
    /** Cortado por marca, para a Premiere não vir pela metade. */
    brands: brands.slice(0, limit),
    hidden: Math.max(0, brands.length - limit),
    live: useLiveByChannel(channels),
    showMore: () => setLimit((value) => value + PAGE),
    loading,
    error,
    refetch,
  };
}

export function useChannelPage(id: string) {
  const base = useChannel(id);
  const { channels, settled, failed, refetch } = useChannelList();
  const { events } = useGames();
  const channel = channels.find((item) => item.id === base.data?.id) ?? base.data;
  useEffect(() => {
    if (channel) document.title = `${channel.name} | Pulso TV`;
  }, [channel]);
  /** Mesma categoria, na ordem do zapping. */
  const siblings = useMemo(() => {
    if (!channel) return [];
    const same = channels.filter((c) => c.category === channel.category && c.embeds.length > 0);
    return channel.category === "Esportes" ? sportsChannels(same) : same;
  }, [channel, channels]);
  return {
    channel,
    loading: base.isLoading && !settled,
    settled,
    failed,
    refetch,
    /** Jogos ao vivo e próximos deste sinal. */
    games: useMemo(
      () => (channel ? eventsForChannel(channel, events).slice(0, 4) : []),
      [channel, events],
    ),
    ...neighbors(siblings, channel?.id),
  };
}

/**
 * Id do que está na página como a lista conhece. O endereço pode trazer o id da outra fonte
 * ("pulso-..."), que some quando os dois cadastros viram um só.
 */
export function useWatchingId({ channelId = "", eventId = "" }): string | undefined {
  const channel = useChannel(channelId).data;
  const event = useSport(eventId).data;
  return event?.id ?? channel?.id;
}

export function useEventPage(id: string) {
  const { data: event, isLoading } = useSport(id);
  const { events, settled, failed, refetch } = useGames();
  const { channels } = useChannelList();
  useEffect(() => {
    if (event) document.title = `${event.title} | Pulso TV`;
  }, [event]);
  // Mesma ordem da lista ao lado: é nela que o zapping anda.
  const order = useMemo(
    () => headlineEvents(events).filter((item) => getEventEffectiveStatus(item) !== "finished"),
    [events],
  );
  return {
    event,
    loading: isLoading && !settled,
    settled,
    failed,
    refetch,
    /** Canais do catálogo que transmitem este jogo. */
    channels: useMemo(() => (event ? channelsForEvent(event, channels) : []), [event, channels]),
    ...neighbors(order, event?.id),
  };
}

function neighbors<T extends { id: string }>(list: T[], id: string | undefined) {
  const index = list.findIndex((item) => item.id === id);
  if (index < 0 || list.length < 2) return { previous: undefined, following: undefined };
  return { previous: list.at(index - 1), following: list[(index + 1) % list.length] };
}

/** Contagem até o apito, "1:04:09" ou "24:09"; null se já começou ou falta mais de um dia. */
export function useCountdown(event: ApiSportEvent | undefined): string | null {
  const now = useNow(1000);
  if (!event) return null;
  const left = Math.floor(event.start_timestamp - now / 1000);
  if (left <= 0 || left > 24 * 3600) return null;
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(left / 3600);
  const rest = `${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

const MAX_RESULTS = 6;

/** Busca global no catálogo já carregado. Ctrl+K ou / abrem, e trocar de página fecha. */
export function useGlobalSearch() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { channels } = useChannelList();
  const { events } = useGames();
  const [open, setOpen] = useState(false);
  // Pelo teclado a busca abre e fecha sem animação: é atalho de quem tem pressa.
  const [instant, setInstant] = useState(false);
  const [query, setQuery] = useState("");
  const active = query.trim().length >= 2;
  const foundChannels = active ? searchChannels(channels, query).slice(0, MAX_RESULTS) : [];
  const foundEvents = active ? searchEvents(events, query).slice(0, MAX_RESULTS) : [];
  useEffect(() => {
    setOpen(false);
    setQuery("");
  }, [pathname]);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing =
        event.target instanceof Element &&
        event.target.closest("input, textarea, [contenteditable]");
      const combo = event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
      if (!combo && (event.key !== "/" || typing || event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setInstant(true);
      setOpen(true);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return {
    open,
    instant,
    show: () => {
      setInstant(false);
      setOpen(true);
    },
    close: () => setOpen(false),
    query,
    setQuery,
    active,
    channels: foundChannels,
    events: foundEvents,
  };
}
