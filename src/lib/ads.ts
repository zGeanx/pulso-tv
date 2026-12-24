/**
 * Intervalo mínimo, em minutos, entre duas abas de anúncio. Aumente para incomodar menos, diminua
 * para exibir mais. Vale por aparelho e continua contando ao trocar de página ou recarregar.
 */
const PAUSE_MINUTES = { phone: 8, desktop: 4 };

const TAG_URL = "https://quge5.com/88/tag.min.js";
const TAG_ZONE = "300616";
const STORAGE_KEY = "pulso-ad-last";
/** Até quando depois do toque o navegador ainda deixa uma aba abrir sozinha. */
const OPENING_MS = 5000;
const GESTURES = new Set([
  "click",
  "auxclick",
  "mousedown",
  "mouseup",
  "pointerdown",
  "pointerup",
  "touchstart",
  "touchend",
]);

let lastAd = 0;
let lastAllowedGesture = 0;

function paused(): boolean {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  const minutes = phone ? PAUSE_MINUTES.phone : PAUSE_MINUTES.desktop;
  const elapsed = Date.now() - lastAd;
  // Relógio do aparelho atrasado: tempo negativo não pode travar o anúncio para sempre.
  return elapsed >= 0 && elapsed < minutes * 60_000;
}

function markOpened() {
  lastAd = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, String(lastAd));
  } catch {
    // Navegação privada pode bloquear; a pausa vale só nesta página.
  }
}

/** O anúncio escuta os toques na página inteira. Na pausa, só as escutas dele deixam de rodar. */
function gateGestures() {
  const { addEventListener, removeEventListener } = EventTarget.prototype;
  const gated = new WeakMap<object, EventListener>();
  const isPage = (target: unknown) =>
    target === window ||
    target === document ||
    target === document.documentElement ||
    target === document.body;

  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (!listener || !GESTURES.has(type) || !isPage(this ?? window)) {
      return addEventListener.call(this, type, listener, options);
    }
    let wrapped = gated.get(listener);
    if (!wrapped) {
      wrapped = function (this: unknown, event: Event) {
        if (paused()) return;
        lastAllowedGesture = Date.now();
        if (typeof listener === "function") listener.call(this as EventTarget, event);
        else listener.handleEvent(event);
      };
      gated.set(listener, wrapped);
    }
    addEventListener.call(this, type, wrapped, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    const wrapped = listener && GESTURES.has(type) && isPage(this ?? window) && gated.get(listener);
    removeEventListener.call(this, type, wrapped || listener, options);
  };
}

function gateWindowOpen() {
  const open = window.open;
  window.open = function (...args) {
    if (paused()) return null;
    const opened = open.apply(window, args);
    if (opened) markOpened();
    return opened;
  };
}

/** Pega a aba aberta por outro caminho: a página perde a vez logo depois de um toque liberado. */
function watchOpenings() {
  const onLeave = () => {
    if (Date.now() - lastAllowedGesture > OPENING_MS) return;
    // Tocar no player também tira o foco da janela, mas não abre nada nosso.
    if (!document.hidden && document.activeElement?.tagName === "IFRAME") return;
    if (!paused()) markOpened();
  };
  document.addEventListener("visibilitychange", () => document.hidden && onLeave());
  window.addEventListener("blur", onLeave);
}

/**
 * Carrega o Monetag com limite de frequência. Só pode rodar depois da hidratação: aí o React já
 * registrou as escutas dele, e toda escuta de toque nova na página inteira é do anúncio.
 * `onBlocked` roda quando o script não carrega, que é o que um bloqueador provoca.
 */
export function startAds(onBlocked: () => void) {
  if (document.querySelector(`script[data-zone="${TAG_ZONE}"]`)) return;
  try {
    lastAd = Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    lastAd = 0;
  }
  watchOpenings();
  gateGestures();
  gateWindowOpen();
  const tag = document.createElement("script");
  tag.src = TAG_URL;
  tag.dataset["zone"] = TAG_ZONE;
  tag.dataset["cfasync"] = "false";
  tag.async = true;
  // shortcut: o Monetag fora do ar também cai aqui; trocar se o aviso aparecer para quem não bloqueia.
  tag.onerror = () => navigator.onLine && onBlocked();
  document.body.append(tag);
}
