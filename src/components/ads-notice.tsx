import { useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { startAds } from "@/lib/ads";

const STORAGE_KEY = "pulso-adblock-notice";
const QUIET_DAYS = 7;

/** No máximo uma vez por semana, contando de quando apareceu, e não de quando foi fechado. */
function due(): boolean {
  try {
    const last = Number(localStorage.getItem(STORAGE_KEY)) || 0;
    if (Date.now() - last < QUIET_DAYS * 86_400_000) return false;
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
    return true;
  } catch {
    // Sem onde lembrar que já apareceu, o aviso voltaria a cada página.
    return false;
  }
}

/** Carrega os anúncios e, se um bloqueador impedir, pede para liberar o site. Só no computador. */
export function AdsNotice() {
  const [show, setShow] = useState(false);
  const watching = useRouterState({
    select: (state) => /^\/(canal|evento)\//.test(state.location.pathname),
  });
  useEffect(() => {
    startAds(() => {
      const computer = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
      if (computer && due()) setShow(true);
    });
  }, []);
  // Nunca por cima do vídeo nem dos controles dele.
  if (!show || watching) return null;
  return (
    <aside
      role="status"
      className="toast fixed bottom-3 left-3 z-40 flex items-center gap-2 rounded-xl border bg-card py-1 pl-4 pr-1 text-sm shadow-[0_8px_24px_rgb(0_0_0/0.25)] max-lg:hidden"
    >
      <p>
        <strong className="font-semibold">Os anúncios mantêm o Pulso TV no ar.</strong>{" "}
        <span className="text-secondary">Se puder, libere o site no seu bloqueador</span>
      </p>
      <button
        type="button"
        onClick={() => setShow(false)}
        aria-label="Fechar aviso"
        className="press grid size-9 shrink-0 place-items-center rounded-lg hover:bg-muted"
      >
        <X className="size-4" />
      </button>
    </aside>
  );
}
