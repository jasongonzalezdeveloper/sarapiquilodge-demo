import { bookingsInRoom } from "../domain/availability";
import { addDays, TODAY } from "../domain/dates";
import type { AppState, ISODate, Offer, Rates, Room, Settings } from "../domain/types";
import { getState, setState } from "./store";

function patch(change: (state: AppState) => Partial<AppState>): void {
  const state = getState();
  setState({ ...state, ...change(state) });
}

/** Reservas vigentes que usan la habitación de hoy en adelante. */
export function futureBookings(state: AppState, roomId: string) {
  return bookingsInRoom(state, roomId, TODAY, addDays(TODAY, 3650));
}

export type RoomInput = Omit<Room, "id" | "cleaning">;

export function saveRoom(input: RoomInput, id?: string): void {
  const number = input.number.trim();
  if (!number) throw new Error("Escriba el número de la habitación.");
  if (getState().rooms.some((r) => r.number === number && r.id !== id)) {
    throw new Error(`Ya existe la habitación ${number}.`);
  }
  patch((s) => ({
    rooms: id
      ? s.rooms.map((r) => (r.id === id ? { ...r, ...input, number } : r))
      : [...s.rooms, { ...input, number, id: number, cleaning: "lista" as const }].sort((a, b) =>
          a.number.localeCompare(b.number),
        ),
  }));
}

export function saveRates(rates: Rates): void {
  const all = [...rates.perNight, ...rates.agent.perNight, ...Object.values(rates.meals)];
  if (all.some((n) => !Number.isFinite(n) || n < 0)) throw new Error("Revise los precios.");
  patch(() => ({ rates }));
}

export function saveOffers(offers: Offer[]): void {
  patch(() => ({ offers }));
}

export function saveSettings(settings: Settings): void {
  const percent = settings.depositPercent;
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error("El anticipo debe estar entre 0 y 100 %.");
  }
  patch(() => ({ settings }));
}

export function closeForFlood(until: ISODate | null, message?: string): void {
  patch(() => ({ closure: { from: TODAY, until, message: message?.trim() || undefined } }));
}

export function reopen(): void {
  patch(() => ({ closure: null }));
}
