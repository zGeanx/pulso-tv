import { createFileRoute, Link } from "@tanstack/react-router";
import { MatchRow } from "@/components/match-cards";
import { Bone, Empty, Filters, Retry, SearchField } from "@/components/pieces";
import { AGENDA_TABS, useAgenda } from "@/hooks/use-catalog";
export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda esportiva | Pulso TV" },
      {
        name: "description",
        content: "Jogos ao vivo, próximos eventos e resultados no Pulso TV.",
      },
      { property: "og:title", content: "Agenda esportiva | Pulso TV" },
      {
        property: "og:description",
        content: "Jogos ao vivo, próximos eventos e resultados no Pulso TV.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AgendaPage,
});
function AgendaPage() {
  const agenda = useAgenda();
  return (
    <div className="wrap pt-6 lg:pt-10">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="wide text-[34px] font-semibold leading-none lg:text-5xl">Agenda</h1>
        <SearchField
          value={agenda.query}
          onChange={agenda.setQuery}
          label="Time ou campeonato"
          className="lg:w-[340px]"
        />
      </div>
      <div className="mt-5">
        <Filters
          label="Filtrar por situação"
          items={AGENDA_TABS.map((tab) => ({ ...tab, count: agenda.counts[tab.key] }))}
          value={agenda.tab}
          onPick={agenda.setTab}
        />
      </div>
      {agenda.loading ? (
        <div className="mt-8 grid gap-3" aria-busy="true" aria-label="Carregando">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Bone key={i} className="h-[76px]" />
          ))}
        </div>
      ) : agenda.error ? (
        <Empty title="A agenda não carregou" text="Verifique sua conexão e tente de novo.">
          <Retry onClick={agenda.refetch} />
        </Empty>
      ) : agenda.groups.length === 0 ? (
        <NoGames agenda={agenda} />
      ) : (
        agenda.groups.map(({ day, events }) => (
          <section key={day} className="mt-10 grid gap-x-10 lg:grid-cols-[180px_minmax(0,1fr)]">
            <h2 className="wide sticky top-[var(--head-h)] z-10 -mx-4 self-start bg-background/95 px-4 py-2 text-xl font-semibold first-letter:uppercase lg:mx-0 lg:bg-transparent lg:px-0">
              {day}
            </h2>
            <div className="-mx-2 grid gap-1">
              {events.map((event) => (
                <MatchRow key={event.id} event={event} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
function NoGames({ agenda }: { agenda: ReturnType<typeof useAgenda> }) {
  if (agenda.query) {
    return (
      <Empty title="Nenhum jogo com esse nome" text="Confira o nome do time ou limpe a busca.">
        <button type="button" onClick={() => agenda.setQuery("")} className="btn btn-primary press">
          Limpar busca
        </button>
      </Empty>
    );
  }
  return (
    <Empty
      title="Nenhum jogo nesta lista"
      text="A agenda se atualiza sozinha assim que a próxima rodada sair."
    >
      <Link to="/canais" search={{ categoria: "Esportes" }} className="btn btn-primary press">
        Ver canais de esporte
      </Link>
      {agenda.tab !== "finished" && agenda.counts.finished > 0 && (
        <button type="button" onClick={() => agenda.setTab("finished")} className="btn press">
          Encerrados
        </button>
      )}
    </Empty>
  );
}
