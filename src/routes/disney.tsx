import { createFileRoute, Link } from "@tanstack/react-router";
import { Empty } from "@/components/pieces";
export const Route = createFileRoute("/disney")({
  head: () => ({
    meta: [
      { title: "Disney+ em breve | Pulso TV" },
      {
        name: "description",
        content: "Canais Disney+ em manutenção no Pulso TV. Em breve.",
      },
      { property: "og:title", content: "Disney+ em breve | Pulso TV" },
      {
        property: "og:description",
        content: "Canais Disney+ em manutenção no Pulso TV. Em breve.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DisneyPage,
});
function DisneyPage() {
  return (
    <Empty
      title="Disney+ em manutenção"
      text="Os canais Disney+ voltam assim que o sinal estiver disponível de novo."
    >
      <Link to="/canais" className="btn btn-primary press">
        Ver canais
      </Link>
      <Link to="/agenda" className="btn press">
        Ver agenda
      </Link>
    </Empty>
  );
}
