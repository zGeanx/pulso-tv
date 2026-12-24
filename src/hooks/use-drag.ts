import { useEffect, useRef, type RefObject } from "react";

/** Folga antes de decidir se o dedo está arrastando ou só tocando. */
const SLOP = 10;
/** Faixa da borda em que o iPhone usa o gesto para voltar de página. */
const EDGE = 24;
/** Só os últimos instantes contam para a velocidade na soltura. */
const TRAIL_MS = 90;

interface DragOptions {
  axis: "x" | "y";
  enabled?: boolean;
  /** Deslocamento em px, 1:1 com o dedo. */
  onMove: (offset: number) => void;
  /** Velocidade em px/ms. */
  onEnd: (offset: number, velocity: number) => void;
}

/**
 * Arrasto com o dedo em um eixo. O elemento precisa de `touch-action` liberando o outro eixo ao
 * navegador, que então cancela o gesto sozinho quando a pessoa rola a página.
 */
export function useDrag(ref: RefObject<HTMLElement | null>, options: DragOptions) {
  const latest = useRef(options);
  latest.current = options;
  const { axis, enabled = true } = options;
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    const along = (event: PointerEvent) => (axis === "x" ? event.clientX : event.clientY);
    const across = (event: PointerEvent) => (axis === "x" ? event.clientY : event.clientX);
    let pointer: number | null = null;
    let dragging = false;
    let from = 0;
    let fromAcross = 0;
    let trail: { at: number; position: number }[] = [];

    function onDown(event: PointerEvent) {
      if (pointer !== null || event.pointerType === "mouse") return;
      if (axis === "x" && event.clientX < EDGE) return;
      pointer = event.pointerId;
      dragging = false;
      from = along(event);
      fromAcross = across(event);
      trail = [{ at: event.timeStamp, position: from }];
    }
    function onMove(event: PointerEvent) {
      if (event.pointerId !== pointer) return;
      const position = along(event);
      if (!dragging) {
        const sideways = Math.abs(across(event) - fromAcross);
        const distance = Math.abs(position - from);
        if (sideways > SLOP && sideways > distance) pointer = null;
        if (pointer === null || distance < SLOP) return;
        dragging = true;
        // A partir daqui: descontar a folga evita o salto no começo.
        from = position;
        element!.setPointerCapture(event.pointerId);
      }
      trail = trail.filter(({ at }) => event.timeStamp - at < TRAIL_MS);
      trail.push({ at: event.timeStamp, position });
      latest.current.onMove(position - from);
    }
    function onUp(event: PointerEvent) {
      if (event.pointerId !== pointer) return;
      pointer = null;
      if (!dragging) return;
      dragging = false;
      // Cancelado (ligação, gesto do sistema): volta para onde estava.
      const canceled = event.type === "pointercancel";
      const offset = canceled ? 0 : along(event) - from;
      const recent = trail.filter(({ at }) => event.timeStamp - at < TRAIL_MS);
      const [first, last] = [recent[0], recent.at(-1)];
      const elapsed = first && last ? last.at - first.at : 0;
      const velocity = elapsed > 0 ? (last!.position - first!.position) / elapsed : 0;
      latest.current.onEnd(offset, canceled ? 0 : velocity);
      // Soltar o dedo em cima de um link não é tocar nele.
      const swallow = (click: Event) => {
        click.preventDefault();
        click.stopPropagation();
      };
      element!.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => element!.removeEventListener("click", swallow, true), 50);
    }

    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onUp);
    return () => {
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onUp);
    };
  }, [ref, axis, enabled]);
}
