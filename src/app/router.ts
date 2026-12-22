/* Small path router on the History API, under the app's base path.
 * Reloading any path works: Vite falls back to index.html, and GitHub Pages serves
 * 404.html (a copy of index.html, see vite-plugins/pagesFallback.ts).
 * Internal <a href> clicks are handled here, so links don't reload the page.
 */
import { useMemo, useSyncExternalStore } from "react";
import { afterClosingSheets } from "./sheetHistory";
import { parseRoute, routePath, type Route } from "./routes";

const BASE = import.meta.env.BASE_URL; // "/" locally, "/<repo>/" on GitHub Pages
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Marks history entries made by moving around inside the app. */
const IN_APP_STATE = { inApp: true };

/** True when the previous history entry is an app screen, so "back" can really go back. */
export function canGoBackInApp(): boolean {
  return (history.state as typeof IN_APP_STATE | null)?.inApp === true;
}

export function href(route: Route): string {
  return BASE + routePath(route);
}

export function navigate(route: Route, options: { replace?: boolean } = {}): void {
  afterClosingSheets(() => {
    if (options.replace) history.replaceState(history.state, "", href(route));
    else history.pushState(IN_APP_STATE, "", href(route));
    notify();
  });
}

export function useRoute(): Route {
  const path = useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => location.pathname);
  return useMemo(() => parseRoute(path, BASE), [path]);
}

window.addEventListener("popstate", notify);

document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const anchor = (e.target as Element | null)?.closest?.("a");
  if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  e.preventDefault();
  afterClosingSheets(() => {
    history.pushState(IN_APP_STATE, "", url.pathname);
    notify();
  });
});
