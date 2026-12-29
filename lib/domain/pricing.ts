import { diffDays } from "./dates";
import type { Booking, MealKey, Offer, PersonRates, Rates, Stay } from "./types";

export const MEAL_KEYS: MealKey[] = ["desayuno", "almuerzo", "cena"];

export function nightlyRate(rates: PersonRates, people: number): number {
  const index = Math.min(Math.max(Math.round(people), 1), 4) - 1;
  return rates[index];
}

export interface QuoteInput {
  checkIn: string;
  checkOut: string;
  stays: Stay[];
  meals: MealKey[];
  agent: boolean;
  rates: Rates;
  offers: Offer[];
}

export interface Discount {
  label: string;
  amount: number;
}

export interface MealLine {
  key: MealKey;
  people: number;
  nights: number;
  unit: number;
  amount: number;
}

export interface Quote {
  nights: number;
  people: number;
  rooms: number;
  lodgingBase: number;
  /** Solo una: las ofertas y la tarifa de agente no se suman. */
  discount: Discount | null;
  lodging: number;
  mealLines: MealLine[];
  mealsTotal: number;
  total: number;
}

function lodgingFor(stays: Stay[], rates: PersonRates): number {
  return stays.reduce(
    (sum, s) => sum + Math.max(0, diffDays(s.from, s.to)) * nightlyRate(rates, s.people),
    0,
  );
}

export function quote(input: QuoteInput): Quote {
  const nights = Math.max(0, diffDays(input.checkIn, input.checkOut));
  const first = input.stays.filter((s) => s.from === input.checkIn);
  const rooms = first.length;
  const people = first.reduce((sum, s) => sum + s.people, 0);
  const lodgingBase = lodgingFor(input.stays, input.rates.perNight);

  const candidates: Discount[] = input.offers
    .filter((o) => o.active && (o.condition === "noches" ? nights : rooms) >= o.min)
    .map((o) => ({
      label: `${o.name} (${o.percent}% menos)`,
      amount: Math.round((lodgingBase * o.percent) / 100),
    }));

  if (input.agent && input.rates.agent.enabled) {
    candidates.push({
      label: "Tarifa agente de gobierno",
      amount: lodgingBase - lodgingFor(input.stays, input.rates.agent.perNight),
    });
  }

  const discount = candidates
    .filter((c) => c.amount > 0)
    .reduce<Discount | null>((best, c) => (!best || c.amount > best.amount ? c : best), null);

  const mealLines = MEAL_KEYS.filter((key) => input.meals.includes(key)).map((key) => ({
    key,
    people,
    nights,
    unit: input.rates.meals[key],
    amount: input.rates.meals[key] * people * nights,
  }));
  const mealsTotal = mealLines.reduce((sum, l) => sum + l.amount, 0);
  const lodging = lodgingBase - (discount?.amount ?? 0);

  return {
    nights, people, rooms, lodgingBase, discount, lodging,
    mealLines, mealsTotal, total: lodging + mealsTotal,
  };
}

export function bookingQuote(booking: Booking): Quote {
  return quote({
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    stays: booking.stays,
    meals: booking.meals,
    agent: Boolean(booking.agent),
    rates: booking.terms.rates,
    offers: booking.terms.offers,
  });
}

export function chargesTotal(booking: Booking): number {
  return booking.charges.reduce((sum, c) => sum + c.amount, 0);
}

export function bookingTotal(booking: Booking): number {
  return bookingQuote(booking).total + chargesTotal(booking);
}

export function paidTotal(booking: Booking): number {
  return booking.payments.reduce(
    (sum, p) => sum + (p.concept === "reembolso" ? -p.amount : p.amount),
    0,
  );
}

export function balance(booking: Booking): number {
  if (booking.status === "cancelada" || booking.status === "no_show") return 0;
  return Math.max(0, bookingTotal(booking) - paidTotal(booking));
}

export function depositFor(total: number, percent: number): number {
  return Math.round((total * percent) / 100);
}
