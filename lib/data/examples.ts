import type { Guest, Room } from "../domain/types";

/** Datos con los que vienen llenos los formularios, para recorrer la demo sin escribir. */
export const EXAMPLE_GUEST: Guest = {
  name: "Jorge Rodríguez",
  phone: "8888 0000",
  email: "jorge.rodriguez@ejemplo.com",
  idNumber: "1-0000-0000",
  arrivalTime: "6 p. m.",
  companyId: "3-101-000000",
};

/** Persona que reserva por teléfono o WhatsApp en el panel. */
export const EXAMPLE_CALLER = { name: "Karla Méndez", phone: "8888 0000" };

export const EXAMPLE_AGENT = { institution: "Ministerio de Salud", badge: "Carnet de ejemplo" };

/** Reserva sembrada que sirve para probar Mi reserva. */
export const EXAMPLE_CODE = "SL-2027-0114";

export const EXAMPLE_PLATE = "ABC 123";
export const EXAMPLE_CHARGE = "4500";
export const EXAMPLE_OFFER = "Semana de trabajo";
export const EXAMPLE_ALLY = { name: "Cabinas vecinas (ejemplo)", phone: "8888 0000" };

/** Siguiente número libre en el piso. */
export function nextRoomNumber(rooms: Room[], floor: 1 | 2): string {
  const used = rooms.filter((r) => r.floor === floor).map((r) => Number(r.number) || 0);
  return String(Math.max(floor * 100, ...used) + 1);
}
