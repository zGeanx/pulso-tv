import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { ActivePill } from "@/components/active-pill";
import { ChannelLogo } from "@/components/channel-logo";
import { Lit } from "@/components/match-cards";
import { MediaImage } from "@/components/media-image";
import { Live } from "@/components/pieces";
import { TeamCrest } from "@/components/team-crest";
import { useNow } from "@/hooks/use-catalog";
import { useDrag } from "@/hooks/use-drag";
import { eventChannelNames, type ApiChannel, type ApiSportEvent } from "@/lib/api";
import { channelStyle } from "@/lib/colors";
import { channelName, clock, eventWhen, programNow } from "@/lib/guide";
import { EASE_DRAWER, project, reducedMotion, rubberband } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type StageItem = { event: ApiSportEvent } | { channel: ApiChannel };

const itemId = (item: StageItem) => ("event" in item ? item.event.id : item.channel.id);

/** Os refletores acendem uma vez por visita; voltar para a home não repete a abertura. */
let opened = false;

/** Destaque da home: a tela acende com as cores do jogo escolhido. `onRetry` = a agenda falhou. */
export function HomeStage({
  items,
  onRetry,
}: {
  items: StageItem[];
  onRetry: (() => void) | null;
}) {
  // `from` = o que estava antes, que fica embaixo enquanto a cor nova varre por cima.
  const [stage, setStage] = useState<{ id: string | null; from: string | null; next: boolean }>({
    id: null,
    from: null,
    next: true,
  });
  const [opening] = useState(() => !opened);
  const copy = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const spot = useSpotlight();
  const now = useNow();
  const index = Math.max(
    0,
    items.findIndex((entry) => itemId(entry) === stage.id),
  );
  const item = items[index];

  function pick(to: number) {
    const target = items[to];
    if (!target || !item || target === item) return;
    setStage({ id: itemId(target), from: itemId(item), next: to > index });
  }

  useEffect(() => {
    opened = true;
  }, []);

  // Trocando pelo dedo, o botão do jogo novo pode estar fora da tela.
  useEffect(() => {
    if (!stage.from) return;
    const rail = picker.current;
    const button = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (rail && button) {
      rail.scrollTo({
        left: button.offsetLeft - 16,
        behavior: reducedMotion() ? "auto" : "smooth",
      });
    }
  }, [stage]);

  useDrag(copy, {
    axis: "x",
    enabled: items.length > 1,
    onMove: (offset) => {
      const box = copy.current;
      if (!box) return;
      const wall = offset > 0 ? index === 0 : index === items.length - 1;
      const shift = wall ? rubberband(offset, box.clientWidth) : offset;
      box.style.transform = `translateX(${shift}px)`;
    },
    onEnd: (offset, velocity) => {
      const box = copy.current;
      if (!box) return;
      const start = box.style.transform;
      const to = index + (offset < 0 ? 1 : -1);
      const far = Math.abs(project(offset, velocity)) > box.clientWidth * 0.3;
      const sameWay = velocity === 0 || Math.sign(velocity) === Math.sign(offset);
      box.style.transform = "";
      if (far && sameWay && items[to]) {
        const out = `translateX(${Math.sign(offset) * box.clientWidth * 0.5}px)`;
        const leave = box.animate([{ transform: start }, { transform: out, opacity: 0 }], {
          duration: reducedMotion() ? 1 : 130,
          easing: "ease-out",
          fill: "forwards",
        });
        leave.onfinish = () => {
          // Sem isto o React troca o jogo um quadro depois, e o antigo piscaria de volta.
          flushSync(() => pick(to));
          leave.cancel();
        };
      } else {
        box.animate([{ transform: start }, { transform: "none" }], {
          duration: reducedMotion() ? 1 : 380,
          easing: EASE_DRAWER,
        });
      }
    },
  });

  if (!item) return null;
  const mode = stage.from ? "switch" : opening ? "open" : "still";
  return (
    <section
      ref={spot.stage}
      onPointerMove={spot.onPointerMove}
      onPointerLeave={spot.onPointerLeave}
      className="stage night"
      data-mode={mode}
      aria-label="Destaque"
    >
      {items.map((entry) => {
        const id = itemId(entry);
        const state = entry === item ? "on" : id === stage.from ? "out" : "off";
        return (
          <div
            key={id}
            className="stage-scene"
            data-state={state}
            data-side={stage.next ? "next" : "previous"}
            data-morph={state === "on" && "event" in entry ? "" : undefined}
          >
            {"event" in entry ? (
              <Lit event={entry.event} beams />
            ) : (
              <div className="ambient" style={channelStyle(entry.channel)} />
            )}
          </div>
        );
      })}
      <div ref={spot.light} className="stage-spot" aria-hidden />
      <div className="wrap flex flex-1 flex-col">
        <div ref={copy} className="stage-copy flex flex-1 flex-col">
          {"event" in item ? (
            <EventStage key={itemId(item)} event={item.event} now={now} />
          ) : (
            <ChannelStage key={itemId(item)} channel={item.channel} now={now} onRetry={onRetry} />
          )}
        </div>
        {items.length > 1 && (
          <div
            ref={picker}
            className="rail pill-group relative pb-2 [--rest:rgb(11_14_19/0.55)] lg:grid lg:grid-cols-5"
            role="group"
            aria-label="Trocar destaque"
          >
            <ActivePill
              on={`${itemId(item)} ${items.length}`}
              className="pill-over bg-foreground"
            />
            {items.map((entry, position) => (
              <PickerButton
                key={itemId(entry)}
                item={entry}
                now={now}
                on={entry === item}
                onPick={() => pick(position)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** No computador, um refletor segue o mouse pelo palco com um leve atraso. */
function useSpotlight() {
  const stage = useRef<HTMLElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const move = useRef({ x: 0, y: 0, toX: 0, toY: 0, frame: 0, lit: false });
  useEffect(() => {
    const state = move.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);
  function step() {
    const state = move.current;
    state.x += (state.toX - state.x) * 0.14;
    state.y += (state.toY - state.y) * 0.14;
    if (light.current) {
      light.current.style.transform = `translate(${state.x}px, ${state.y}px) translate(-50%, -50%)`;
    }
    const settled = Math.abs(state.toX - state.x) + Math.abs(state.toY - state.y) < 0.5;
    state.frame = settled ? 0 : requestAnimationFrame(step);
  }
  return {
    stage,
    light,
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse" || !stage.current || !light.current) return;
      if (reducedMotion()) return;
      const state = move.current;
      const box = stage.current.getBoundingClientRect();
      state.toX = event.clientX - box.left;
      state.toY = event.clientY - box.top;
      if (!state.lit) {
        state.x = state.toX;
        state.y = state.toY;
        state.lit = true;
        light.current.style.opacity = "1";
      }
      if (!state.frame) state.frame = requestAnimationFrame(step);
    },
    onPointerLeave: () => {
      move.current.lit = false;
      if (light.current) light.current.style.opacity = "0";
    },
  };
}

function EventStage({ event, now }: { event: ApiSportEvent; now: number }) {
  const when = eventWhen(event, now);
  const live = when.status === "live";
  const channels = eventChannelNames(event);
  const { teams } = event;
  const name =
    "wide min-w-0 text-balance text-[clamp(26px,8.4vw,34px)] font-semibold leading-[1.02] lg:text-[clamp(40px,4.4vw,68px)]";
  return (
    <div className="flex flex-1 flex-col justify-between pb-6 pt-4 lg:pb-10 lg:pt-10">
      {teams ? (
        <h1 className="flex flex-1 flex-col justify-between gap-6 md:my-auto md:flex-none md:flex-row md:items-start md:gap-10">
          <span className="enter-home flex items-center gap-4 md:w-[42%] md:flex-col md:items-start md:gap-7">
            <TeamCrest team={teams.home} className="size-24 md:size-36 lg:size-44" />
            <span className={name}>{teams.home.name}</span>
          </span>
          <span className="sr-only"> x </span>
          <span className="enter-away flex flex-row-reverse items-center gap-4 text-right md:w-[42%] md:flex-col md:items-end md:gap-7">
            <TeamCrest team={teams.away} className="size-24 md:size-36 lg:size-44" />
            <span className={name}>{teams.away.name}</span>
          </span>
        </h1>
      ) : (
        <h1
          className={cn(
            name,
            "enter-home my-auto max-w-[16ch] text-[clamp(34px,11vw,48px)] lg:text-[clamp(48px,6vw,92px)]",
          )}
        >
          {event.title}
        </h1>
      )}
      <div className="enter-up mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-center md:gap-8">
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
    <div className="flex flex-1 flex-col gap-7 pb-8 lg:flex-row lg:items-center lg:gap-14 lg:py-10">
      <Link
        to="/canal/$channelId"
        params={{ channelId: channel.id }}
        tabIndex={-1}
        aria-hidden
        data-morph=""
        className="enter-away press relative -mx-4 aspect-video overflow-hidden bg-card md:mx-0 md:rounded-2xl lg:order-last lg:w-[54%]"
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
      <div className="enter-home lg:flex-1">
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
        <span className="relative z-2 flex shrink-0 -space-x-1.5">
          <TeamCrest team={event.teams.home} className="size-8" />
          <TeamCrest team={event.teams.away} className="size-8" />
        </span>
      )}
      {channel && <ChannelLogo channel={channel} className="relative z-2 h-9 w-16 px-1.5 py-1" />}
      <span className="relative z-2 min-w-0 flex-1 leading-tight">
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
