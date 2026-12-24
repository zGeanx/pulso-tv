import type { MouseEvent } from "react";
import { reducedMotion } from "@/lib/motion";

const isWatch = (path: string) => /^\/(canal|evento)\//.test(path);
/** Ordem das abas, para a página nova chegar do lado certo. */
const ORDER = ["/", "/agenda", "/canais"];

interface Change {
  fromLocation?: { pathname: string } | undefined;
  toLocation: { pathname: string };
  pathChanged: boolean;
}

/** O gesto de voltar do iPhone já anima a página; animar de novo mostraria a troca duas vezes. */
let animatedByBrowser = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (event) => {
    animatedByBrowser = event.hasUAVisualTransition;
  });
}

/** Tipo da transição entre páginas; false = troca seca. */
export function transitionTypes({ fromLocation, toLocation, pathChanged }: Change) {
  const done = animatedByBrowser;
  animatedByBrowser = false;
  if (done || !fromLocation || !pathChanged || document.hidden || reducedMotion()) return false;
  const [from, to] = [fromLocation.pathname, toLocation.pathname];
  // Zapping é para ser instantâneo.
  if (isWatch(from) && isWatch(to)) return false;
  if (isWatch(to)) return ["open"];
  if (isWatch(from)) return ["close"];
  return [ORDER.indexOf(to) < ORDER.indexOf(from) ? "back" : "forward"];
}

/** Sem suporte a tipos não dá para distinguir o zapping, então fica tudo seco. */
export const supportsPageTransitions =
  typeof CSS !== "undefined" && CSS.supports("selector(:active-view-transition-type(a))");

/**
 * Batiza a arte e os escudos do que foi tocado com os mesmos nomes que o player e o título usam na
 * página de assistir. É o que faz o navegador transformar um no outro.
 */
export function markMorph(event: MouseEvent<HTMLElement>) {
  for (const old of event.currentTarget.querySelectorAll<HTMLElement>("[data-named]")) {
    old.style.viewTransitionName = "";
    delete old.dataset["named"];
  }
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
  if (!link || !isWatch(link.pathname) || isWatch(window.location.pathname)) return;
  const scope = link.closest(".stage") ?? link;
  const name = (element: Element | null | undefined, value: string) => {
    if (!(element instanceof HTMLElement)) return;
    element.style.viewTransitionName = value;
    element.dataset["named"] = "";
  };
  name(scope.querySelector("[data-morph]"), "match");
  const [home, away] = scope.querySelectorAll(".crest");
  name(home, "crest-home");
  name(away, "crest-away");
}
