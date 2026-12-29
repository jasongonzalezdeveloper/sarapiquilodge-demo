import { describe, expect, it } from "vitest";
import { seedState } from "../data/seed";
import { availableRooms, dayState, roomTypes } from "./availability";
import { TODAY } from "./dates";
import { applyExtension, extensionOptions } from "./extensions";
import { colones } from "./format";
import { balance, bookingTotal, paidTotal, quote } from "./pricing";
import type { AppState, Offer, Stay } from "./types";

const none = { ac: false, shower: false };
const state = seedState();

function price(stays: [number, number][], opts: { nights?: number; agent?: boolean; offers?: Offer[] } = {}) {
  const nights = opts.nights ?? 1;
  const checkOut = `2027-02-${String(1 + nights).padStart(2, "0")}`;
  const list: Stay[] = stays.map(([people], i) => ({
    roomId: String(i), people, from: "2027-02-01", to: checkOut,
  }));
  return quote({
    checkIn: "2027-02-01", checkOut, stays: list, meals: [],
    agent: opts.agent ?? false, rates: state.rates, offers: opts.offers ?? state.offers,
  });
}

describe("precios", () => {
  it("cobra por cantidad de personas", () => {
    expect([1, 2, 3, 4].map((n) => price([[n, 0]]).total)).toEqual([15000, 22000, 28000, 34000]);
  });

  it("suma cada habitación con sus personas", () => {
    expect(price([[1, 0], [3, 0]], { nights: 2 }).total).toBe((15000 + 28000) * 2);
  });

  it("aplica 10 % desde 7 noches y 8 % desde 3 habitaciones", () => {
    expect(price([[2, 0]], { nights: 7 }).total).toBe(Math.round(22000 * 7 * 0.9));
    expect(price([[2, 0], [2, 0], [2, 0]]).total).toBe(Math.round(66000 * 0.92));
    expect(price([[2, 0]], { nights: 6 }).discount).toBeNull();
  });

  it("no suma ofertas: usa la mejor para el huésped", () => {
    const q = price([[2, 0], [2, 0], [2, 0]], { nights: 7 });
    expect(q.total).toBe(Math.round(66000 * 7 * 0.9));
  });

  it("la tarifa de agente de gobierno no se suma con las ofertas", () => {
    expect(price([[2, 0]], { agent: true }).total).toBe(19000);
    const long = price([[2, 0]], { agent: true, nights: 7 });
    expect(long.total).toBe(19000 * 7);
    expect(long.discount?.label).toBe("Tarifa agente de gobierno");
  });

  it("las comidas son por persona y por noche, sin descuento", () => {
    const q = quote({
      checkIn: "2027-02-01", checkOut: "2027-02-08",
      stays: [{ roomId: "101", people: 2, from: "2027-02-01", to: "2027-02-08" }],
      meals: ["desayuno", "cena"], agent: false, rates: state.rates, offers: state.offers,
    });
    expect(q.mealsTotal).toBe((3500 + 4500) * 2 * 7);
    expect(q.total).toBe(q.lodging + q.mealsTotal);
  });

  it("formatea colones con espacio de miles", () => {
    expect(colones(15000)).toBe("₡15 000");
    expect(colones(1234567)).toBe("₡1 234 567");
  });
});

describe("disponibilidad", () => {
  const search = { checkIn: "2027-01-11", checkOut: "2027-01-14", filters: none };

  it("excluye las habitaciones ocupadas en alguna de las noches", () => {
    const ids = availableRooms(state, search).map((r) => r.id);
    expect(ids).not.toContain("203"); // llega Carlos hoy
    expect(ids).not.toContain("104");
    expect(ids).toContain("204");
  });

  it("el día de salida queda libre para otra llegada", () => {
    // Familia Vega sale hoy de la 106 y Esteban Castro llega el jueves 14.
    expect(availableRooms(state, search).map((r) => r.id)).toContain("106");
    expect(availableRooms(state, { ...search, checkOut: "2027-01-15" }).map((r) => r.id)).not.toContain("106");
  });

  it("filtra por aire y ducha", () => {
    const rooms = availableRooms(state, { ...search, filters: { ac: true, shower: true } });
    expect(rooms.length).toBeGreaterThan(0);
    expect(rooms.every((r) => r.ac && r.shower)).toBe(true);
  });

  it("agrupa por características y cuenta cuántas quedan", () => {
    for (const type of roomTypes(state, search)) {
      expect(type.free.length).toBeLessThanOrEqual(type.total);
    }
  });

  it("marca los días llenos y cerrados", () => {
    expect(dayState(state, "2027-01-22", none)).toBe("lleno");
    expect(dayState(state, "2027-01-10", none)).toBe("pasado");
    const closed: AppState = { ...state, closure: { from: TODAY, until: "2027-01-18" } };
    expect(dayState(closed, "2027-01-17", none)).toBe("cerrado");
    expect(dayState(closed, "2027-01-18", none)).toBe("libre");
    expect(availableRooms(closed, search)).toEqual([]);
  });

  it("una habitación en mantenimiento no se ofrece", () => {
    const changed: AppState = {
      ...state,
      rooms: state.rooms.map((r) => (r.id === "204" ? { ...r, status: "mantenimiento" } : r)),
    };
    expect(availableRooms(changed, search).map((r) => r.id)).not.toContain("204");
  });
});

describe("extensiones", () => {
  const carlos = state.bookings.find((b) => b.code === "SL-2027-0114")!;
  const options = extensionOptions(state, carlos, "2027-01-16");

  it("propone primero reacomodar a quien no ha llegado, sin cambiar su precio", () => {
    expect(options.map((o) => o.kind)).toContain("reacomodar");
    expect(options[0].kind).toBe("reacomodar");
    const ana = state.bookings.find((b) => b.guest.name === "Ana Solís")!;
    const after = applyExtension(state, carlos.id, options[0]);
    const anaAfter = after.find((b) => b.id === ana.id)!;
    expect(anaAfter.status).toBe("confirmada");
    expect(anaAfter.stays[0].roomId).not.toBe("203");
    expect(bookingTotal(anaAfter)).toBe(bookingTotal(ana));
    expect(after.find((b) => b.id === carlos.id)!.checkOut).toBe("2027-01-16");
  });

  it("también ofrece cambiar de habitación y extender menos noches", () => {
    expect(options.some((o) => o.kind === "cambiar")).toBe(true);
    const partial = extensionOptions(state, carlos, "2027-01-17");
    expect(partial.length).toBeGreaterThan(0);
  });

  it("al cambiar de habitación no altera las noches ya reservadas", () => {
    const option = options.find((o) => o.kind === "cambiar")!;
    const after = applyExtension(state, carlos.id, option).find((b) => b.id === carlos.id)!;
    expect(after.stays).toHaveLength(2);
    expect(after.stays[0]).toEqual(carlos.stays[0]);
    expect(after.stays[1]).toMatchObject({ from: "2027-01-14", to: "2027-01-16" });
    expect(bookingTotal(after)).toBe(bookingTotal(carlos) + 2 * (22000 + 2 * 3500));
  });
});

describe("datos de ejemplo", () => {
  it("no tienen reservas vigentes que choquen en la misma habitación", () => {
    const stays = state.bookings
      .filter((b) => b.status !== "cancelada" && b.status !== "no_show")
      .flatMap((b) => b.stays);
    const clashes = stays.filter((a, i) =>
      stays.some((b, j) => j > i && a.roomId === b.roomId && a.from < b.to && b.from < a.to),
    );
    expect(clashes).toEqual([]);
  });

  it("dejan el hospedaje con huéspedes pero sin llenar", () => {
    const occupied = new Set(
      state.bookings
        .filter((b) => b.status === "confirmada" || b.status === "hospedado")
        .flatMap((b) => b.stays)
        .filter((s) => s.from <= TODAY && TODAY < s.to)
        .map((s) => s.roomId),
    );
    expect(occupied.size).toBeGreaterThanOrEqual(6);
    expect(occupied.size).toBeLessThan(state.rooms.length - 3);
  });

  it("los saldos cuadran con lo pagado", () => {
    for (const b of state.bookings.filter((x) => x.status !== "cancelada" && x.status !== "no_show")) {
      expect(paidTotal(b) + balance(b)).toBe(bookingTotal(b));
    }
  });
});

describe("datos de ejemplo", () => {
  it("no repite códigos de reserva", () => {
    const codes = seedState().bookings.map((b) => b.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
