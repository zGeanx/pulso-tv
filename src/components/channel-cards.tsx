import { Link } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { ActivePill } from "@/components/active-pill";
import { ChannelLogo } from "@/components/channel-logo";
import { Lit } from "@/components/match-cards";
import { MediaImage } from "@/components/media-image";
import { Live } from "@/components/pieces";
import { TeamCrest } from "@/components/team-crest";
import { useNow } from "@/hooks/use-catalog";
import type { ApiChannel, ApiSportEvent } from "@/lib/api";
import {
  channelName,
  channelNumber,
  clock,
  programLine,
  programNow,
  type Brand,
} from "@/lib/guide";
import { cn } from "@/lib/utils";

type LiveMap = Map<string, ApiSportEvent>;

/** Quadro 16:9 do canal: o jogo ao vivo nas cores dos times, a imagem do programa ou só o logo. */
function ChannelArt({
  channel,
  event,
  now,
}: {
  channel: ApiChannel;
  event: ApiSportEvent | undefined;
  now: number;
}) {
  const program = programNow(channel, now);
  const image = program?.image;
  return (
    <span
      data-morph=""
      className="night relative block aspect-video overflow-hidden rounded-xl bg-card"
    >
      {event ? (
        <>
          <Lit event={event} />
          {event.teams && (
            <span className="absolute inset-0 flex items-center justify-evenly sm:pb-[8%]">
              <TeamCrest team={event.teams.home} className="h-[56%] w-[34%]" />
              <TeamCrest team={event.teams.away} className="h-[56%] w-[34%]" />
            </span>
          )}
        </>
      ) : (
        image && (
          <MediaImage
            src={image}
            alt=""
            className="peek absolute inset-0"
            imgClassName="object-cover"
            fallback={<span />}
          />
        )
      )}
      <ChannelLogo
        channel={channel}
        className={cn(
          event || image
            ? "absolute bottom-2 left-2 h-8 w-[72px]"
            : "absolute inset-0 size-full rounded-none px-[26%] py-[14%]",
          // No quadro pequeno a placa cobriria o escudo, e o nome do canal já está ao lado.
          event && "max-sm:hidden",
        )}
      />
      {program && !program.offAir && (
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
          <span
            className="block h-full origin-left bg-foreground"
            style={{ transform: `scaleX(${program.progress})` }}
          />
        </span>
      )}
    </span>
  );
}

function OnAir({
  channel,
  event,
  now,
}: {
  channel: ApiChannel;
  event: ApiSportEvent | undefined;
  now: number;
}) {
  const program = programNow(channel, now);
  if (event) return <Live className="text-foreground" />;
  if (!program) return "Sem programação informada";
  if (program.offAir) return "Fora do ar";
  return `${program.replay ? "Reprise" : "No ar"} até ${clock(program.end)}`;
}

/** Marca com um canal só. */
function ChannelTile({
  channel,
  event,
}: {
  channel: ApiChannel;
  event: ApiSportEvent | undefined;
}) {
  const now = useNow();
  return (
    <Link to="/canal/$channelId" params={{ channelId: channel.id }} className="press block min-w-0">
      <ChannelArt channel={channel} event={event} now={now} />
      <h3 className="mt-2.5 truncate text-[15px] font-semibold">{channelName(channel)}</h3>
      <p className="truncate text-sm text-secondary">{programNow(channel, now)?.title}</p>
      <p className="truncate text-[13px] text-muted-foreground">
        <OnAir channel={channel} event={event} now={now} />
      </p>
    </Link>
  );
}

/**
 * Marca com vários canais: uma tecla por número. No mouse e no teclado, passar pela tecla já
 * mostra o que está no ar nela.
 */
function BrandCard({ brand, live }: { brand: Brand; live: LiveMap }) {
  const now = useNow();
  const [peek, setPeek] = useState<string | null>(null);
  const { channels } = brand;
  const shown =
    channels.find((channel) => channel.id === peek) ??
    channels.find((channel) => live.has(channel.id)) ??
    channels.find((channel) => programNow(channel, now)) ??
    channels[0]!;
  const event = live.get(shown.id);
  return (
    <div
      className="flex h-full flex-col gap-2 rounded-2xl bg-card p-2"
      onPointerLeave={() => setPeek(null)}
    >
      <Link
        to="/canal/$channelId"
        params={{ channelId: shown.id }}
        className="press grid flex-1 grid-cols-[44%_minmax(0,1fr)] items-center gap-3 sm:gap-4"
      >
        <ChannelArt key={shown.id} channel={shown} event={event} now={now} />
        <span key={`${shown.id} texto`} className="peek min-w-0 pr-1">
          <h3 className="wide truncate text-[17px] font-semibold sm:text-xl">
            {channelName(shown)}
          </h3>
          <span className="mt-1 line-clamp-2 text-sm leading-snug text-secondary sm:text-[15px]">
            {programNow(shown, now)?.title}
          </span>
          <span className="mt-1 block truncate text-[13px] text-muted-foreground">
            <OnAir channel={shown} event={event} now={now} />
          </span>
        </span>
      </Link>
      <div
        className="brand-keys pill-group relative"
        style={{ "--n": channels.length } as CSSProperties}
        data-many={channels.length > 6}
      >
        <ActivePill on={`${shown.id} ${channels.length}`} className="pill-over brand-pill" />
        {channels.map((channel) => {
          const label = `${channelName(channel)}: ${programLine(channel, now)}`;
          return (
            <Link
              key={channel.id}
              to="/canal/$channelId"
              params={{ channelId: channel.id }}
              aria-label={label}
              title={label}
              data-shown={channel.id === shown.id}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPeek(channel.id)}
              onFocus={() => setPeek(channel.id)}
              className="brand-key press"
            >
              <span className="relative z-2">{channelNumber(channel)}</span>
              {live.has(channel.id) && <i className="relative z-2 size-1.5 rounded-full bg-live" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function BrandGrid({ brands, live }: { brands: Brand[]; live: LiveMap }) {
  return (
    <ul className="grid grid-flow-dense grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 md:gap-x-4 md:gap-y-7">
      {brands.map((brand) => {
        const [first, second] = brand.channels;
        return (
          <li key={brand.key} className={cn("min-w-0", second && "col-span-2")}>
            {second ? (
              <BrandCard brand={brand} live={live} />
            ) : (
              <ChannelTile channel={first!} event={live.get(first!.id)} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
