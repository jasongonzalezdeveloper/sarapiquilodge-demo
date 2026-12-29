import type { AppState, Filters, Guest, ISODate, MealKey } from "../domain/types";
import { availableRooms, typeKey } from "../domain/availability";
import type { Draft } from "./bookings";

/** Reserva a medio hacer en el sitio público. Vive solo en esta pestaña. */
export interface BookingDraft {
  checkIn: ISODate;
  checkOut: ISODate;
  filters: Filters;
  rooms: { type: string; people: number }[];
  meals: MealKey[];
  agent: boolean;
  institution?: string;
  badge?: string;
  guest?: Guest;
}

const KEY = "sarapiqui-lodge-borrador";
const listeners = new Set<() => void>();
let cache: BookingDraft | null | undefined;

export function getDraft(): BookingDraft | null {
  if (cache === undefined) {
    try {
      cache = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as BookingDraft | null;
    } catch {
      cache = null;
    }
  }
  return cache;
}

export function saveDraft(draft: BookingDraft | null): void {
  cache = draft;
  try {
    if (draft) window.sessionStorage.setItem(KEY, JSON.stringify(draft));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Modo privado: queda en memoria.
  }
  listeners.forEach((l) => l());
}

export function subscribeDraft(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Asigna habitaciones concretas a lo que eligió el huésped. Null si ya no alcanza. */
export function resolveDraft(state: AppState, draft: BookingDraft): Draft | null {
  const free = availableRooms(state, draft);
  const used = new Set<string>();
  const rooms: Draft["rooms"] = [];
  for (const choice of draft.rooms) {
    const room = free.find((r) => !used.has(r.id) && typeKey(r) === choice.type);
    if (!room) return null;
    used.add(room.id);
    rooms.push({ roomId: room.id, people: choice.people });
  }
  if (rooms.length === 0) return null;
  return {
    checkIn: draft.checkIn,
    checkOut: draft.checkOut,
    filters: draft.filters,
    meals: draft.meals,
    rooms,
    agent: draft.agent
      ? { institution: draft.institution ?? "", badge: draft.badge ?? "" }
      : undefined,
  };
}
