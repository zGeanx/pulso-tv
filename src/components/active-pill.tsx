import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const ACTIVE = '[aria-current="page"], [aria-pressed="true"], [data-shown="true"]';

/**
 * Marca da opção ativa, que desliza até a nova. É uma camada do tamanho do grupo recortada em volta
 * do item, então muda de lugar e de largura sem refazer o layout. O grupo precisa ser `relative` e
 * ter a classe `pill-group`; antes de medir, o próprio item mostra o fundo.
 */
export function ActivePill({ on, className }: { on: unknown; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const pill = ref.current;
    const group = pill?.parentElement;
    if (!pill || !group) return;
    const place = () => {
      const item = group.querySelector<HTMLElement>(ACTIVE);
      pill.hidden = !item;
      if (!item) return;
      pill.style.width = "0";
      const [width, height] = [group.scrollWidth, group.clientHeight];
      pill.style.width = `${width}px`;
      const { offsetLeft: left, offsetTop: top, offsetWidth, offsetHeight } = item;
      const right = width - left - offsetWidth;
      const bottom = height - top - offsetHeight;
      const radius = getComputedStyle(item).borderRadius;
      pill.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius})`;
      group.dataset["pill"] = "on";
    };
    place();
    // Só depois da primeira pintura: a marca não chega deslizando de lugar nenhum.
    const frame = requestAnimationFrame(() => pill.classList.add("pill-moves"));
    const observer = new ResizeObserver(place);
    observer.observe(group);
    // Uma contagem que ganha um dígito ou a fonte que chega depois mudam só o item.
    for (const item of group.children) if (item !== pill) observer.observe(item);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [on]);
  return <span ref={ref} aria-hidden className={cn("pill", className)} />;
}
