import { addDays, nightsBetween, overlaps, TODAY } from "./dates";
import type { AppState, Booking, Filters, ISODate, Room } from "./types";

export const capacity = (room: Pick<Room, "beds">) => (room.beds === 1 ? 2 : 4);

/** Solo las reservas vigentes ocupan habitaciones. */
export const holdsRoom = (b: Booking) => b.status === "confirmada" || b.status === "hospedado";

export function matchesFilters(room: Room, filters: Filters): boolean {
  return (!filters.ac || room.ac) && (!filters.shower || room.shower);
}

export function isClosedNight(state: AppState, night: ISODate): boolean {
  const c = state.closure;
  return Boolean(c && night >= c.from && (c.until === null || night < c.until));
}

export function isClosedRange(state: AppState, from: ISODate, to: ISODate): boolean {
  return nightsBetween(from, to).some((n) => isClosedNight(state, n));
}

export function bookingsInRoom(
  state: AppState,
  roomId: string,
  from: ISODate,
  to: ISODate,
  ignoreBookingId?: string,
): Booking[] {
  return state.bookings.filter(
    (b) =>
      b.id !== ignoreBookingId &&
      holdsRoom(b) &&
      b.stays.some((s) => s.roomId === roomId && overlaps(s.from, s.to, from, to)),
  );
}

export function isRoomFree(
  state: AppState,
  roomId: string,
  from: ISODate,
  to: ISODate,
  ignoreBookingId?: string,
): boolean {
  return bookingsInRoom(state, roomId, from, to, ignoreBookingId).length === 0;
}

export interface Search {
  checkIn: ISODate;
  checkOut: ISODate;
  filters: Filters;
}

export function availableRooms(state: AppState, search: Search, ignoreBookingId?: string): Room[] {
  const { checkIn, checkOut, filters } = search;
  if (checkOut <= checkIn || isClosedRange(state, checkIn, checkOut)) return [];
  return state.rooms.filter(
    (r) =>
      r.status === "activa" &&
      matchesFilters(r, filters) &&
      isRoomFree(state, r.id, checkIn, checkOut, ignoreBookingId),
  );
}

export interface RoomType {
  key: string;
  beds: 1 | 2;
  shower: boolean;
  ac: boolean;
  floor: 1 | 2;
  capacity: number;
  /** Habitaciones libres de este tipo en las fechas buscadas. */
  free: Room[];
  total: number;
}

export const typeKey = (r: Pick<Room, "beds" | "shower" | "ac" | "floor">) =>
  `${r.floor}-${r.beds}-${r.shower ? 1 : 0}-${r.ac ? 1 : 0}`;

/** Agrupa las habitaciones libres por características, para mostrar cuántas quedan. */
export function roomTypes(state: AppState, search: Search): RoomType[] {
  const types = new Map<string, RoomType>();
  for (const room of availableRooms(state, search)) {
    const key = typeKey(room);
    if (!types.has(key)) {
      types.set(key, {
        key,
        beds: room.beds,
        shower: room.shower,
        ac: room.ac,
        floor: room.floor,
        capacity: capacity(room),
        free: [],
        total: state.rooms.filter((r) => r.status === "activa" && typeKey(r) === key).length,
      });
    }
    types.get(key)!.free.push(room);
  }
  return [...types.values()].sort(
    (a, b) => a.capacity - b.capacity || Number(b.ac) - Number(a.ac) || a.floor - b.floor,
  );
}

export type DayState = "pasado" | "cerrado" | "lleno" | "libre";

export function dayState(state: AppState, night: ISODate, filters: Filters): DayState {
  if (night < TODAY) return "pasado";
  if (isClosedNight(state, night)) return "cerrado";
  const free = availableRooms(state, { checkIn: night, checkOut: addDays(night, 1), filters });
  return free.length === 0 ? "lleno" : "libre";
}
