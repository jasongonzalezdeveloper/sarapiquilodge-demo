import { diffDays, weekday } from "./dates";
import type { BookingStatus, ISODate, MealKey, PaymentMethod, Room, Source } from "./types";

const WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre",
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const day = (d: ISODate) => Number(d.slice(8, 10));

export const monthName = (d: ISODate) => MONTHS[Number(d.slice(5, 7)) - 1];
export const monthTitle = (d: ISODate) => `${cap(monthName(d))} ${d.slice(0, 4)}`;
export const weekdayName = (d: ISODate) => WEEKDAYS[weekday(d)];

/** "Lun 11 ene" */
export const shortDate = (d: ISODate) =>
  `${cap(weekdayName(d).slice(0, 3))} ${day(d)} ${monthName(d).slice(0, 3)}`;

/** "lunes 11 de enero" */
export const longDate = (d: ISODate) => `${weekdayName(d)} ${day(d)} de ${monthName(d)}`;

/** "11 al 14 ene" o "30 ene al 2 feb" */
export function dateRange(from: ISODate, to: ISODate): string {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  const start = sameMonth ? `${day(from)}` : `${day(from)} ${monthName(from).slice(0, 3)}`;
  return `${start} al ${day(to)} ${monthName(to).slice(0, 3)}`;
}

export function colones(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}₡${String(Math.abs(Math.round(amount))).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const nightsLabel = (n: number) => plural(n, "noche");
export const peopleLabel = (n: number) => plural(n, "persona");

export const floorLabel = (floor: 1 | 2) => (floor === 1 ? "Primer piso" : "Segundo piso");

export function roomFeatures(room: Pick<Room, "beds" | "shower" | "ac">): string[] {
  return [
    plural(room.beds, "cama"),
    room.shower ? "Con ducha" : "Sin ducha",
    room.ac ? "Aire acondicionado" : "Sin aire",
  ];
}

export const MEAL_LABELS: Record<MealKey, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  cena: "Cena",
};

export const SOURCE_LABELS: Record<Source, string> = {
  web: "Página web",
  whatsapp: "WhatsApp",
  telefono: "Teléfono",
};

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  pasarela: "Pasarela (simulada)",
  sinpe: "SINPE Móvil",
  efectivo: "Efectivo",
  enlace: "Enlace de pago",
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  confirmada: "Confirmada",
  hospedado: "Hospedado",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
  no_show: "No se presentó",
};

export const nightsBetweenLabel = (from: ISODate, to: ISODate) => nightsLabel(diffDays(from, to));
