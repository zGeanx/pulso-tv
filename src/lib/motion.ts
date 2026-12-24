/** Mesmas curvas do styles.css, para o que é animado por código. */
export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";

export function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Quanto mais se puxa além do limite, menos acompanha: para devagar em vez de travar. */
export function rubberband(overshoot: number, size: number): number {
  return (overshoot * size * 0.55) / (size + 0.55 * Math.abs(overshoot));
}

/** Onde o gesto ia parar, dada a velocidade na soltura (px/ms): um toque rápido vale como um longo. */
export function project(offset: number, velocity: number): number {
  return offset + velocity * 99;
}
