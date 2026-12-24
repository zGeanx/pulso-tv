import { createFileRoute, Link } from "@tanstack/react-router";
import { BrandGrid } from "@/components/channel-cards";
import { HomeStage, type StageItem } from "@/components/home-stage";
import { MatchPoster, MatchRow } from "@/components/match-cards";
import { Bone, Empty, Retry, Section } from "@/components/pieces";
import { useHome } from "@/hooks/use-catalog";
import { groupBrands, groupByDay, type Brand } from "@/lib/guide";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pulso TV | Canais e eventos ao vivo" },
      {
        name: "description",
        content: "Assista canais, programas e eventos esportivos ao vivo no Pulso TV.",
      },
      { property: "og:title", content: "Pulso TV | Canais e eventos ao vivo" },
      {
        property: "og:description",
        content: "Assista canais, programas e eventos esportivos ao vivo no Pulso TV.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
const STAGE_ITEMS = 5;
const moreLink = "press shrink-0 py-2 text-sm font-medium text-secondary hover:text-foreground";
/** Marcas que enchem três fileiras de quatro; as numeradas ocupam duas colunas. */
function threeRows(brands: Brand[]): Brand[] {
  let left = 12;
  return brands.filter(({ channels }) => {
    const size = channels.length > 1 ? 2 : 1;
    if (size > left) return false;
    left -= size;
    return true;
  });
}
function Index() {
  const home = useHome();
  if (home.loading) return <HomeBones />;
  if (home.error) {
    return (
      <Empty title="Não deu para carregar" text="Verifique sua conexão e tente de novo.">
        <Retry onClick={home.refetch} />
      </Empty>
    );
  }
  const games = [...home.live, ...home.upcoming];
  const items: StageItem[] = games.length
    ? games.slice(0, STAGE_ITEMS).map((event) => ({ event }))
    : home.onAir.map((channel) => ({ channel }));
  const [next, ...later] = groupByDay(home.upcoming);
  return (
    <>
      <HomeStage items={items} onRetry={home.gamesFailed ? home.refetch : null} />

      {next && (
        <Section
          title={next.day === "Hoje" ? "Hoje ainda" : next.day}
          more={
            <Link to="/agenda" className={moreLink}>
              Agenda completa
            </Link>
          }
        >
          <div className="rail posters">
            {next.events.map((event) => (
              <MatchPoster key={event.id} event={event} />
            ))}
          </div>
        </Section>
      )}

      <Section
        title="Canais de esporte"
        more={
          <Link to="/canais" search={{ categoria: "Esportes" }} className={moreLink}>
            Todos os {home.sports.length || ""} canais
          </Link>
        }
      >
        {home.loadingChannels ? (
          <div className="grid gap-4 md:grid-cols-2" aria-label="Carregando canais">
            {[0, 1, 2, 3].map((i) => (
              <Bone key={i} className="h-[150px] md:h-[230px]" />
            ))}
          </div>
        ) : (
          <div className="lights">
            <BrandGrid
              brands={threeRows(groupBrands(home.sportsCards))}
              live={home.liveByChannel}
            />
          </div>
        )}
      </Section>

      {later.slice(0, 2).map(({ day, events }) => (
        <Section key={day} title={day}>
          <div className="-mx-2 grid gap-x-8 gap-y-1 lg:grid-cols-2">
            {events.slice(0, 6).map((event) => (
              <MatchRow key={event.id} event={event} />
            ))}
          </div>
        </Section>
      ))}

      <Section title="Outros canais">
        <nav
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
          aria-label="Categorias"
        >
          {home.categories
            .filter(({ name }) => name !== "Esportes")
            .map(({ name, count }) => (
              <Link
                key={name}
                to="/canais"
                search={{ categoria: name }}
                className="press flex min-h-16 flex-col justify-center rounded-xl bg-card px-4 py-3 hover:bg-muted"
              >
                <span className="font-medium leading-tight">{name}</span>
                <span className="text-[13px] tabular-nums text-muted-foreground">
                  {count} canais
                </span>
              </Link>
            ))}
        </nav>
      </Section>
    </>
  );
}
function HomeBones() {
  return (
    <div className="wrap pt-6" aria-busy="true" aria-label="Carregando">
      <Bone className="h-[62svh]" />
      <div className="mt-12 flex gap-4 overflow-hidden">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bone key={i} className="aspect-[4/5] w-[236px] shrink-0 lg:w-[268px]" />
        ))}
      </div>
    </div>
  );
}
