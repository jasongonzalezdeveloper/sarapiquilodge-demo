import type { AppState } from "../domain/types";
import { seedState, STATE_VERSION } from "./seed";

/**
 * Único lugar que toca localStorage. Para pasar a una API con PostgreSQL basta con
 * reemplazar este archivo y las funciones de `bookings.ts` y `settings.ts`.
 */
const KEY = "sarapiqui-lodge-demo";

let cache: AppState | null = null;
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function load(): AppState {
  try {
    const raw = storage()?.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch {
    // Datos dañados: se vuelve a los de ejemplo.
  }
  return seedState();
}

export function getState(): AppState {
  cache ??= load();
  return cache;
}

export function setState(next: AppState): void {
  cache = next;
  try {
    storage()?.setItem(KEY, JSON.stringify(next));
  } catch {
    // Sin espacio o en modo privado: la demo sigue funcionando en memoria.
  }
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function resetData(): void {
  setState(seedState());
}
