import { bookingsInRoom, capacity, isClosedRange, isRoomFree } from "./availability";
import { addDays, diffDays } from "./dates";
import type { AppState, Booking, Filters, ISODate, Room, Stay } from "./types";

export interface Move {
  bookingId: string;
  guestName: string;
  fromRoom: string;
  toRoom: string;
}

export interface ExtensionOption {
  id: string;
  kind: "misma" | "reacomodar" | "cambiar" | "parcial";
  newCheckOut: ISODate;
  nights: number;
  recommended: boolean;
  /** Otras reservas (que aún no llegan) que cambian de habitación. */
  moves: Move[];
  /** Habitación a la que pasa quien extiende, por habitación actual. */
  changes: Record<string, string>;
  title: string;
  detail: string;
}

const roomById = (state: AppState, id: string) => state.rooms.find((r) => r.id === id)!;

/** Tramos que terminan el día de salida: las habitaciones que se quieren conservar. */
export function lastStays(booking: Booking): Stay[] {
  return booking.stays.filter((s) => s.to === booking.checkOut);
}

/** Misma capacidad, y el aire y la ducha que se pidieron. */
export function isEquivalent(candidate: Room, original: Room, filters: Filters): boolean {
  return (
    candidate.id !== original.id &&
    candidate.status === "activa" &&
    capacity(candidate) === capacity(original) &&
    (!filters.ac || candidate.ac) &&
    (!filters.shower || candidate.shower)
  );
}

/** Habitaciones ocupadas por otros en las noches que se quieren agregar. */
export function extensionConflicts(state: AppState, booking: Booking, newCheckOut: ISODate) {
  return lastStays(booking)
    .map((stay) => ({
      stay,
      room: roomById(state, stay.roomId),
      others: bookingsInRoom(state, stay.roomId, booking.checkOut, newCheckOut, booking.id),
    }))
    .filter((c) => c.others.length > 0 || c.room.status !== "activa");
}

function planReassign(state: AppState, booking: Booking, newCheckOut: ISODate): Move[] | null {
  const moves: Move[] = [];
  const taken: Stay[] = [];
  for (const { room, others } of extensionConflicts(state, booking, newCheckOut)) {
    if (room.status !== "activa") return null;
    for (const other of others) {
      // A quien ya está hospedado no se le mueve por la extensión de otra persona.
      if (other.status !== "confirmada") return null;
      for (const stay of other.stays.filter((s) => s.roomId === room.id)) {
        // Primero las habitaciones del mismo piso.
        const sorted = [...state.rooms].sort(
          (a, b) => Number(b.floor === room.floor) - Number(a.floor === room.floor),
        );
        const target = sorted.find(
          (r) =>
            isEquivalent(r, room, other.filters) &&
            capacity(r) >= stay.people &&
            isRoomFree(state, r.id, stay.from, stay.to, other.id) &&
            // La habitación destino no puede ser una que se está extendiendo.
            !lastStays(booking).some((s) => s.roomId === r.id) &&
            !taken.some((t) => t.roomId === r.id && t.from < stay.to && stay.from < t.to),
        );
        if (!target) return null;
        taken.push({ ...stay, roomId: target.id });
        moves.push({
          bookingId: other.id,
          guestName: other.guest.name,
          fromRoom: room.id,
          toRoom: target.id,
        });
      }
    }
  }
  return moves;
}

function changeCandidates(state: AppState, booking: Booking, newCheckOut: ISODate, room: Room): Room[] {
  return state.rooms
    .filter(
      (r) =>
        isEquivalent(r, room, booking.filters) &&
        !lastStays(booking).some((s) => s.roomId === r.id) &&
        isRoomFree(state, r.id, booking.checkOut, newCheckOut, booking.id),
    )
    .sort((a, b) => Number(b.floor === room.floor) - Number(a.floor === room.floor));
}

/**
 * Opciones para extender, en orden de preferencia. Una reserva confirmada
 * nunca se cancela para extender a otra.
 */
export function extensionOptions(
  state: AppState,
  booking: Booking,
  newCheckOut: ISODate,
): ExtensionOption[] {
  if (newCheckOut <= booking.checkOut) return [];
  const nights = diffDays(booking.checkOut, newCheckOut);
  const closed = isClosedRange(state, booking.checkOut, newCheckOut);
  const conflicts = closed ? [] : extensionConflicts(state, booking, newCheckOut);
  const base = { newCheckOut, nights, moves: [] as Move[], changes: {} as Record<string, string> };
  const options: ExtensionOption[] = [];

  if (!closed && conflicts.length === 0) {
    return [
      {
        ...base,
        id: "misma",
        kind: "misma",
        recommended: true,
        title: "Extender en la misma habitación",
        detail: "La habitación está libre. No hay que mover a nadie.",
      },
    ];
  }

  if (!closed) {
    const moves = planReassign(state, booking, newCheckOut);
    if (moves && moves.length > 0) {
      options.push({
        ...base,
        id: "reacomodar",
        kind: "reacomodar",
        recommended: true,
        moves,
        title: "Reacomodar",
        detail: `${moves
          .map((m) => `Pasar a ${m.guestName}, que aún no llega, a la ${m.toRoom}.`)
          .join(" ")} ${booking.guest.name} no se mueve.`,
      });
    }

    // Cambiar de habitación a quien ya está (o está por llegar).
    const perRoom = conflicts.map((c) => ({
      from: c.room,
      candidates: changeCandidates(state, booking, newCheckOut, c.room),
    }));
    const variants = Math.min(2, ...perRoom.map((p) => p.candidates.length));
    for (let i = 0; i < variants; i++) {
      const changes: Record<string, string> = {};
      for (const { from, candidates } of perRoom) {
        const pick = candidates.find((_, j) => j >= i && !Object.values(changes).includes(candidates[j].id));
        if (pick) changes[from.id] = pick.id;
      }
      if (Object.keys(changes).length !== perRoom.length) continue;
      const list = Object.values(changes).join(" y ");
      options.push({
        ...base,
        id: `cambiar-${list}`,
        kind: "cambiar",
        recommended: options.length === 0,
        changes,
        title: `Cambiar a la ${list}`,
        detail: `${booking.guest.name} se cambia el día de la salida original. Mismas comodidades y mismo precio.`,
      });
    }
  }

  for (let partial = nights - 1; partial >= 1; partial--) {
    const end = addDays(booking.checkOut, partial);
    if (isClosedRange(state, booking.checkOut, end)) continue;
    if (extensionConflicts(state, booking, end).length === 0) {
      options.push({
        ...base,
        id: "parcial",
        kind: "parcial",
        recommended: options.length === 0,
        newCheckOut: end,
        nights: partial,
        title: partial === 1 ? "Solo 1 noche extra" : `Solo ${partial} noches extra`,
        detail: "En la misma habitación, hasta donde está libre.",
      });
      break;
    }
  }

  return options;
}

/** Aplica la opción elegida y devuelve las reservas actualizadas. */
export function applyExtension(state: AppState, bookingId: string, option: ExtensionOption): Booking[] {
  return state.bookings.map((b) => {
    const moves = option.moves.filter((m) => m.bookingId === b.id);
    if (moves.length) {
      return {
        ...b,
        stays: b.stays.map((s) => {
          const move = moves.find((m) => m.fromRoom === s.roomId);
          return move ? { ...s, roomId: move.toRoom } : s;
        }),
      };
    }
    if (b.id !== bookingId) return b;
    const added: Stay[] = [];
    const stays = b.stays.map((s) => {
      if (s.to !== b.checkOut) return s;
      const target = option.changes[s.roomId];
      if (!target) return { ...s, to: option.newCheckOut };
      added.push({ roomId: target, from: b.checkOut, to: option.newCheckOut, people: s.people });
      return s;
    });
    return { ...b, checkOut: option.newCheckOut, stays: [...stays, ...added] };
  });
}
