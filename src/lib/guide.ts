import { fold } from "@/lib/agenda-rank";
import {
  eventChannelNames,
  formatAgendaDay,
  formatEventDay,
  formatEventRelative,
  formatEventTime,
  getEventEffectiveStatus,
  type ApiChannel,
  type ApiSportEvent,
  type ApiSportStatus,
} from "@/lib/api";
import { eventSearchBlob } from "@/lib/merge-catalog";

export interface ProgramNow {
  title: string;
  /** "VT - ..." na grade é reprise, nunca ao vivo. */
  replay: boolean;
  offAir: boolean;
  start: number;
  end: number;
  /** 0 a 1 */
  progress: number;
  image: string | null;
  description: string | null;
  next: { title: string; start: number | null; replay: boolean } | null;
}

function cleanTitle(title: string) {
  const replay = /^\s*vt\s*[-–:]/i.test(title);
  return { title: title.replace(/^\s*vt\s*[-–:]\s*/i, ""), replay };
}

/** Programa no ar. Se o atual já acabou e o próximo começou, o próximo assume. */
export function programNow(channel: ApiChannel, nowMs: number): ProgramNow | null {
  const now = nowMs / 1000;
  const current = channel.epg?.current ?? null;
  const next = channel.epg?.next ?? null;
  const rolled =
    current != null &&
    current.end_time <= now &&
    next?.start_time != null &&
    next.end_time != null &&
    next.start_time <= now;
  const show = rolled ? next : current;
  if (!show?.title || show.start_time == null || show.end_time == null) return null;
  const span = show.end_time - show.start_time;
  const following = rolled ? null : next;
  return {
    ...cleanTitle(show.title),
    offAir: /fora do ar/i.test(show.title),
    start: show.start_time,
    end: show.end_time,
    progress: span > 0 ? Math.min(1, Math.max(0, (now - show.start_time) / span)) : 0,
    image: show.image ?? null,
    description:
      show.description && !/sinopse n[ãa]o dispon/i.test(show.description)
        ? show.description
        : null,
    next: following?.title
      ? { ...cleanTitle(following.title), start: following.start_time ?? null }
      : null,
  };
}

export function programLine(channel: ApiChannel, nowMs: number): string {
  const program = programNow(channel, nowMs);
  if (!program) return "Sem programação informada";
  if (program.offAir) return "Fora do ar";
  return program.replay ? `Reprise: ${program.title}` : program.title;
}

export function clock(unixSeconds: number): string {
  return formatEventTime({ start_timestamp: unixSeconds });
}

/** Mesmo nome que a agenda usa: "Sportv 2" vira "SporTV 2", "Caze TV" vira "CazéTV". */
export function channelName(channel: Pick<ApiChannel, "name">): string {
  const embed = { provider: channel.name, quality: "", embed_url: "" };
  return eventChannelNames({ embeds: [embed] })[0] ?? channel.name;
}

export function channelNumber(channel: Pick<ApiChannel, "name">): number {
  return Number(/\s(\d+)$/.exec(channel.name)?.[1] ?? 1);
}

const BRAND_ORDER = ["espn", "sportv", "premiere", "caze", "combate", "tnt", "band", "paramount"];

function brandRank(name: string): number {
  const index = BRAND_ORDER.findIndex((brand) => name.toLowerCase().startsWith(brand));
  return index < 0 ? BRAND_ORDER.length : index;
}

/** Canais de esporte em ordem de zapping: ESPN, ESPN 2, SporTV... */
export function sportsChannels(channels: ApiChannel[]): ApiChannel[] {
  return channels
    .filter((channel) => channel.category === "Esportes" && channel.embeds.length > 0)
    .sort(
      (a, b) =>
        brandRank(a.name) - brandRank(b.name) ||
        a.name.localeCompare(b.name, "pt-BR", { numeric: true }),
    );
}

export interface Brand {
  key: string;
  name: string;
  channels: ApiChannel[];
}

/** "ESPN", "ESPN 2", "ESPN 3" viram uma marca só, na ordem em que a primeira aparece. */
export function groupBrands(channels: ApiChannel[]): Brand[] {
  const brands = new Map<string, Brand>();
  for (const channel of channels) {
    const name = channelName(channel).replace(/\s+\d+$/, "");
    const key = `${channel.category}/${name}`;
    const brand = brands.get(key);
    if (brand) brand.channels.push(channel);
    else brands.set(key, { key, name, channels: [channel] });
  }
  for (const brand of brands.values()) {
    brand.channels.sort((a, b) => channelNumber(a) - channelNumber(b));
  }
  return [...brands.values()];
}

/** Sem acento nem espaço, para "cazetv" achar "Caze TV" e "sao paulo" achar "São Paulo". */
function searchKey(value: string): string {
  return fold(value).replace(/\s+/g, "");
}

/** Nome primeiro, depois categoria e programação, por fim a descrição do canal. */
export function searchChannels(channels: ApiChannel[], query: string): ApiChannel[] {
  const needle = searchKey(query);
  if (!needle) return channels;
  const rank = (channel: ApiChannel) => {
    const { name, category, description, epg } = channel;
    if (searchKey(`${name} ${channelName(channel)}`).includes(needle)) return 0;
    const guide = `${category} ${epg?.current?.title ?? ""} ${epg?.next?.title ?? ""}`;
    if (searchKey(guide).includes(needle)) return 1;
    return searchKey(description ?? "").includes(needle) ? 2 : 3;
  };
  return channels
    .map((channel) => ({ channel, rank: rank(channel) }))
    .filter((item) => item.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.channel);
}

export function searchEvents(events: ApiSportEvent[], query: string): ApiSportEvent[] {
  const needle = searchKey(query);
  return needle
    ? events.filter((event) => searchKey(eventSearchBlob(event)).includes(needle))
    : events;
}

export interface DayGroup {
  day: string;
  events: ApiSportEvent[];
}

export function groupByDay(events: ApiSportEvent[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const event of events) {
    const day = formatAgendaDay(event);
    const last = groups.at(-1);
    if (last?.day === day) last.events.push(event);
    else groups.push({ day, events: [event] });
  }
  return groups;
}

export interface EventWhen {
  status: ApiSportStatus;
  time: string;
  /** Hoje, Amanhã, sáb., 26/12 */
  day: string;
  /** "começou há 34 min", "em 25 min" ou null */
  relative: string | null;
}

export function eventWhen(event: ApiSportEvent, nowMs: number): EventWhen {
  return {
    status: getEventEffectiveStatus(event, nowMs / 1000),
    time: formatEventTime(event),
    day: formatEventDay(event, nowMs) ?? "",
    relative: formatEventRelative(event, nowMs),
  };
}
