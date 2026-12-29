/** Consultas sobre "hoy" que usa el panel. Funciones puras. */
import { holdsRoom } from "./availability";
import { TODAY } from "./dates";
import { balance } from "./pricing";
import type { AppState, Booking, Room } from "./types";

const byRoom = (a: Booking, b: Booking) => a.stays[0].roomId.localeCompare(b.stays[0].roomId);

/** Reservas que deben hacer check-in. */
export const arrivals = (state: AppState) =>
  state.bookings
    .filter((b) => b.status === "confirmada" && b.checkIn <= TODAY && b.checkOut > TODAY)
    .sort(byRoom);

/** Hospedados que deben salir. */
export const departures = (state: AppState) =>
  state.bookings.filter((b) => b.status === "hospedado" && b.checkOut <= TODAY).sort(byRoom);

/** Habitaciones que la reserva usa en la fecha actual (o al llegar, si es futura). */
export function currentRooms(booking: Booking): string[] {
  const now = booking.stays.filter((s) => s.from <= TODAY && s.to > TODAY);
  const stays = now.length ? now : booking.stays.filter((s) => s.to === booking.checkOut);
  return [...new Set(stays.map((s) => s.roomId))];
}

/** Reserva que tiene la habitación esta noche. */
export const tonight = (state: AppState, roomId: string) =>
  state.bookings.find(
    (b) => holdsRoom(b) && b.stays.some((s) => s.roomId === roomId && s.from <= TODAY && s.to > TODAY),
  );

export function occupancyToday(state: AppState) {
  const active = state.rooms.filter((r) => r.status === "activa");
  return { occupied: active.filter((r) => tonight(state, r.id)).length, total: active.length };
}

export const toCollectToday = (state: AppState) =>
  [...arrivals(state), ...departures(state)].reduce((sum, b) => sum + balance(b), 0);

export type RoomNow =
  | "mantenimiento" | "sale_hoy" | "ocupada" | "llega_hoy" | "limpiando" | "por_limpiar" | "libre";

export function roomNow(state: AppState, room: Room): RoomNow {
  if (room.status !== "activa") return "mantenimiento";
  if (departures(state).some((b) => currentRooms(b).includes(room.id))) return "sale_hoy";
  const booking = tonight(state, room.id);
  if (booking?.status === "hospedado") return "ocupada";
  if (room.cleaning !== "lista") return room.cleaning;
  return booking ? "llega_hoy" : "libre";
}

export const pendingExtensions = (state: AppState) =>
  state.extensions.filter((e) => e.status === "pendiente");

export const unpaidLinks = (state: AppState) =>
  state.bookings.filter((b) => b.paymentLinkPending && b.status === "confirmada");
