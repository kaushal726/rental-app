import { useSyncExternalStore } from "react";

const desktop = window.matchMedia("(min-width: 1024px)");

function subscribe(onChange: () => void) {
  desktop.addEventListener("change", onChange);
  return () => desktop.removeEventListener("change", onChange);
}

export function useDesktop() {
  return useSyncExternalStore(subscribe, () => desktop.matches);
}
