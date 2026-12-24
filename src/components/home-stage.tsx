import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { useState } from "react";
import { ChannelLogo } from "@/components/channel-logo";
import { Lit } from "@/components/match-cards";
import { MediaImage } from "@/components/media-image";
import { Live } from "@/components/pieces";
import { TeamCrest } from "@/components/team-crest";
import { useNow } from "@/hooks/use-catalog";
import { eventChannelNames, type ApiChannel, type ApiSportEvent } from "@/lib/api";
import { channelStyle } from "@/lib/colors";
import { channelName, clock, eventWhen, programNow } from "@/lib/guide";
import { cn } from "@/lib/utils";

export type StageItem = { event: ApiSportEvent } | { channel: ApiChannel };

const itemId = (item: StageItem) => ("event" in item ? item.event.id : item.channel.id);

/** Destaque da home: a tela acende com as cores do jogo escolhido. `onRetry` = a agenda falhou. */
export function HomeStage({
  items,
  onRetry,
}: {
  items: StageItem[];
  onRetry: (() => void) | null;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const now = useNow();
  const item = items.find((entry) => itemId(entry) === picked) ?? items[0];
  if (!item) return null;
  return (
    <section className="stage night" aria-label="Destaque">
      {items.map((entry) => (
        <div key={itemId(entry)} className="stage-scene" data-on={entry === item}>
          {"event" in entry ? (
            <Lit event={entry.event} beams />
          ) : (
            <div className="ambient" style={channelStyle(entry.channel)} />
          )}
        </div>
      ))}
      <div className="wrap flex flex-1 flex-col">
        {"event" in item ? (
          <EventStage key={itemId(item)} event={item.event} now={now} />
        ) : (
          <ChannelStage key={itemId(item)} channel={item.channel} now={now} onRetry={onRetry} />
        )}
        {items.length > 1 && (
          <div
            className="rail pb-2 lg:grid lg:grid-cols-5"
            role="group"
            aria-label="Trocar destaque"
          >
            {items.map((entry) => (
              <PickerButton
                key={itemId(entry)}
                item={entry}
                now={now}
                on={entry === item}
                onPick={() => setPicked(itemId(entry))}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function EventStage({ event, now }: { event: ApiSportEvent; now: number }) {
  const when = eventWhen(event, now);
  const live = when.status === "live";
  const channels = eventChannelNames(event);
  const { teams } = event;
  const name =
    "wide min-w-0 text-balance text-[clamp(26px,8.4vw,34px)] font-semibold leading-[1.02] lg:text-[clamp(40px,4.4vw,68px)]";
  return (
    <div className="swap flex flex-1 flex-col justify-between pb-6 pt-4 lg:pb-10 lg:pt-10">
      {teams ? (
        <h1 className="flex flex-1 flex-col justify-between gap-6 md:my-auto md:flex-none md:flex-row md:items-start md:gap-10">
          <span className="flex items-center gap-4 md:w-[42%] md:flex-col md:items-start md:gap-7">
            <TeamCrest team={teams.home} className="size-24 md:size-36 lg:size-44" />
            <span className={name}>{teams.home.name}</span>
          </span>
          <span className="sr-only"> x </span>
          <span className="flex flex-row-reverse items-center gap-4 text-right md:w-[42%] md:flex-col md:items-end md:gap-7">
            <TeamCrest team={teams.away} className="size-24 md:size-36 lg:size-44" />
            <span className={name}>{teams.away.name}</span>
          </span>
        </h1>
      ) : (
        <h1
          className={cn(
            name,
            "my-auto max-w-[16ch] text-[clamp(34px,11vw,48px)] lg:text-[clamp(48px,6vw,92px)]",
          )}
        >
          {event.title}
        </h1>
      )}
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-center md:gap-8">
        <Link
          to="/evento/$eventId"
          params={{ eventId: event.id }}
          className="btn btn-primary press order-last md:order-none"
        >
          <Play className="size-4 fill-current" />
          {live ? "Assistir agora" : "Abrir transmissão"}
        </Link>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
          {live ? (
            <Live className="text-[15px]">
              {["Ao vivo", when.relative].filter(Boolean).join(", ")}
            </Live>
          ) : (
            <span className="font-semibold tabular-nums">
              {when.day}, {when.time}
              {when.relative && (
                <span className="font-normal text-white/85"> · {when.relative}</span>
              )}
            </span>
          )}
          <span className="text-white/85">
            {[event.competition, ...channels.slice(0, 2)].join(" · ")}
          </span>
        </p>
      </div>
    </div>
  );
}

/** Sem jogos: o canal no ar assume. A arte da TV já traz texto, então fica em quadro próprio. */
function ChannelStage({
  channel,
  now,
  onRetry,
}: {
  channel: ApiChannel;
  now: number;
  onRetry: (() => void) | null;
}) {
  const program = programNow(channel, now);
  const name = channelName(channel);
  return (
    <div className="swap flex flex-1 flex-col gap-7 pb-8 lg:flex-row lg:items-center lg:gap-14 lg:py-10">
      <Link
        to="/canal/$channelId"
        params={{ channelId: channel.id }}
        tabIndex={-1}
        aria-hidden
        className="press relative -mx-4 aspect-video overflow-hidden bg-card md:mx-0 md:rounded-2xl lg:order-last lg:w-[54%]"
      >
        <MediaImage
          src={program?.image ?? null}
          alt=""
          eager
          className="absolute inset-0"
          imgClassName="object-cover"
          fallback={
            <ChannelLogo
              channel={channel}
              className="absolute inset-0 size-full rounded-none p-[18%]"
            />
          }
        />
      </Link>
      <div className="lg:flex-1">
        <h1 className="wide max-w-[18ch] text-balance text-[32px] font-semibold leading-[1.05] lg:text-[clamp(36px,3.6vw,56px)]">
          {program?.title ?? name}
        </h1>
        {program && (
          <p className="mt-4 text-[15px] text-white/85">
            {name} · {program.replay ? "Reprise" : "No ar"} até {clock(program.end)}
          </p>
        )}
        <p className="mt-2 max-w-[42ch] text-[15px] text-secondary">
          {onRetry ? (
            <>
              A agenda de jogos não carregou.{" "}
              <button
                type="button"
                onClick={onRetry}
                className="press py-2 underline underline-offset-4"
              >
                Tentar de novo
              </button>
            </>
          ) : (
            "Nenhum jogo ao vivo ou marcado agora. Os canais de esporte seguem no ar."
          )}
        </p>
        <Link
          to="/canal/$channelId"
          params={{ channelId: channel.id }}
          className="btn btn-primary press mt-7 w-full sm:w-auto"
        >
          <Play className="size-4 fill-current" />
          Assistir {name}
        </Link>
      </div>
    </div>
  );
}

function PickerButton({
  item,
  now,
  on,
  onPick,
}: {
  item: StageItem;
  now: number;
  on: boolean;
  onPick: () => void;
}) {
  const event = "event" in item ? item.event : null;
  const channel = "channel" in item ? item.channel : null;
  const when = event && eventWhen(event, now);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "press flex h-16 w-[196px] min-w-0 items-center gap-3 rounded-xl px-3 text-left lg:w-auto",
        on
          ? "bg-foreground text-background"
          : "bg-[rgb(11_14_19/0.55)] hover:bg-[rgb(11_14_19/0.8)]",
      )}
    >
      {event?.teams && (
        <span className="flex shrink-0 -space-x-1.5">
          <TeamCrest team={event.teams.home} className="size-8" />
          <TeamCrest team={event.teams.away} className="size-8" />
        </span>
      )}
      {channel && <ChannelLogo channel={channel} className="h-9 w-16 px-1.5 py-1" />}
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-sm font-semibold">
          {when ? (when.status === "live" ? "Ao vivo" : when.time) : channelName(channel!)}
        </span>
        <span className={cn("block truncate text-[13px]", on ? "opacity-75" : "text-white/75")}>
          {event ? event.competition : (programNow(channel!, now)?.title ?? "No ar")}
        </span>
      </span>
    </button>
  );
}
