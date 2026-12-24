import { createFileRoute, Link } from "@tanstack/react-router";
import { ChannelLogo } from "@/components/channel-logo";
import { Lit } from "@/components/match-cards";
import { Empty, Live, Retry } from "@/components/pieces";
import { TeamCrest } from "@/components/team-crest";
import { WatchBones, WatchDetails, WatchTitle } from "@/components/watch-page";
import { PlayerFrame, PlayerTools, usePlayer } from "@/components/watch-player";
import { useCountdown, useEventPage, useNow } from "@/hooks/use-catalog";
import { labelFromSlug, type ApiSportEvent } from "@/lib/api";
import { channelName, eventWhen } from "@/lib/guide";
export const Route = createFileRoute("/_watch/evento/$eventId")({
  head: ({ params }) => {
    const label = labelFromSlug(params.eventId);
    const title = `${label} | Pulso TV`;
    const description = `Assista ${label} no Pulso TV.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: EventPage,
});
function EventPage() {
  const { eventId } = Route.useParams();
  const page = useEventPage(eventId);
  if (page.loading) return <WatchBones />;
  if (!page.event && page.failed) {
    return (
      <Empty title="O jogo não carregou" text="Verifique sua conexão e tente de novo.">
        <Retry onClick={page.refetch} />
      </Empty>
    );
  }
  if (!page.event) {
    return (
      <Empty title="Este jogo saiu da agenda" text="A transmissão terminou ou o endereço mudou.">
        <Link to="/agenda" className="btn btn-primary press">
          Ver agenda
        </Link>
      </Empty>
    );
  }
  return <EventWatch key={eventId} {...page} event={page.event} />;
}
function EventWatch({
  event,
  channels,
  previous,
  following,
  settled,
}: ReturnType<typeof useEventPage> & { event: ApiSportEvent }) {
  const player = usePlayer(event.title, event.embeds, settled);
  const step = (item: ApiSportEvent | undefined) =>
    item && { kind: "evento" as const, id: item.id, name: item.title };
  return (
    <>
      <div className="watch-light">
        <Lit event={event} beams />
      </div>
      <PlayerFrame player={player} />
      <WatchTitle
        title={event.title}
        sub={event.competition}
        art={
          event.teams && (
            <span className="flex shrink-0 -space-x-2">
              <TeamCrest team={event.teams.home} className="morph-home size-11 lg:size-16" />
              <TeamCrest team={event.teams.away} className="morph-away size-11 lg:size-16" />
            </span>
          )
        }
      >
        <EventStatus event={event} />
      </WatchTitle>
      <PlayerTools player={player} previous={step(previous)} following={step(following)} />
      <WatchDetails label={channels.length > 0 ? "Canais que passam e ajuda" : "Ajuda com o sinal"}>
        {event.description && (
          <p className="max-w-[68ch] leading-relaxed text-secondary">
            {event.description.replace(/\*/g, "")}
          </p>
        )}
        {channels.length > 0 && (
          <section>
            <h2 className="mb-2 font-semibold">Canais que passam este jogo</h2>
            <ul className="flex flex-wrap gap-2">
              {channels.map((channel) => (
                <li key={channel.id}>
                  <Link
                    to="/canal/$channelId"
                    params={{ channelId: channel.id }}
                    className="press flex h-14 items-center gap-3 rounded-xl bg-card pl-2 pr-4 font-medium hover:bg-muted"
                  >
                    <ChannelLogo channel={channel} brand className="h-10 w-16" />
                    {channelName(channel)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </WatchDetails>
    </>
  );
}
function EventStatus({ event }: { event: ApiSportEvent }) {
  const when = eventWhen(event, useNow());
  const countdown = useCountdown(event);
  if (when.status === "live") {
    return (
      <>
        <Live className="text-sm lg:text-base" />
        <p className="text-[13px] text-secondary lg:text-sm">{when.relative}</p>
      </>
    );
  }
  if (when.status === "finished") return <p className="text-sm text-secondary">Encerrado</p>;
  return (
    <>
      <p className="wide text-lg font-semibold leading-tight tabular-nums lg:text-2xl">
        {countdown ? <Ticker text={countdown} /> : when.time}
      </p>
      <p className="text-[13px] text-secondary lg:text-sm">
        {countdown ? `começa às ${when.time}` : when.day}
      </p>
    </>
  );
}
/** Só o dígito que muda se mexe. */
function Ticker({ text }: { text: string }) {
  return (
    <span className="inline-flex" aria-label={text} role="timer">
      {[...text].map((char, index) => (
        // A posição conta do fim, para "10:00" virar "9:59" sem trocar tudo de lugar.
        <span key={`${text.length - index}${char}`} className="tick" aria-hidden>
          {char}
        </span>
      ))}
    </span>
  );
}
