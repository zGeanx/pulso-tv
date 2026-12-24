import { createFileRoute } from "@tanstack/react-router";
import { BrandGrid } from "@/components/channel-cards";
import { Bone, Empty, Filters, Retry, SearchField } from "@/components/pieces";
import { useChannelBrowser } from "@/hooks/use-catalog";
type ChannelSearch = {
  categoria?: string | undefined;
};
export const Route = createFileRoute("/canais")({
  validateSearch: (search: Record<string, unknown>): ChannelSearch => ({
    categoria:
      typeof search["categoria"] === "string" ? (search["categoria"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Canais | Pulso TV" },
      { name: "description", content: "Explore a grade completa de canais do Pulso TV." },
      { property: "og:title", content: "Canais | Pulso TV" },
      {
        property: "og:description",
        content: "Explore a grade completa de canais do Pulso TV.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChannelsPage,
});
function ChannelsPage() {
  const browser = useChannelBrowser();
  return (
    <div className="wrap pt-6 lg:pt-10">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="wide text-[34px] font-semibold leading-none lg:text-5xl">Canais</h1>
        <SearchField
          value={browser.query}
          onChange={browser.setQuery}
          label="Canal ou programa"
          className="lg:w-[340px]"
        />
      </div>
      <div className="mb-8 mt-5">
        <Filters
          label="Filtrar por categoria"
          items={[
            { key: null as string | null, label: "Todos", count: browser.total },
            ...browser.categories.map(({ name, count }) => ({ key: name, label: name, count })),
          ]}
          value={browser.category}
          onPick={browser.setCategory}
        />
      </div>
      {browser.loading ? (
        <div
          className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 md:gap-4"
          aria-busy="true"
          aria-label="Carregando"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Bone key={i} className="col-span-2 h-[150px] md:h-[230px]" />
          ))}
        </div>
      ) : browser.error ? (
        <Empty title="Os canais não carregaram" text="Verifique sua conexão e tente de novo.">
          <Retry onClick={browser.refetch} />
        </Empty>
      ) : browser.brands.length === 0 ? (
        <Empty
          title="Nenhum canal com esse nome"
          text="Tente outro termo ou escolha outra categoria."
        >
          <button
            type="button"
            onClick={() => browser.setQuery("")}
            className="btn btn-primary press"
          >
            Limpar busca
          </button>
        </Empty>
      ) : (
        <>
          <BrandGrid brands={browser.brands} live={browser.live} />
          {browser.hidden > 0 && (
            <button
              type="button"
              onClick={browser.showMore}
              className="btn press mx-auto mt-10 flex"
            >
              Mostrar mais canais
            </button>
          )}
        </>
      )}
    </div>
  );
}
