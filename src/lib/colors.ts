import type { CSSProperties } from "react";
import type { ApiChannel, ApiSportEvent } from "@/lib/api";
import { LOGO_TONES } from "@/lib/logo-tones";
import { TEAM_COLORS } from "@/lib/team-colors";
import { normalizeTeamKey } from "@/lib/team-logos";

type Matchup = Pick<ApiSportEvent, "teams" | "category">;

const NEUTRAL = ["#3d4654", "#8a94a3"];
const BY_CATEGORY: Record<string, string[]> = {
  MMA: ["#b3121d", "#1c1d21"],
  F1: ["#d3140c", "#1c1d21"],
  Basquete: ["#c9561a", "#1d428a"],
  Tênis: ["#2f6f4f", "#c7d63c"],
  Vôlei: ["#1f5fae", "#f0b429"],
};

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function close(a: string, b: string): boolean {
  const [x, y] = [rgb(a), rgb(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 90;
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function isYellow(hex: string): boolean {
  const [r, g, b] = rgb(hex);
  return r > 180 && g > 140 && b < 130;
}

/** Amarelo e branco viram marrom e cinza sob texto claro: entra a segunda cor do clube. */
function deepFirst(colors: string[]): string[] {
  return luminance(colors[0]!) > 0.55 && luminance(colors[1]!) < 0.55
    ? [colors[1]!, colors[0]!]
    : colors;
}

function side(name: string, category: string, away: boolean): string[] {
  const known = TEAM_COLORS[normalizeTeamKey(name)];
  if (known) return known;
  const pair = BY_CATEGORY[category] ?? NEUTRAL;
  return away ? [...pair].reverse() : pair;
}

/** Cores dos dois lados, tiradas dos escudos. Se forem parecidas, o visitante usa outra. */
export function matchColors({ teams, category }: Matchup): [string, string] {
  if (!teams) {
    const [a, b] = BY_CATEGORY[category] ?? NEUTRAL;
    return [a!, b!];
  }
  const home = deepFirst(side(teams.home.name, category, false))[0]!;
  const away = deepFirst(side(teams.away.name, category, true));
  const distinct = [...away, "#f1f1f1"].find((color) => !close(home, color) && !isYellow(color));
  return [home, distinct ?? away[0]!];
}

/** Expõe --home e --away para o CSS. */
export function matchStyle(event: Matchup): CSSProperties {
  const [home, away] = matchColors(event);
  return { "--home": home, "--away": away } as CSSProperties;
}

/** Placa em que o logo é legível e a cor da marca; undefined para logo fora do mapa. */
export function logoTone(channel: Pick<ApiChannel, "logo_url">) {
  return LOGO_TONES[channel.logo_url.split("?")[0]?.split("/").at(-1) ?? ""];
}

export function channelStyle(channel: ApiChannel): CSSProperties {
  return { "--home": logoTone(channel)?.color ?? NEUTRAL[0] } as CSSProperties;
}
