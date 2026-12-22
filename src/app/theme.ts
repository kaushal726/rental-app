/* Light or dark, chosen in Settings and saved on this phone. "system" follows the phone's
 * own setting. The result is written to <html data-theme>, which global.css reads. */
import { useSyncExternalStore } from "react";
import { THEME_COLOR, THEME_COLOR_DARK } from "./brand";

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = "rental_app_theme_v1";
const listeners = new Set<() => void>();
let inMemory: Theme = "system"; // fallback when storage is blocked

const isTheme = (value: unknown): value is Theme => THEMES.includes(value as Theme);

export function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isTheme(saved) ? saved : "system";
  } catch {
    return inMemory;
  }
}

const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function apply(): void {
  const theme = getTheme();
  const dark = theme === "dark" || (theme === "system" && prefersDark().matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? THEME_COLOR_DARK : THEME_COLOR);
}

export function setTheme(theme: Theme): void {
  inMemory = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage blocked: the choice lasts for this page load.
  }
  apply();
  listeners.forEach((l) => l());
}

/** Call once before the first render. */
export function setUpTheme(): void {
  apply();
  prefersDark().addEventListener("change", apply);
}

export function useTheme(): Theme {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, getTheme);
}
