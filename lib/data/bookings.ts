import { availableRooms, capacity, holdsRoom, isRoomFree } from "../domain/availability";
import { addDays, addMonths, diffDays, TODAY } from "../domain/dates";
import { colones, longDate, nightsLabel } from "../domain/format";
import { applyExtension, extensionOptions, type ExtensionOption } from "../domain/extensions";
import { balance, bookingTotal, depositFor, paidTotal, quote, type Quote } from "../domain/pricing";
import type {
  AgentInfo, AppState, Booking, ClosureChoice, ExtensionStatus, Filters, Guest, ISODate,
  MealKey, Payment, PaymentMethod, Source, Stay,
} from "../domain/types";
import { getState, setState } from "./store";

export interface RoomChoice {
  roomId: string;
  people: number;
}

export interface Draft {
  checkIn: ISODate;
  checkOut: ISODate;
  rooms: RoomChoice[];
  meals: MealKey[];
  agent?: AgentInfo;
  filters: Filters;
}

const toStays = (draft: Draft): Stay[] =>
  draft.rooms.map((r) => ({ ...r, from: draft.checkIn, to: draft.checkOut }));

export function quoteDraft(state: AppState, draft: Draft): Quote {
  return quote({
    checkIn: draft.checkIn,
    checkOut: draft.checkOut,
    stays: toStays(draft),
    meals: draft.meals,
    agent: Boolean(draft.agent),
    rates: state.rates,
    offers: state.offers,
  });
}

export function getAvailability(checkIn: ISODate, checkOut: ISODate, filters: Filters) {
  return availableRooms(getState(), { checkIn, checkOut, filters });
}

export const findBooking = (state: AppState, idOrCode: string) =>
  state.bookings.find((b) => b.id === idOrCode || b.code === idOrCode.trim().toUpperCase());

function save(state: AppState, updated: Booking): Booking {
  setState({
    ...state,
    bookings: state.bookings.map((b) => (b.id === updated.id ? updated : b)),
  });
  return updated;
}

function mustFind(state: AppState, id: string): Booking {
  const found = findBooking(state, id);
  if (!found) throw new Error("No encontramos esa reserva.");
  return found;
}

const payment = (
  booking: Booking, amount: number, method: PaymentMethod, concept: Payment["concept"],
): Payment => ({
  id: `${booking.code}-${booking.payments.length + 1}`,
  date: TODAY,
  amount,
  method,
  concept,
});

export interface NewBooking extends Draft {
  guest: Guest;
  source: Source;
  /** Cómo se cobra el anticipo. "llegada" = efectivo al llegar. */
  deposit: "pasarela" | "sinpe" | "enlace" | "llegada";
}

export function createBooking(input: NewBooking): Booking {
  const state = getState();
  if (input.rooms.length === 0) throw new Error("Elija al menos una habitación.");
  if (input.checkIn < TODAY) throw new Error("La fecha de llegada ya pasó.");

  const free = availableRooms(state, input);
  for (const choice of input.rooms) {
    const room = free.find((r) => r.id === choice.roomId);
    if (!room) throw new Error(`La habitación ${choice.roomId} ya no está disponible.`);
    if (choice.people < 1 || choice.people > capacity(room)) {
      throw new Error(`La habitación ${choice.roomId} admite hasta ${capacity(room)} personas.`);
    }
  }

  const code = `SL-2027-${String(state.nextCode).padStart(4, "0")}`;
  const booking: Booking = {
    id: code,
    code,
    guest: input.guest,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    stays: toStays(input),
    meals: input.meals,
    agent: input.agent,
    filters: input.filters,
    source: input.source,
    status: "confirmada",
    terms: structuredClone({
      rates: state.rates,
      offers: state.offers,
      depositPercent: state.settings.depositPercent,
    }),
    payments: [],
    charges: [],
    createdAt: TODAY,
  };
  const deposit = depositFor(bookingTotal(booking), booking.terms.depositPercent);
  if (input.deposit === "pasarela" || input.deposit === "sinpe") {
    booking.payments.push(payment(booking, deposit, input.deposit, "anticipo"));
  }
  if (input.deposit === "enlace") booking.paymentLinkPending = true;

  setState({ ...state, bookings: [...state.bookings, booking], nextCode: state.nextCode + 1 });
  return booking;
}

/** Simula que el huésped pagó el enlace que se le envió. */
export function markLinkPaid(id: string): Booking {
  const state = getState();
  const b = mustFind(state, id);
  const deposit = depositFor(bookingTotal(b), b.terms.depositPercent);
  return save(state, {
    ...b,
    paymentLinkPending: false,
    payments: [...b.payments, payment(b, deposit, "enlace", "anticipo")],
  });
}

export function registerPayment(id: string, amount: number, method: PaymentMethod): Booking {
  const state = getState();
  const b = mustFind(state, id);
  const value = Math.min(amount, balance(b));
  if (value <= 0) return b;
  return save(state, {
    ...b,
    paymentLinkPending: false,
    payments: [...b.payments, payment(b, value, method, "saldo")],
  });
}

export interface CheckInData {
  idNumber: string;
  plate?: string;
  /** null = se cobra al salir */
  method: PaymentMethod | null;
}

export function checkIn(id: string, data: CheckInData): Booking {
  const state = getState();
  const b = mustFind(state, id);
  if (b.status !== "confirmada") throw new Error("Esta reserva no está pendiente de llegada.");
  if (b.checkIn > TODAY) throw new Error(`La llegada es el ${longDate(b.checkIn)}.`);
  for (const stay of b.stays.filter((s) => s.from === b.checkIn)) {
    const room = state.rooms.find((r) => r.id === stay.roomId)!;
    if (room.cleaning !== "lista") throw new Error(`La habitación ${room.number} no está limpia todavía.`);
    const occupant = state.bookings.find(
      (o) =>
        o.id !== b.id && o.status === "hospedado" && o.stays.some((s) => s.roomId === room.id),
    );
    if (occupant) {
      throw new Error(`La ${room.number} todavía está ocupada por ${occupant.guest.name}.`);
    }
  }
  const updated: Booking = {
    ...b,
    status: "hospedado",
    guest: { ...b.guest, idNumber: data.idNumber, plate: data.plate || b.guest.plate },
  };
  const due = balance(b);
  if (data.method && due > 0) {
    const p = payment(b, due, data.method, "saldo");
    updated.payments = [...b.payments, p];
    updated.checkInPaymentId = p.id;
  }
  return save(state, updated);
}

export function undoCheckIn(id: string): Booking {
  const state = getState();
  const b = mustFind(state, id);
  if (b.status !== "hospedado") return b;
  return save(state, {
    ...b,
    status: "confirmada",
    payments: b.payments.filter((p) => p.id !== b.checkInPaymentId),
    checkInPaymentId: undefined,
  });
}

/** Si no presenta el carnet al llegar, se cobra la tarifa normal. */
export function removeAgentRate(id: string): Booking {
  const state = getState();
  return save(state, { ...mustFind(state, id), agent: undefined });
}

export function addCharge(id: string, label: string, amount: number): Booking {
  const state = getState();
  const b = mustFind(state, id);
  const charge = { id: `${b.code}-c${b.charges.length + 1}`, label, amount };
  return save(state, { ...b, charges: [...b.charges, charge] });
}

export function removeCharge(id: string, chargeId: string): Booking {
  const state = getState();
  const b = mustFind(state, id);
  return save(state, { ...b, charges: b.charges.filter((c) => c.id !== chargeId) });
}

export function checkOut(id: string, method: PaymentMethod | null): Booking {
  const state = getState();
  const b = mustFind(state, id);
  if (b.status !== "hospedado") throw new Error("Esta persona no está hospedada.");
  const due = balance(b);
  if (due > 0 && !method) throw new Error("Falta cobrar el saldo.");

  // Si sale antes de la fecha, las noches que no usa quedan libres en el calendario.
  const leaving = TODAY < b.checkOut ? TODAY : b.checkOut;
  const updated: Booking = {
    ...b,
    status: "finalizada",
    payments: due > 0 && method ? [...b.payments, payment(b, due, method, "saldo")] : b.payments,
  };
  const used = new Set(b.stays.filter((s) => s.to >= leaving && s.from <= leaving).map((s) => s.roomId));

  setState({
    ...state,
    bookings: state.bookings.map((o) => (o.id === b.id ? updated : o)),
    rooms: state.rooms.map((r) => (used.has(r.id) ? { ...r, cleaning: "por_limpiar" } : r)),
    extensions: state.extensions.filter((e) => e.bookingId !== b.id || e.status !== "pendiente"),
  });
  return updated;
}

/** Horas completas antes de la llegada: la cancelación es gratis hasta 72 horas antes. */
export function cancellationOutcome(b: Booking) {
  const free = diffDays(TODAY, b.checkIn) >= 3;
  const paid = paidTotal(b);
  return {
    free,
    paid,
    message: free
      ? `Se reembolsa el anticipo de ${colones(paid)} menos la comisión del cobro.`
      : `Faltan menos de 72 horas: los ${colones(paid)} quedan como crédito por 6 meses (hasta ${addMonths(TODAY, 6).slice(0, 7)}).`,
  };
}

export function cancelBooking(id: string): Booking {
  const state = getState();
  const b = mustFind(state, id);
  if (!holdsRoom(b)) return b;
  const updated: Booking = { ...b, status: "cancelada", cancelledAt: TODAY, paymentLinkPending: false };
  setState({
    ...state,
    bookings: state.bookings.map((o) => (o.id === b.id ? updated : o)),
    extensions: state.extensions.filter((e) => e.bookingId !== b.id || e.status !== "pendiente"),
  });
  return updated;
}

export function changeRoom(id: string, fromRoom: string, toRoom: string): Booking {
  const state = getState();
  const b = mustFind(state, id);
  const target = state.rooms.find((r) => r.id === toRoom);
  const stay = b.stays.find((s) => s.roomId === fromRoom);
  if (!target || !stay) throw new Error("No se pudo cambiar la habitación.");
  if (target.status !== "activa" || capacity(target) < stay.people) {
    throw new Error("Esa habitación no sirve para esta reserva.");
  }
  if (!isRoomFree(state, toRoom, b.checkIn, b.checkOut, b.id)) {
    throw new Error("Esa habitación ya está reservada en esas fechas.");
  }
  const stays = b.stays.map((s) => (s.roomId === fromRoom ? { ...s, roomId: toRoom } : s));
  const moved = b.status === "hospedado";
  setState({
    ...state,
    bookings: state.bookings.map((o) => (o.id === b.id ? { ...b, stays } : o)),
    rooms: moved
      ? state.rooms.map((r) => (r.id === fromRoom ? { ...r, cleaning: "por_limpiar" } : r))
      : state.rooms,
  });
  return { ...b, stays };
}

/** Cambia las fechas conservando las habitaciones y los precios de la reserva. */
export function changeDates(id: string, checkIn: ISODate): Booking {
  const state = getState();
  const b = mustFind(state, id);
  const checkOut = addDays(checkIn, diffDays(b.checkIn, b.checkOut));
  if (checkIn < TODAY) throw new Error("Elija una fecha a partir de hoy.");
  const rooms: string[] = [];
  const stays: Stay[] = [];
  const free = availableRooms(state, { checkIn, checkOut, filters: b.filters }, b.id);
  for (const stay of b.stays.filter((s) => s.from === b.checkIn)) {
    const target =
      free.find((r) => r.id === stay.roomId) ??
      free.find((r) => capacity(r) >= stay.people && !rooms.includes(r.id));
    if (!target) throw new Error("No hay habitaciones suficientes en esas fechas.");
    rooms.push(target.id);
    stays.push({ roomId: target.id, people: stay.people, from: checkIn, to: checkOut });
  }
  return save(state, { ...b, checkIn, checkOut, stays });
}

export function requestExtension(id: string, newCheckOut: ISODate): void {
  const state = getState();
  const b = mustFind(state, id);
  if (!holdsRoom(b)) throw new Error("Esta reserva ya no se puede extender.");
  if (newCheckOut <= b.checkOut) throw new Error("Elija una fecha después de su salida.");
  setState({
    ...state,
    extensions: [
      ...state.extensions.filter((e) => e.bookingId !== b.id),
      {
        id: `ext-${b.code}-${newCheckOut}`,
        bookingId: b.id,
        newCheckOut,
        status: "pendiente",
        createdAt: TODAY,
      },
    ],
  });
}

export function resolveExtension(requestId: string, option: ExtensionOption): void {
  const state = getState();
  const request = state.extensions.find((e) => e.id === requestId);
  if (!request) return;
  const booking = mustFind(state, request.bookingId);
  // Se recalcula por si cambió algo desde que se abrió la pantalla.
  const current = extensionOptions(state, booking, request.newCheckOut).find((o) => o.id === option.id);
  if (!current) throw new Error("La disponibilidad cambió. Revise las opciones otra vez.");

  const bookings = applyExtension(state, booking.id, current);
  const after = bookings.find((b) => b.id === booking.id)!;
  const moved = Object.values(current.changes);
  const answer = [
    `Aprobado: ${nightsLabel(current.nights)} más, hasta el ${longDate(current.newCheckOut)}.`,
    moved.length ? `Pasará a la habitación ${moved.join(" y ")}.` : "Sigue en su habitación.",
    `Saldo pendiente: ${colones(balance(after))}.`,
  ].join(" ");

  setState({
    ...state,
    bookings,
    extensions: state.extensions.map((e) =>
      e.id === requestId ? { ...e, status: "aprobada", answer } : e,
    ),
  });
}

export function declineExtension(requestId: string, status: Exclude<ExtensionStatus, "pendiente" | "aprobada">): void {
  const state = getState();
  const request = state.extensions.find((e) => e.id === requestId);
  if (!request) return;
  const b = mustFind(state, request.bookingId);
  const answers = {
    lista_espera: "Quedó en lista de espera. Le avisamos por WhatsApp si se libera una habitación.",
    aliado: `No tenemos habitación esas noches. Le recomendamos ${state.settings.allies[0]?.name ?? "un hospedaje cercano"}.`,
    sin_cupo: "No hay disponibilidad para esas noches. Su reserva actual no cambia.",
  };
  setState({
    ...state,
    extensions: state.extensions.map((e) =>
      e.id === requestId ? { ...e, status, answer: answers[status] } : e,
    ),
    waitlist:
      status === "lista_espera"
        ? [
            ...state.waitlist,
            {
              id: `w-${request.id}`,
              name: b.guest.name,
              phone: b.guest.phone,
              from: b.checkOut,
              to: request.newCheckOut,
              people: b.stays.reduce((n, s) => (s.to === b.checkOut ? n + s.people : n), 0),
            },
          ]
        : state.waitlist,
  });
}

export function joinWaitlist(name: string, phone: string, from: ISODate, to: ISODate, people: number): void {
  const state = getState();
  setState({
    ...state,
    waitlist: [...state.waitlist, { id: `w-${state.waitlist.length + 1}-${from}`, name, phone, from, to, people }],
  });
}

export function chooseClosureOption(id: string, choice: ClosureChoice): Booking {
  const state = getState();
  const b = mustFind(state, id);
  return save(state, { ...b, closureChoice: choice });
}

export function setRoomCleaning(roomId: string, cleaning: AppState["rooms"][number]["cleaning"]): void {
  const state = getState();
  setState({
    ...state,
    rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, cleaning } : r)),
  });
}
