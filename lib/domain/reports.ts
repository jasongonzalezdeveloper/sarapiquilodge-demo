import { addDays, diffDays, nightsBetween, TODAY } from "./dates";
import { MEAL_KEYS, bookingQuote, chargesTotal, nightlyRate } from "./pricing";
import type {
  AppState, Booking, Floor, ISODate, MealKey, PaymentMethod, Source,
} from "./types";

export interface Period {
  from: ISODate;
  /** Exclusiva. */
  to: ISODate;
}

const counts = (b: Booking) => b.status !== "cancelada" && b.status !== "no_show";

export interface Report {
  nightsSold: number;
  nightsAvailable: number;
  occupancy: number;
  lodgingRevenue: number;
  mealRevenue: number;
  extraRevenue: number;
  revenue: number;
  adr: number;
  revpar: number;
  byFloor: Record<Floor, number>;
  byMethod: Record<PaymentMethod, number>;
  bySource: Record<Source, number>;
  bookings: number;
  cancellations: number;
  noShows: number;
  averageStay: number;
  meals: Record<MealKey, number>;
}

export function buildReport(state: AppState, period: Period): Report {
  const nights = nightsBetween(period.from, period.to);
  const inPeriod = (d: ISODate) => d >= period.from && d < period.to;
  const rooms = state.rooms.filter((r) => r.status !== "inactiva");
  const floorOf = new Map(state.rooms.map((r) => [r.id, r.floor]));

  const sold: Record<Floor, number> = { 1: 0, 2: 0 };
  let lodgingRevenue = 0;
  let mealRevenue = 0;
  let extraRevenue = 0;
  const meals: Record<MealKey, number> = { desayuno: 0, almuerzo: 0, cena: 0 };
  const bySource: Record<Source, number> = { web: 0, whatsapp: 0, telefono: 0 };
  const byMethod: Record<PaymentMethod, number> = { pasarela: 0, sinpe: 0, efectivo: 0, enlace: 0 };
  let bookings = 0;
  let stayNights = 0;
  let cancellations = 0;
  let noShows = 0;

  for (const b of state.bookings) {
    for (const p of b.payments) {
      if (inPeriod(p.date)) byMethod[p.method] += p.concept === "reembolso" ? -p.amount : p.amount;
    }
    if (inPeriod(b.checkIn)) {
      if (b.status === "cancelada") cancellations += 1;
      if (b.status === "no_show") noShows += 1;
    }
    if (!counts(b)) continue;

    const q = bookingQuote(b);
    // La oferta se reparte en partes iguales entre las noches de la reserva.
    const factor = q.lodgingBase > 0 ? q.lodging / q.lodgingBase : 0;
    for (const stay of b.stays) {
      for (const night of nightsBetween(stay.from, stay.to)) {
        if (!inPeriod(night)) continue;
        sold[floorOf.get(stay.roomId) ?? 1] += 1;
        lodgingRevenue += nightlyRate(b.terms.rates.perNight, stay.people) * factor;
      }
    }
    const overlapNights = nightsBetween(b.checkIn, b.checkOut).filter(inPeriod).length;
    if (overlapNights > 0 && q.nights > 0) {
      mealRevenue += (q.mealsTotal * overlapNights) / q.nights;
      for (const line of q.mealLines) meals[line.key] += line.people * overlapNights;
    }
    if (inPeriod(b.checkIn)) {
      bookings += 1;
      stayNights += diffDays(b.checkIn, b.checkOut);
      bySource[b.source] += 1;
      extraRevenue += chargesTotal(b);
    }
  }

  const nightsSold = sold[1] + sold[2];
  const nightsAvailable = rooms.length * nights.length;
  const ratio = (a: number, b: number) => (b > 0 ? a / b : 0);
  const floorRooms = (f: Floor) => rooms.filter((r) => r.floor === f).length * nights.length;

  return {
    nightsSold,
    nightsAvailable,
    occupancy: ratio(nightsSold, nightsAvailable),
    lodgingRevenue: Math.round(lodgingRevenue),
    mealRevenue: Math.round(mealRevenue),
    extraRevenue,
    revenue: Math.round(lodgingRevenue + mealRevenue) + extraRevenue,
    adr: Math.round(ratio(lodgingRevenue, nightsSold)),
    revpar: Math.round(ratio(lodgingRevenue, nightsAvailable)),
    byFloor: { 1: ratio(sold[1], floorRooms(1)), 2: ratio(sold[2], floorRooms(2)) },
    byMethod,
    bySource,
    bookings,
    cancellations,
    noShows,
    averageStay: ratio(stayNights, bookings),
    meals,
  };
}

/** Raciones para la cocina en un día: cuentan las personas que durmieron o duermen esa noche. */
export function kitchenFor(state: AppState, day: ISODate): Record<MealKey, number> {
  const total: Record<MealKey, number> = { desayuno: 0, almuerzo: 0, cena: 0 };
  for (const b of state.bookings.filter(counts)) {
    for (const key of MEAL_KEYS) {
      if (!b.meals.includes(key)) continue;
      // El desayuno es la mañana siguiente a la noche reservada.
      const night = key === "desayuno" ? addDays(day, -1) : day;
      total[key] += b.stays
        .filter((s) => s.from <= night && night < s.to)
        .reduce((n, s) => n + s.people, 0);
    }
  }
  return total;
}

export const PERIODS: { id: string; label: string; period: Period }[] = [
  { id: "semana", label: "Esta semana", period: { from: TODAY, to: addDays(TODAY, 7) } },
  { id: "enero", label: "Enero", period: { from: "2027-01-01", to: "2027-02-01" } },
  { id: "diciembre", label: "Diciembre", period: { from: "2026-12-01", to: "2027-01-01" } },
];

export function bookingsCsv(state: AppState, period: Period): string {
  const header = [
    "Código", "Huésped", "Llegada", "Salida", "Habitaciones", "Personas", "Origen",
    "Estado", "Total", "Pagado",
  ];
  const escape = (v: string | number) => {
    let text = String(v);
    // Evita que Excel interprete como fórmula lo que escribió un huésped.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = state.bookings
    .filter((b) => b.checkIn >= period.from && b.checkIn < period.to)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
    .map((b) => {
      const q = bookingQuote(b);
      const paid = b.payments.reduce((n, p) => n + (p.concept === "reembolso" ? -p.amount : p.amount), 0);
      return [
        b.code, b.guest.name, b.checkIn, b.checkOut,
        b.stays.map((s) => s.roomId).join(" / "), q.people, b.source, b.status,
        q.total + chargesTotal(b), paid,
      ];
    });
  return [header, ...rows].map((r) => r.map(escape).join(",")).join("\r\n");
}

export const isToday = (d: ISODate) => d === TODAY;
