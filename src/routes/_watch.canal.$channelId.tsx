import { createFileRoute, Link } from "@tanstack/react-router";
import { ChannelLogo } from "@/components/channel-logo";
import { MatchRow } from "@/components/match-cards";
import { Empty, Retry } from "@/components/pieces";
import { WatchBones, WatchDetails, WatchTitle } from "@/components/watch-page";
import { PlayerFrame, PlayerTools, usePlayer } from "@/components/watch-player";
import { useChannelPage, useNow } from "@/hooks/use-catalog";
import { labelFromSlug, type ApiChannel } from "@/lib/api";
import { channelStyle } from "@/lib/colors";
import { channelName, clock, programLine, programNow } from "@/lib/guide";
export const Route = createFileRoute("/_watch/canal/$channelId")({
  head: ({ params }) => {
    const label = labelFromSlug(params.channelId);
    const title = `${label} | Pulso TV`;
    const description = `Assista ${label} ao vivo no Pulso TV.`;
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
  component: ChannelPage,
});
function ChannelPage() {
  const { channelId } = Route.useParams();
  const page = useChannelPage(channelId);
  if (page.loading) return <WatchBones />;
  if (!page.channel && page.failed) {
    return (
      <Empty title="O canal não carregou" text="Verifique sua conexão e tente de novo.">
        <Retry onClick={page.refetch} />
      </Empty>
    );
  }
  if (!page.channel) {
    return (
      <Empty title="Canal não encontrado" text="Este sinal saiu do ar ou o endereço mudou.">
        <Link to="/canais" className="btn btn-primary press">
          Ver canais
        </Link>
      </Empty>
    );
  }
  return <ChannelWatch key={channelId} {...page} channel={page.channel} />;
}
function ChannelWatch({
  channel,
  games,
  previous,
  following,
  settled,
}: ReturnType<typeof useChannelPage> & { channel: ApiChannel }) {
  const now = useNow();
  const player = usePlayer(channel.name, channel.embeds, settled);
  const program = programNow(channel, now);
  const step = (item: ApiChannel | undefined) =>
    item && { kind: "canal" as const, id: item.id, name: channelName(item) };
  return (
    <>
      <div className="watch-light">
        <div className="ambient" style={channelStyle(channel)} />
      </div>
      <PlayerFrame player={player} />
      <WatchTitle
        title={channelName(channel)}
        sub={programLine(channel, now)}
        art={<ChannelLogo channel={channel} className="h-11 w-[72px] lg:h-16 lg:w-28" />}
      >
        {program && !program.offAir && (
          <p className="text-[13px] tabular-nums text-secondary lg:text-sm">
            até {clock(program.end)}
          </p>
        )}
      </WatchTitle>
      <PlayerTools player={player} previous={step(previous)} following={step(following)} />
      <WatchDetails label={program?.next ? "Programação e ajuda" : "Ajuda com o sinal"}>
        {(program?.description || program?.next) && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-10">
            {program.description && (
              <p className="line-clamp-5 max-w-[68ch] leading-relaxed text-secondary">
                {program.description}
              </p>
            )}
            {program.next && (
              <div>
                <h2 className="text-sm text-muted-foreground">
                  Depois{program.next.start ? `, às ${clock(program.next.start)}` : ""}
                </h2>
                <p className="mt-0.5 font-medium">{program.next.title}</p>
              </div>
            )}
          </div>
        )}
        {games.length > 0 && (
          <section>
            <h2 className="mb-2 font-semibold">Jogos neste canal</h2>
            <div className="-mx-2 grid gap-1">
              {games.map((event) => (
                <MatchRow key={event.id} event={event} showDay />
              ))}
            </div>
          </section>
        )}
      </WatchDetails>
    </>
  );
}
