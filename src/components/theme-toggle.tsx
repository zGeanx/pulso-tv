import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { EASE_OUT, reducedMotion } from "@/lib/motion";
import { supportsPageTransitions } from "@/lib/page-transition";
import { applyTheme, readDocumentTheme, syncBarColor, type Theme } from "@/lib/theme";

/** O tema novo se abre em círculo a partir do botão. */
function openFrom(x: number, y: number, change: () => void) {
  if (!supportsPageTransitions || reducedMotion()) return change();
  const root = document.documentElement;
  root.dataset["themeChange"] = "";
  const transition = document.startViewTransition(change);
  const reveal = () => {
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 480, easing: EASE_OUT, pseudoElement: "::view-transition-new(root)" },
    );
  };
  // Se o navegador pular a transição, o tema já trocou do mesmo jeito.
  transition.ready.then(reveal, () => {});
  void transition.finished.finally(() => delete root.dataset["themeChange"]);
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    const saved = readDocumentTheme();
    setTheme(saved);
    syncBarColor(saved);
  }, []);
  const next: Theme = theme === "light" ? "dark" : "light";
  const label = next === "light" ? "Usar tema claro" : "Usar tema escuro";
  const Icon = next === "light" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={(event) => {
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
        openFrom(left + width / 2, top + height / 2, () => {
          flushSync(() => setTheme(next));
          applyTheme(next);
        });
      }}
      aria-label={label}
      title={label}
      className={className}
    >
      <Icon className="size-5" />
    </button>
  );
}
