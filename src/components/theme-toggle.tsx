import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { applyTheme, readDocumentTheme, syncBarColor, type Theme } from "@/lib/theme";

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
      onClick={() => {
        setTheme(next);
        applyTheme(next);
      }}
      aria-label={label}
      title={label}
      className={className}
    >
      <Icon className="size-5" />
    </button>
  );
}
