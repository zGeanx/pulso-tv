import { Link } from "@tanstack/react-router";
import { TeamCrest } from "@/components/team-crest";
import { Live } from "@/components/pieces";
import { useNow } from "@/hooks/use-catalog";
import { eventChannelNames, type ApiSportEvent } from "@/lib/api";
import { matchStyle } from "@/lib/colors";
import { eventWhen } from "@/lib/guide";
import { cn } from "@/lib/utils";

/** Metade de cada time; as cores vêm dos escudos. */
export function Lit({ event, beams }: { event: ApiSportEvent; beams?: boolean }) {
  return <div className={cn("lit", beams && "lit-beams")} style={matchStyle(event)} aria-hidden />;
}

/** Cartaz do jogo, para os trilhos. */
export function MatchPoster({ event }: { event: ApiSportEvent }) {
  const when = eventWhen(event, useNow());
  const { teams } = event;
  return (
    <Link
      to="/evento/$eventId"
      params={{ eventId: event.id }}
      className="press block w-[236px] lg:w-[268px]"
    >
      <article
        data-morph=""
        className="poster night flex aspect-[4/5] flex-col justify-between p-4"
      >
        <Lit event={event} />
        <div className="shade" />
        <div className="flex items-start justify-between gap-2 text-[13px] font-medium">
          <span className="line-clamp-2">{event.competition}</span>
          {when.status === "live" && <Live />}
        </div>
        {teams && (
          <div className="flex items-center justify-between px-1">
            <TeamCrest team={teams.home} className="size-20 -translate-y-3 lg:size-24" />
            <TeamCrest team={teams.away} className="size-20 translate-y-3 lg:size-24" />
          </div>
        )}
        <div>
          <p className="wide text-[28px] font-semibold leading-none tabular-nums">{when.time}</p>
          <h3 className="mt-2 text-[15px] font-medium leading-snug">
            {teams ? (
              <>
                <span className="block truncate">{teams.home.name}</span>
                <span className="block truncate">{teams.away.name}</span>
              </>
            ) : (
              <span className="line-clamp-2">{event.title}</span>
            )}
          </h3>
        </div>
      </article>
    </Link>
  );
}

/** Linha de jogo: agenda, busca e listas da home. */
export function MatchRow({ event, showDay }: { event: ApiSportEvent; showDay?: boolean }) {
  const when = eventWhen(event, useNow());
  const names = eventChannelNames(event);
  return (
    <Link
      to="/evento/$eventId"
      params={{ eventId: event.id }}
      className="row press flex min-w-0 items-center gap-3 rounded-xl p-2 sm:gap-5"
    >
      <span className="order-last w-[76px] shrink-0 pr-1 text-right sm:order-none sm:w-24 sm:pl-2 sm:text-left">
        <span className="wide block text-lg font-semibold leading-tight tabular-nums">
          {when.time}
        </span>
        {when.status === "live" ? (
          <Live className="text-xs" />
        ) : (
          <span className="block text-xs text-muted-foreground">
            {when.status === "finished"
              ? "Encerrado"
              : (when.relative ?? (showDay ? when.day : null))}
          </span>
        )}
      </span>
      <span
        data-morph=""
        className="relative flex h-[60px] w-[104px] shrink-0 items-center justify-around overflow-hidden rounded-lg sm:w-[120px]"
      >
        <Lit event={event} />
        {event.teams && (
          <>
            <TeamCrest team={event.teams.home} className="relative size-9" />
            <TeamCrest team={event.teams.away} className="relative size-9" />
          </>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[15px] font-medium leading-snug sm:text-base">
          {event.title}
        </span>
        <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
          {[event.competition, ...names.slice(0, 2)].join(" · ")}
        </span>
      </span>
    </Link>
  );
}
