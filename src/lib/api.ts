import { fameScore, headlineEvents } from "@/lib/agenda-rank";
export const REIDOS_ORIGIN = "https://api.reidoscanais.im";
const REIDOS_PROXY_PREFIX = "/api/reidos";
const REIDOS_TIMEOUT_MS = 3500;
function reidosUrl(path: string): string {
  if (typeof window === "undefined") return `${REIDOS_ORIGIN}${path}`;
  return `${REIDOS_PROXY_PREFIX}${path}`;
}
import {
  EVENT_STATUS_ORDER,
  MATCH_DURATION_SECONDS,
  getEventEffectiveStatus,
  isEventFinished,
  type ApiSportStatus,
} from "@/lib/sport-status";
export {
  EVENT_STATUS_ORDER,
  MATCH_DURATION_SECONDS,
  getEventEffectiveStatus,
  isEventFinished,
  type ApiSportStatus,
};
export interface ApiEmbed {
  provider: string;
  quality: string;
  embed_url: string;
  allow?: string;
}
export interface ApiEpgEntry {
  title: string;
  description: string | null;
  formatted_time: string;
  start_time: number;
  end_time: number;
  image: string | null;
}
export interface ApiEpgNextEntry {
  title: string;
  description?: string | null;
  formatted_time: string;
  start_time?: number;
  end_time?: number;
  image?: string | null;
}
export interface ApiEpg {
  current: ApiEpgEntry | null;
  next: ApiEpgNextEntry | null;
}
export interface ApiChannel {
  id: string;
  name: string;
  description: string | null;
  logo_url: string;
  category: string;
  embeds: ApiEmbed[];
  epg: ApiEpg | null;
}
export interface ApiTeam {
  name: string;
  logo: string;
  logos?: string[];
}
export interface ApiSportEvent {
  id: string;
  title: string;
  description: string | null;
  poster: string | null;
  category: string;
  competition: string;
  teams?: {
    home: ApiTeam;
    away: ApiTeam;
  };
  start_time: string;
  start_timestamp: number;
  status: ApiSportStatus;
  popular: boolean;
  embeds: ApiEmbed[];
}
export interface ApiCategory {
  id: number;
  name: string;
}
export interface ApiSearchResult {
  channels: ApiChannel[];
  events: ApiSportEvent[];
}
interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  total?: number;
}
interface ApiSearchResponse {
  success: boolean;
  data: {
    channels: ApiChannel[];
    events: ApiSportEvent[];
  };
}
interface ApiItemResponse<T> {
  success: boolean;
  data: T;
}
async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const timeout = AbortSignal.timeout(REIDOS_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  const res = await fetch(reidosUrl(path), {
    ...init,
    signal,
    headers: {
      Accept: "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${path}`);
  }
  return res.json() as Promise<T>;
}
export async function fetchChannels(): Promise<ApiChannel[]> {
  const res = await apiFetch<ApiListResponse<ApiChannel>>("/channels");
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.flatMap((channel) => {
    const safe = sanitizeChannel(channel);
    return safe ? [safe] : [];
  });
}
export async function fetchChannelCategories(): Promise<ApiCategory[]> {
  const res = await apiFetch<ApiListResponse<ApiCategory>>("/channels/categories");
  return res.data;
}
export async function fetchChannel(id: string): Promise<ApiChannel> {
  const res = await apiFetch<ApiItemResponse<ApiChannel>>(`/channels/${encodeURIComponent(id)}`);
  const channel = sanitizeChannel(res.data);
  if (!channel) throw new Error(`Canal não encontrado: ${id}`);
  return channel;
}
export interface SportsParams {
  status?: ApiSportStatus;
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}
function readText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
export function sanitizeEmbeds(value: unknown): ApiEmbed[] {
  if (!Array.isArray(value)) return [];
  const embeds: ApiEmbed[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<ApiEmbed>;
    const embedUrl = readText(record.embed_url);
    if (!embedUrl) continue;
    const allow = readText(record.allow);
    const embed: ApiEmbed = {
      provider: readText(record.provider) || "Player",
      quality: readText(record.quality),
      embed_url: embedUrl,
    };
    if (allow) embed.allow = allow;
    embeds.push(embed);
  }
  return embeds;
}
export function sanitizeEvent(event: ApiSportEvent | null | undefined): ApiSportEvent | null {
  if (!event || typeof event !== "object") return null;
  return { ...event, embeds: sanitizeEmbeds(event.embeds) };
}
export function sanitizeChannel(channel: ApiChannel | null | undefined): ApiChannel | null {
  if (!channel || typeof channel !== "object") return null;
  const name = readText(channel.name);
  if (!readText(channel.id) && !name) return null;
  return { ...channel, name: name || "Canal", embeds: sanitizeEmbeds(channel.embeds) };
}
function isDisneyProvider(provider: string | null | undefined): boolean {
  return /disney/i.test(provider ?? "");
}
function isDisneyOnlyEvent(event: ApiSportEvent): boolean {
  const embeds = event.embeds ?? [];
  return embeds.length > 0 && embeds.every((embed) => isDisneyProvider(embed?.provider));
}
export async function fetchSport(id: string): Promise<ApiSportEvent> {
  const res = await apiFetch<ApiItemResponse<ApiSportEvent>>(`/sports/${encodeURIComponent(id)}`);
  const event = sanitizeEvent(res.data);
  if (!event || isDisneyOnlyEvent(event)) {
    throw new Error(`Evento não encontrado: ${id}`);
  }
  return event;
}
export async function fetchSports(params: SportsParams = {}): Promise<ApiSportEvent[]> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.offset != null) query.set("offset", String(params.offset));
  const qs = query.toString() ? `?${query.toString()}` : "";
  const res = await apiFetch<ApiListResponse<ApiSportEvent>>(`/sports${qs}`);
  const rows = Array.isArray(res.data) ? res.data : [];
  return rows.flatMap((event) => {
    const safe = sanitizeEvent(event);
    if (!safe || isDisneyOnlyEvent(safe)) return [];
    return [safe];
  });
}
export async function fetchSearch(q: string): Promise<ApiSearchResult> {
  const res = await apiFetch<ApiSearchResponse>(`/search?q=${encodeURIComponent(q)}`);
  const channels = Array.isArray(res.data?.channels) ? res.data.channels : [];
  const events = Array.isArray(res.data?.events) ? res.data.events : [];
  return {
    channels: channels.flatMap((channel) => {
      const safe = sanitizeChannel(channel);
      return safe ? [safe] : [];
    }),
    events: events.flatMap((event) => {
      const safe = sanitizeEvent(event);
      if (!safe || isDisneyOnlyEvent(safe)) return [];
      return [safe];
    }),
  };
}
export const SPORT_STATUS_LABEL = {
  live: "Ao vivo agora",
  upcoming: "Hoje & Próximos",
  finished: "Encerrados",
} as const satisfies Record<ApiSportStatus, string>;
export type SportStatusLabel = (typeof SPORT_STATUS_LABEL)[ApiSportStatus];
export const ALL_SPORT_STATUS_LABELS = Object.values(SPORT_STATUS_LABEL) as SportStatusLabel[];
const SAO_PAULO_TZ = "America/Sao_Paulo";
const SAO_PAULO_OFFSET_MS = -3 * 60 * 60 * 1000;
function formatClock(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleTimeString("pt-BR", {
    timeZone: SAO_PAULO_TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function formatEventTime(event: Pick<ApiSportEvent, "start_timestamp">): string {
  try {
    return formatClock(event.start_timestamp);
  } catch {
    return "--:--";
  }
}
function saoPauloDayIndex(unixMs: number): number {
  return Math.floor((unixMs + SAO_PAULO_OFFSET_MS) / 86400000);
}
export function formatEventDay(
  event: Pick<ApiSportEvent, "start_timestamp">,
  nowMs = Date.now(),
): string | null {
  const eventMs = event.start_timestamp * 1000;
  if (!Number.isFinite(eventMs)) return null;
  const today = saoPauloDayIndex(nowMs);
  const eventDay = saoPauloDayIndex(eventMs);
  if (eventDay === today) return "Hoje";
  if (eventDay === today + 1) return "Amanhã";
  if (eventDay === today - 1) return "Ontem";
  return new Date(eventMs).toLocaleDateString("pt-BR", {
    timeZone: SAO_PAULO_TZ,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}
export function formatEventRelative(
  event: Pick<ApiSportEvent, "start_timestamp" | "status">,
  nowMs = Date.now(),
): string | null {
  const status = getEventEffectiveStatus(event, nowMs / 1000);
  if (!Number.isFinite(event.start_timestamp) || status === "finished") return null;
  const diffMin = Math.round((event.start_timestamp * 1000 - nowMs) / 60000);
  if (status === "live") {
    if (diffMin > 0) return "agora";
    const elapsed = Math.max(1, -diffMin);
    if (elapsed < 60) return `começou há ${elapsed} min`;
    if (elapsed <= 180) {
      const hours = Math.floor(elapsed / 60);
      const mins = elapsed % 60;
      return mins > 0 ? `começou há ${hours}h ${mins}min` : `começou há ${hours}h`;
    }
    return null;
  }
  if (diffMin <= 0 && diffMin >= -15) return "começando agora";
  if (diffMin > 0 && diffMin < 60) return `em ${diffMin} min`;
  if (diffMin >= 60 && diffMin <= 12 * 60) {
    const hours = Math.floor(diffMin / 60);
    const mins = diffMin % 60;
    return mins > 0 ? `em ${hours}h ${mins}min` : `em ${hours}h`;
  }
  return null;
}
function formatBroadcastChannelName(provider: string | null | undefined): string {
  const clean = (provider ?? "")
    .replace(/\s*\[[^\]]+\]\s*$/g, "")
    .replace(/\s*\(alternativo\)\s*/gi, " ")
    .replace(/\s*·\s*[^[\]]+$/i, " ")
    .replace(/\b(hd|sd|fhd|uhd|4k|hls|fc|clubes)\b/gi, " ")
    .trim()
    .replace(/\s+/g, " ");
  if (!clean || /^player$/i.test(clean)) return "";
  if (/^(?:hbo\s*)?max(?:\s*1)?$/i.test(clean)) return "Max";
  const maxNum = /^(?:hbo\s*)?max\s*(\d+)$/i.exec(clean);
  if (maxNum?.[1]) return `Max ${maxNum[1]}`;
  if (/^caz[eé]\s*tv(?:\s*1)?$/i.test(clean)) return "CazéTV";
  const cazeNum = /^caz[eé]\s*tv\s*(\d+)$/i.exec(clean);
  if (cazeNum?.[1]) return `CazéTV ${cazeNum[1]}`;
  if (/^espn(?:\s*1)?$/i.test(clean)) return "ESPN";
  const espnNum = /^espn\s*(\d+)$/i.exec(clean);
  if (espnNum?.[1]) return `ESPN ${espnNum[1]}`;
  if (/^spor?\s*tv(?:\s*1)?$/i.test(clean)) return "SporTV";
  const sportvNum = /^spor?\s*tv\s*(\d+)$/i.exec(clean);
  if (sportvNum?.[1]) return `SporTV ${sportvNum[1]}`;
  if (/^premiere(?:\s*1)?$/i.test(clean)) return "Premiere";
  const premNum = /^premiere\s*(\d+)$/i.exec(clean);
  if (premNum?.[1]) return `Premiere ${premNum[1]}`;
  if (/^prime\s*video(?:\s*1)?$/i.test(clean)) return "Prime Video";
  const primeNum = /^prime\s*video\s*(\d+)$/i.exec(clean);
  if (primeNum?.[1]) return `Prime Video ${primeNum[1]}`;
  if (/^paramount\s*\+?(?:\s*1)?$/i.test(clean)) return "Paramount+";
  const paraNum = /^paramount\s*\+?\s*(\d+)$/i.exec(clean);
  if (paraNum?.[1]) return `Paramount+ ${paraNum[1]}`;
  if (/^band\s*sports?$/i.test(clean)) return "BandSports";
  return clean;
}
export function eventChannelNames(event: Pick<ApiSportEvent, "embeds">): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const embed of event.embeds ?? []) {
    const clean = formatBroadcastChannelName(embed?.provider);
    if (!clean) continue;
    const key = clean.toLocaleLowerCase("pt-BR");
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(clean);
  }
  return names;
}
export function formatEpgRange(entry: Pick<ApiEpgEntry, "start_time" | "end_time">): string {
  if (!entry.start_time || !entry.end_time) return "";
  return `${formatClock(entry.start_time)} – ${formatClock(entry.end_time)}`;
}
export function epgProgress(entry: Pick<ApiEpgEntry, "start_time" | "end_time">): number {
  const span = entry.end_time - entry.start_time;
  if (!Number.isFinite(span) || span <= 0) return 0;
  const now = Date.now() / 1000;
  return Math.min(1, Math.max(0, (now - entry.start_time) / span));
}
export function filterChannels(channels: ApiChannel[], query: string): ApiChannel[] {
  const q = query.trim().toLocaleLowerCase("pt-BR");
  if (!q) return channels;
  return channels.filter((ch) =>
    `${ch.name} ${ch.category} ${ch.epg?.current?.title ?? ""} ${ch.epg?.next?.title ?? ""}`
      .toLocaleLowerCase("pt-BR")
      .includes(q),
  );
}
function logoKey(url: string): string {
  return (url.split("?")[0] ?? url).trim();
}
function channelIdentity(channel: ApiChannel): string {
  const logo = logoKey(channel.logo_url);
  if (logo) return `logo:${logo}`;
  return `name:${channel.name.trim().toLocaleLowerCase("pt-BR")}`;
}
function hasCurrentProgram(channel: ApiChannel): boolean {
  return Boolean(channel.epg?.current?.title);
}
function isCazeTv(channel: ApiChannel): boolean {
  return /caze/i.test(channel.name);
}
function isPlayableChannel(channel: ApiChannel): boolean {
  return (channel.embeds ?? []).length > 0;
}
function samplePool(channels: ApiChannel[]): ApiChannel[] {
  const withoutCaze = channels.filter((ch) => !isCazeTv(ch) && isPlayableChannel(ch));
  const withGuide = withoutCaze.filter(hasCurrentProgram);
  return withGuide.length > 0 ? withGuide : withoutCaze;
}
function sportsRank(name: string): number {
  const n = name.trim().toLocaleLowerCase("pt-BR");
  if (n === "espn") return 0;
  if (n === "sportv") return 1;
  if (n === "premiere") return 2;
  if (n === "combate") return 3;
  if (n.startsWith("espn")) return 4;
  if (n.startsWith("sportv")) return 5;
  if (n.startsWith("premiere")) return 6;
  return 20;
}
function sortSportsFirst(channels: ApiChannel[]): ApiChannel[] {
  return [...channels].sort((a, b) => {
    const aSport = a.category === "Esportes" ? 0 : 1;
    const bSport = b.category === "Esportes" ? 0 : 1;
    if (aSport !== bSport) return aSport - bSport;
    const rank = sportsRank(a.name) - sportsRank(b.name);
    if (rank !== 0) return rank;
    return a.name.localeCompare(b.name, "pt-BR");
  });
}
function pickUnique(
  channels: ApiChannel[],
  count: number,
  preferNewCategory: boolean,
): ApiChannel[] {
  const seen = new Set<string>();
  const seenCats = new Set<string>();
  const picked: ApiChannel[] = [];
  const attempt = (requireNewCat: boolean) => {
    for (const channel of channels) {
      if (picked.length >= count) return;
      const key = channelIdentity(channel);
      if (seen.has(key)) continue;
      if (requireNewCat && seenCats.has(channel.category)) continue;
      seen.add(key);
      seenCats.add(channel.category);
      picked.push(channel);
    }
  };
  attempt(preferNewCategory);
  if (picked.length < count) attempt(false);
  return picked;
}
export function pickLiveNow(channels: ApiChannel[], count = 3): ApiChannel[] {
  const sports = sortSportsFirst(samplePool(channels).filter((ch) => ch.category === "Esportes"));
  if (sports.length > 0) return pickUnique(sports, count, false);
  return pickUnique(sortSportsFirst(samplePool(channels)), count, false);
}
function playablePool(channels: ApiChannel[]): ApiChannel[] {
  return channels.filter((channel) => !isCazeTv(channel) && isPlayableChannel(channel));
}
export function pickFeaturedChannels(channels: ApiChannel[], count = 4): ApiChannel[] {
  const sports = sortSportsFirst(samplePool(channels).filter((ch) => ch.category === "Esportes"));
  const picked = pickUnique(sports, count, false);
  if (picked.length >= count) return picked;
  const rest = sortSportsFirst(
    playablePool(channels).filter((channel) => !picked.some((item) => item.id === channel.id)),
  );
  return [...picked, ...pickUnique(rest, count - picked.length, false)];
}
export function sortEvents(events: ApiSportEvent[]): ApiSportEvent[] {
  const now = Date.now() / 1000;
  return [...events].sort((a, b) => {
    const statusA = getEventEffectiveStatus(a, now);
    const statusB = getEventEffectiveStatus(b, now);
    const status = EVENT_STATUS_ORDER[statusA] - EVENT_STATUS_ORDER[statusB];
    if (status !== 0) return status;
    if (statusA === "finished") {
      return b.start_timestamp - a.start_timestamp;
    }
    return a.start_timestamp - b.start_timestamp;
  });
}
export function pickFeaturedEvents(events: ApiSportEvent[], count = 4): ApiSportEvent[] {
  const now = Date.now() / 1000;
  const ranked = headlineEvents(events).filter((event) => !isEventFinished(event, now));
  if (ranked.length <= count) return ranked;
  const live = ranked.filter((event) => getEventEffectiveStatus(event, now) === "live");
  const upcoming = ranked
    .filter((event) => getEventEffectiveStatus(event, now) !== "live")
    .sort((a, b) => fameScore(b) - fameScore(a) || a.start_timestamp - b.start_timestamp);
  const picked: ApiSportEvent[] = [];
  const seenIds = new Set<string>();
  const slotCounts = new Map<string, number>();
  const slotKey = (event: ApiSportEvent) =>
    `${(event.competition ?? "").toLocaleLowerCase("pt-BR")}|${event.start_timestamp}`;
  const takeFrom = (pool: ApiSportEvent[], limit: number, maxPerSlot: number) => {
    for (const event of pool) {
      if (picked.length >= limit) break;
      if (seenIds.has(event.id)) continue;
      const key = slotKey(event);
      const used = slotCounts.get(key) ?? 0;
      if (used >= maxPerSlot) continue;
      seenIds.add(event.id);
      slotCounts.set(key, used + 1);
      picked.push(event);
    }
  };
  if (live.length > 0 && upcoming.length > 0) {
    const liveQuota = Math.min(live.length, Math.ceil(count / 2));
    takeFrom(live, liveQuota, 2);
    takeFrom(upcoming, count, 2);
  }
  takeFrom(ranked, count, 2);
  takeFrom(ranked, count, Number.POSITIVE_INFINITY);
  return picked;
}
export function pickScheduleChannels(channels: ApiChannel[], count = 6): ApiChannel[] {
  const sports = sortSportsFirst(samplePool(channels).filter((ch) => ch.category === "Esportes"));
  const first = pickUnique(sports, count, false);
  if (first.length >= count) return first;
  const rest = sortSportsFirst(
    playablePool(channels).filter((channel) => !first.some((item) => item.id === channel.id)),
  );
  return [...first, ...pickUnique(rest, count - first.length, false)];
}
function sameProgramTitle(eventTitle: string, guideTitle: string): boolean {
  const fold = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .replace(/\s*-\s*ao vivo\s*$/i, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const event = fold(eventTitle);
  const guide = fold(guideTitle);
  return event.length > 0 && event === guide;
}
export function decorateChannelsWithEvents(
  channels: ApiChannel[],
  events: ApiSportEvent[],
): ApiChannel[] {
  if (channels.length === 0 || events.length === 0) return channels;
  const now = Date.now() / 1000;
  const active = sortEvents(
    events.filter((event) => {
      const status = getEventEffectiveStatus(event, now);
      return status === "live" || status === "upcoming";
    }),
  );
  if (active.length === 0) return channels;
  return channels.map((channel) => {
    const match = active.find((event) =>
      (event.embeds ?? []).some((embed) => sameBroadcastChannel(embed?.provider, channel.name)),
    );
    const listedTitle = channel.epg?.current?.title ?? "";
    const listedElsewhere =
      !match &&
      listedTitle.length > 0 &&
      active.some(
        (event) =>
          sameProgramTitle(event.title, listedTitle) &&
          (event.embeds ?? []).some(
            (embed) => embed?.provider && !sameBroadcastChannel(embed.provider, channel.name),
          ),
      );
    if (listedElsewhere) {
      return { ...channel, epg: { current: null, next: channel.epg?.next ?? null } };
    }
    if (!match) return channel;
    const end = match.start_timestamp + MATCH_DURATION_SECONDS;
    return {
      ...channel,
      epg: {
        current: {
          title: match.title,
          description: match.competition || null,
          formatted_time: `${formatEventTime(match)}${end ? ` – ${formatClock(end)}` : ""}`,
          start_time: match.start_timestamp,
          end_time: end,
          image: match.poster,
        },
        next: null,
      },
    };
  });
}
export function eventsForChannel(channel: ApiChannel, events: ApiSportEvent[]): ApiSportEvent[] {
  if (!channel.name.trim()) return [];
  return sortEvents(
    events
      .filter((event) => !isEventFinished(event))
      .filter((event) =>
        (event.embeds ?? []).some((embed) => sameBroadcastChannel(embed?.provider, channel.name)),
      ),
  );
}
export function pickRelatedEvents(
  events: ApiSportEvent[],
  current: ApiSportEvent,
  count = 6,
): ApiSportEvent[] {
  return sortEvents(
    events.filter((event) => event.id !== current.id && !isEventFinished(event)),
  ).slice(0, count);
}
const SLUG_ACRONYMS = new Set(["espn", "ufc", "nba", "hbo", "nfl", "mlb", "nhl", "f1"]);
const SLUG_MINOR = new Set(["de", "da", "do", "das", "dos", "e", "em", "no", "na"]);
export function labelFromSlug(slug: string): string {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    decoded = slug;
  }
  const body = decoded.replace(/^pulso-/, "").replace(/-\d{2}-\d{2}$/, "");
  return body
    .split("-")
    .filter(Boolean)
    .map((token, index) => {
      const lower = token.toLocaleLowerCase("pt-BR");
      if (lower === "x") return "x";
      if (index > 0 && SLUG_MINOR.has(lower)) return lower;
      if (SLUG_ACRONYMS.has(lower)) return lower.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}
export function formatAgendaDay(event: Pick<ApiSportEvent, "start_timestamp">): string {
  const label = formatEventDay(event);
  if (label === "Hoje" || label === "Amanhã" || label === "Ontem") return label;
  const date = new Date(event.start_timestamp * 1000);
  const weekday = date
    .toLocaleDateString("pt-BR", { timeZone: SAO_PAULO_TZ, weekday: "short" })
    .replace(/\.$/, "");
  const datePart = date.toLocaleDateString("pt-BR", {
    timeZone: SAO_PAULO_TZ,
    day: "2-digit",
    month: "2-digit",
  });
  return `${weekday}., ${datePart}`;
}
function looseChannelName(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/\s*\[[^\]]+\]\s*$/g, "")
    .replace(/\s*\(alternativo\)\s*/gi, " ")
    .replace(/\b(hd|sd|fhd|uhd|4k|hls|fc|clubes)\b/gi, " ")
    .replace(/\b(espn|sportv|premiere)(\d+)\b/gi, "$1 $2")
    .replace(/\bband\s+sports\b/gi, "bandsports")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ");
}
function channelTag(value: string | null | undefined): string {
  return /\[([^\]]+)\]\s*$/.exec((value ?? "").trim())?.[1]?.toLocaleLowerCase("pt-BR") ?? "";
}
function sameBroadcastChannel(
  provider: string | null | undefined,
  channelName: string | null | undefined,
): boolean {
  const pTag = channelTag(provider);
  const cTag = channelTag(channelName);
  if (pTag && cTag && pTag !== cTag) return false;
  const providerKey = looseChannelName(provider);
  const channelKey = looseChannelName(channelName);
  if (providerKey === channelKey) return true;
  if (providerKey.endsWith(" 1") && channelKey === providerKey.slice(0, -2)) return true;
  if (channelKey.endsWith(" 1") && providerKey === channelKey.slice(0, -2)) return true;
  return false;
}
export function channelsForEvent(event: ApiSportEvent, channels: ApiChannel[]): ApiChannel[] {
  const matched: ApiChannel[] = [];
  for (const embed of event.embeds ?? []) {
    const channel = channels.find((item) => sameBroadcastChannel(embed?.provider, item?.name));
    if (channel && !matched.some((item) => item.id === channel.id)) matched.push(channel);
  }
  return matched;
}
export function pickRelatedChannels(
  channels: ApiChannel[],
  current: ApiChannel,
  count = 6,
): ApiChannel[] {
  return channels
    .filter(
      (channel) =>
        channel.id !== current.id && channel.category === current.category && !isCazeTv(channel),
    )
    .slice(0, count);
}
