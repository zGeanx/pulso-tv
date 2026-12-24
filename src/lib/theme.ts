export type Theme = "dark" | "light";
const STORAGE_KEY = "pulso-theme";
/** Igual ao --background de cada tema: é a cor da barra de status no celular. */
const BAR_COLOR: Record<Theme, string> = { dark: "#0b0e13", light: "#f3f5f8" };

export function readDocumentTheme(): Theme {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

/** A meta nasce escura no servidor; quem entra no tema claro precisa dela trocada. */
export function syncBarColor(theme: Theme) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[theme]);
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("light", theme === "light");
  syncBarColor(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Navegação privada pode bloquear; o tema vale só nesta página.
  }
}

export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})==="light")document.documentElement.classList.add("light")}catch(e){}`;
