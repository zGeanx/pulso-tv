import { Link } from "@tanstack/react-router";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Share2,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ApiEmbed } from "@/lib/api";
import { cn } from "@/lib/utils";

const DEFAULT_ALLOW = "autoplay; fullscreen; picture-in-picture";

function allowPolicy(embed: ApiEmbed): string {
  const tokens = `${DEFAULT_ALLOW}; ${embed.allow ?? ""}`.split(";").map((token) => token.trim());
  return [...new Set(tokens.filter(Boolean))].join("; ");
}

/**
 * "Sinal 3 · SporTV 2 · HD". As fontes trazem nomes internos ("ESPN [REDCNSD]", "Servidor
 * Premium · Opção 2") que não ajudam ninguém a escolher, então só canal e qualidade ficam.
 */
function sourceLabel(embed: ApiEmbed, index: number, title: string): string {
  const provider = embed.provider
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .replace(/\b(servidor premium|player|embed)\b/gi, "")
    .replace(/op[çc][ãa]o\s*\d*/gi, "")
    .replace(/^[\s·-]+|[\s·-]+$/g, "");
  const quality = /\b(4k|uhd|fhd|full hd|hd|sd)\b/i.exec(`${embed.quality} ${embed.provider}`)?.[1];
  const named = provider.toLowerCase() === title.toLowerCase() ? "" : provider;
  return [`Sinal ${index + 1}`, named, quality?.toUpperCase().replace("FULL HD", "FHD")]
    .filter(Boolean)
    .join(" · ");
}

/** Fora de https (o celular abrindo pelo IP da rede) a API de área de transferência não existe. */
async function copyText(value: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(value);
  const field = document.createElement("textarea");
  field.value = value;
  field.readOnly = true;
  field.style.cssText = "position:fixed;left:-9999px";
  document.body.append(field);
  field.select();
  document.execCommand("copy");
  field.remove();
}

type Player = ReturnType<typeof usePlayer>;

/**
 * Sinal escolhido, modo cinema (tecla T), copiar embed e compartilhar. O sinal é guardado pelo
 * endereço: a agenda se atualiza sozinha e pode mudar a ordem, e trocar o iframe reiniciaria o
 * vídeo no meio do jogo. `settled` = todas as fontes responderam e a ordem já é a definitiva.
 */
export function usePlayer(title: string, embeds: ApiEmbed[], settled: boolean) {
  const [picked, setPicked] = useState<string | null>(null);
  const [cinema, setCinema] = useState(false);
  const [copied, setCopied] = useState<"embed" | "share" | null>(null);
  const index = Math.max(
    0,
    embeds.findIndex((embed) => embed.embed_url === picked),
  );
  const current = embeds[index];
  const select = (to: number) => setPicked(embeds[to]?.embed_url ?? null);
  useEffect(() => {
    if (settled && !picked && current) setPicked(current.embed_url);
  }, [settled, picked, current]);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "t" || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select")) {
        return;
      }
      setCinema((on) => !on);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return {
    title,
    sources: embeds,
    index,
    current,
    cinema,
    copied,
    select,
    nextSource: () => select((index + 1) % embeds.length),
    toggleCinema: () => setCinema((on) => !on),
    copyEmbed: async () => {
      if (!current) return;
      await copyText(current.embed_url);
      setCopied("embed");
    },
    share: async () => {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title, url }).catch(() => undefined);
        return;
      }
      await copyText(url);
      setCopied("share");
    },
  };
}

export function PlayerFrame({ player }: { player: Player }) {
  const { current, title, index } = player;
  return (
    <div className="watch-frame aspect-video w-full bg-black" data-cinema={player.cinema}>
      {current ? (
        <iframe
          key={current.embed_url}
          src={current.embed_url}
          title={`${title}, ${sourceLabel(current, index, title)}`}
          allow={allowPolicy(current)}
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-white/75">
          Nenhum sinal disponível por enquanto
        </p>
      )}
    </div>
  );
}

interface Neighbor {
  kind: "canal" | "evento";
  id: string;
  name: string;
}

function Step({ to, back }: { to: Neighbor | undefined; back?: boolean }) {
  if (!to) return null;
  const Icon = back ? ChevronLeft : ChevronRight;
  const label = `${back ? "Anterior" : "Próximo"}: ${to.name}`;
  const props = { "aria-label": label, title: label, className: cn(tool, "w-11 px-0") };
  return to.kind === "canal" ? (
    <Link to="/canal/$channelId" params={{ channelId: to.id }} resetScroll={false} {...props}>
      <Icon className="size-5" />
    </Link>
  ) : (
    <Link to="/evento/$eventId" params={{ eventId: to.id }} resetScroll={false} {...props}>
      <Icon className="size-5" />
    </Link>
  );
}

const tool =
  "press flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-card px-3.5 text-sm font-medium text-secondary hover:bg-muted hover:text-foreground";

/** Sinal, zapping e partilha. "Trocar sinal" é o que a pessoa quer quando o vídeo trava. */
export function PlayerTools({
  player,
  previous,
  following,
}: {
  player: Player;
  previous: Neighbor | undefined;
  following: Neighbor | undefined;
}) {
  const Cinema = player.cinema ? Minimize2 : Maximize2;
  const [turns, setTurns] = useState(0);
  return (
    <div className="watch-tools flex flex-wrap items-center gap-2 px-4 lg:px-0">
      {player.sources.length > 0 && (
        <select
          aria-label="Sinal da transmissão"
          value={player.index}
          onChange={(event) => player.select(Number(event.target.value))}
          className="source-select press h-11 flex-1 rounded-lg bg-card pl-3.5 font-medium hover:bg-muted sm:max-w-56 lg:text-sm"
        >
          {player.sources.map((source, index) => (
            <option key={`${source.embed_url}${index}`} value={index}>
              {sourceLabel(source, index, player.title)}
            </option>
          ))}
        </select>
      )}
      {player.sources.length > 1 && (
        <button
          type="button"
          onClick={() => {
            setTurns((value) => value + 1);
            player.nextSource();
          }}
          className="btn btn-primary press h-11 gap-2 rounded-lg px-3.5 text-sm"
        >
          <RefreshCw
            className="size-4 transition-transform duration-400 ease-out"
            style={{ transform: `rotate(${turns * 180}deg)` }}
          />
          Trocar sinal
        </button>
      )}
      <span className="basis-full sm:hidden" />
      <Step to={previous} back />
      <Step to={following} />
      <span className="flex-1" />
      <button
        type="button"
        onClick={player.toggleCinema}
        aria-pressed={player.cinema}
        aria-label="Modo cinema"
        title="Modo cinema (T)"
        className={cn(tool, "hidden lg:flex")}
      >
        <Cinema className="size-4" />
        <span className="tool-label">Cinema</span>
      </button>
      <button
        type="button"
        onClick={() => void player.copyEmbed()}
        aria-label="Copiar endereço do embed"
        title="Copiar endereço do embed"
        className={tool}
      >
        {player.copied === "embed" ? (
          <Check className="pop size-4" />
        ) : (
          <Link2 className="size-4" />
        )}
        <span className="tool-label">{player.copied === "embed" ? "Copiado" : "Embed"}</span>
      </button>
      <button
        type="button"
        onClick={() => void player.share()}
        aria-label="Compartilhar"
        title="Compartilhar"
        className={tool}
      >
        {player.copied === "share" ? (
          <Check className="pop size-4" />
        ) : (
          <Share2 className="size-4" />
        )}
        <span className="tool-label">{player.copied === "share" ? "Copiado" : "Compartilhar"}</span>
      </button>
      <span role="status" className="sr-only">
        {player.copied && "Endereço copiado"}
      </span>
    </div>
  );
}

export function SignalHelp() {
  return (
    <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
      O sinal não abriu? Alguns provedores bloqueiam streaming. Instale o app gratuito{" "}
      <a
        href="https://one.one.one.one/"
        target="_blank"
        rel="noreferrer"
        className="text-foreground underline underline-offset-[3px]"
      >
        1.1.1.1 da Cloudflare
      </a>
      , ative e recarregue a página.
    </p>
  );
}
