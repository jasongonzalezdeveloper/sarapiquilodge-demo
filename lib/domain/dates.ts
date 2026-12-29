import type { ISODate } from "./types";

/** "Hoy" es fijo en la demo para que los ejemplos tengan sentido: lunes 11 de enero de 2027. */
export const TODAY: ISODate = "2027-01-11";

const DAY = 86_400_000;

function toUtc(date: ISODate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): ISODate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isISODate(value: unknown): value is ISODate {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    fromUtc(toUtc(value)) === value
  );
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromUtc(toUtc(date) + days * DAY);
}

export function diffDays(from: ISODate, to: ISODate): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY);
}

/** Noches de una estadía: desde la llegada hasta el día antes de la salida. */
export function nightsBetween(from: ISODate, to: ISODate): ISODate[] {
  const count = Math.max(0, diffDays(from, to));
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

export function overlaps(aFrom: ISODate, aTo: ISODate, bFrom: ISODate, bTo: ISODate): boolean {
  return aFrom < bTo && bFrom < aTo;
}

/** 0 = lunes ... 6 = domingo */
export function weekday(date: ISODate): number {
  return (new Date(toUtc(date)).getUTCDay() + 6) % 7;
}

export function startOfMonth(date: ISODate): ISODate {
  return `${date.slice(0, 7)}-01`;
}

export function addMonths(date: ISODate, months: number): ISODate {
  const [y, m] = date.split("-").map(Number);
  return fromUtc(Date.UTC(y, m - 1 + months, 1));
}

export function daysInMonth(date: ISODate): number {
  const [y, m] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
