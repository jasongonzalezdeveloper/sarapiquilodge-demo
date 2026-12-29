import { addDays, TODAY } from "../domain/dates";
import { bookingTotal, depositFor } from "../domain/pricing";
import type {
  AppState, Booking, BookingStatus, CleaningStatus, ISODate, MealKey, PaymentMethod,
  Rates, Offer, Room, Source,
} from "../domain/types";

export const STATE_VERSION = 1;

const rates: Rates = {
  perNight: [15000, 22000, 28000, 34000],
  agent: { enabled: true, perNight: [13000, 19000, 24000, 29000] },
  meals: { desayuno: 3500, almuerzo: 4500, cena: 4500 },
};

const offers: Offer[] = [
  { id: "larga", name: "Estadía larga", active: true, condition: "noches", min: 7, percent: 10 },
  { id: "grupo", name: "Grupo de trabajo", active: true, condition: "habitaciones", min: 3, percent: 8 },
];

const DEPOSIT = 30;

function room(
  number: string, beds: 1 | 2, shower: boolean, ac: boolean, cleaning: CleaningStatus = "lista",
): Room {
  return {
    id: number, number, floor: number.startsWith("1") ? 1 : 2,
    beds, shower, ac, status: "activa", cleaning,
  };
}

const rooms: Room[] = [
  room("101", 2, true, true),
  room("102", 1, true, true, "por_limpiar"),
  room("103", 2, false, true),
  room("104", 2, true, true),
  room("105", 1, false, false),
  room("106", 2, true, true),
  room("107", 1, true, false, "limpiando"),
  room("108", 2, false, false, "por_limpiar"),
  room("201", 2, true, true),
  room("202", 2, true, true),
  room("203", 2, true, true),
  room("204", 1, false, true),
  room("205", 2, true, true),
  room("206", 1, true, true),
];

interface Spec {
  name: string;
  rooms: [string, number][];
  from: ISODate;
  to: ISODate;
  status?: BookingStatus;
  paid?: "todo" | "anticipo" | "nada";
  meals?: MealKey[];
  source?: Source;
  agent?: string;
  code?: string;
  arrival?: string;
  filters?: { ac: boolean; shower: boolean };
  createdAt?: ISODate;
}

let sequence = 100;
/** Código fijo de Carlos Mora, el que se usa para probar. La numeración automática lo salta. */
const DEMO_CODE = "SL-2027-0114";
const nextCode = () => {
  const code = `SL-2027-${String(++sequence).padStart(4, "0")}`;
  return code === DEMO_CODE ? `SL-2027-${String(++sequence).padStart(4, "0")}` : code;
};

function booking(spec: Spec): Booking {
  const code = spec.code ?? nextCode();
  const slug = spec.name.toLowerCase().normalize("NFD").replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");
  const source = spec.source ?? "web";
  const createdAt = spec.createdAt ?? addDays(spec.from < TODAY ? spec.from : TODAY, -5);
  const result: Booking = {
    id: code,
    code,
    guest: {
      name: spec.name,
      phone: "8888 0000",
      email: `${slug}@ejemplo.com`,
      idNumber: "1-0000-0000",
      arrivalTime: spec.arrival,
    },
    checkIn: spec.from,
    checkOut: spec.to,
    stays: spec.rooms.map(([roomId, people]) => ({ roomId, people, from: spec.from, to: spec.to })),
    meals: spec.meals ?? [],
    agent: spec.agent ? { institution: spec.agent, badge: "Carnet de ejemplo" } : undefined,
    filters: spec.filters ?? { ac: false, shower: false },
    source,
    status: spec.status ?? "confirmada",
    terms: structuredClone({ rates, offers, depositPercent: DEPOSIT }),
    payments: [],
    charges: [],
    createdAt,
  };

  const total = bookingTotal(result);
  const paid = spec.paid ?? "anticipo";
  const deposit = depositFor(total, DEPOSIT);
  const depositMethod: PaymentMethod = source === "web" ? "pasarela" : "sinpe";
  if (paid !== "nada") {
    result.payments.push({
      id: `${code}-1`, date: createdAt, amount: deposit, method: depositMethod, concept: "anticipo",
    });
  }
  if (paid === "todo") {
    result.payments.push({
      id: `${code}-2`,
      date: spec.from <= TODAY ? spec.from : createdAt,
      amount: total - deposit,
      method: code.endsWith("1") || code.endsWith("7") ? "efectivo" : "sinpe",
      concept: "saldo",
    });
  }
  return result;
}

function currentBookings(): Booking[] {
  sequence = 100;
  const carlos = booking({
    code: "SL-2027-0114", name: "Carlos Mora", rooms: [["203", 2]], from: TODAY, to: "2027-01-14",
    meals: ["desayuno"], arrival: "6 p. m.", filters: { ac: true, shower: true },
  });

  const list: Booking[] = [
    carlos,
    booking({ name: "Marta Alfaro", rooms: [["104", 2]], from: TODAY, to: "2027-01-14", source: "whatsapp" }),
    booking({ name: "R. Quesada", rooms: [["201", 2]], from: TODAY, to: "2027-01-14", source: "telefono" }),

    booking({ name: "Familia Vega", rooms: [["106", 4]], from: "2027-01-08", to: TODAY, status: "hospedado", paid: "todo", meals: ["desayuno"] }),
    booking({ name: "L. Campos", rooms: [["205", 1]], from: "2027-01-09", to: TODAY, status: "hospedado", paid: "todo", source: "whatsapp" }),

    booking({ name: "Grupo ICE", rooms: [["101", 4]], from: "2027-01-10", to: "2027-01-14", status: "hospedado", paid: "todo", source: "telefono", agent: "ICE", meals: ["desayuno", "cena"] }),
    booking({ name: "Transportes Umaña", rooms: [["202", 2]], from: "2027-01-10", to: "2027-01-16", status: "hospedado", paid: "todo", source: "whatsapp", meals: ["desayuno"] }),
    booking({ name: "Luis Soto", rooms: [["103", 2]], from: "2027-01-09", to: "2027-01-13", status: "hospedado", paid: "todo" }),
    booking({ name: "Andrea Pérez", rooms: [["105", 1]], from: "2027-01-10", to: "2027-01-14", status: "hospedado", paid: "todo", source: "telefono", meals: ["desayuno", "almuerzo"] }),

    booking({ name: "Ana Solís", rooms: [["203", 2]], from: "2027-01-14", to: "2027-01-16" }),
    booking({ name: "Grupo Rojas", rooms: [["201", 3]], from: "2027-01-14", to: "2027-01-18", paid: "todo", source: "whatsapp" }),
    booking({ name: "Esteban Castro", rooms: [["106", 2]], from: "2027-01-14", to: "2027-01-17", paid: "todo" }),
    booking({ name: "Laura Vargas", rooms: [["102", 1]], from: "2027-01-15", to: "2027-01-17", paid: "todo", agent: "Ministerio de Salud" }),
    booking({ name: "Mauricio Díaz", rooms: [["107", 2]], from: "2027-01-15", to: "2027-01-17", source: "whatsapp" }),
    booking({ name: "Silvia Jiménez", rooms: [["105", 1]], from: "2027-01-16", to: "2027-01-18" }),
    booking({ name: "Pablo Arias", rooms: [["108", 2]], from: "2027-01-16", to: "2027-01-18", paid: "todo" }),
    booking({ name: "Rebeca Mena", rooms: [["205", 2]], from: "2027-01-16", to: "2027-01-18", source: "telefono" }),

    booking({ name: "Cooperativa La Virgen", rooms: [["101", 3], ["104", 2]], from: "2027-01-18", to: "2027-01-20", source: "telefono" }),
    { ...booking({ name: "Kevin Araya", rooms: [["206", 1]], from: "2027-01-19", to: "2027-01-21", paid: "nada", source: "whatsapp" }), paymentLinkPending: true },
    // Una noche con todo lleno, para mostrar cómo se bloquea en el calendario.
    booking({
      name: "Torneo deportivo Heredia",
      rooms: rooms.map((r) => [r.id, r.beds === 1 ? 2 : 3] as [string, number]),
      from: "2027-01-22", to: "2027-01-23", source: "telefono",
    }),

    { ...booking({ name: "Daniel Ureña", rooms: [["202", 2]], from: "2027-01-18", to: "2027-01-20", status: "cancelada" }), cancelledAt: "2027-01-05" },
    { ...booking({ name: "Paola Chaves", rooms: [["204", 1]], from: "2027-01-12", to: "2027-01-13", status: "cancelada", source: "whatsapp" }), cancelledAt: "2027-01-08" },
  ];
  return list;
}

const HISTORY_NAMES = [
  "José Ramírez", "Karla Fonseca", "Constructora del Norte", "Diego Salazar", "Marcela Ruiz",
  "Allan Céspedes", "Finca La Selva", "Gabriela Montero", "Randall Vindas", "Priscilla Rojas",
  "Fabián Quirós", "Distribuidora Caribe", "Noelia Sánchez", "Víctor Chacón", "Yorleny Brenes",
  "Cristian Obando", "Melissa Zúñiga", "Óscar Picado", "Tatiana Leiva", "Grupo Piñero",
];

/** Reservas terminadas de diciembre y principios de enero, para que los reportes tengan datos. */
function history(current: Booking[]): Booking[] {
  let seed = 7;
  const random = (max: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };
  const result: Booking[] = [];
  let count = 0;

  for (const r of rooms) {
    const limit = current
      .filter((b) => b.status !== "cancelada" && b.stays.some((s) => s.roomId === r.id))
      .reduce((min, b) => (b.checkIn < min ? b.checkIn : min), TODAY);
    let from = addDays("2026-12-01", random(4));
    while (from < limit) {
      const nights = 1 + random(4);
      let to = addDays(from, nights);
      if (to > limit) to = limit;
      const dice = random(100);
      const meals: MealKey[] = dice < 35 ? [] : dice < 75 ? ["desayuno"] : dice < 90 ? ["desayuno", "cena"] : ["desayuno", "almuerzo", "cena"];
      const sourceDice = random(100);
      count += 1;
      result.push(booking({
        code: `SL-2026-${String(count).padStart(4, "0")}`,
        name: HISTORY_NAMES[random(HISTORY_NAMES.length)],
        rooms: [[r.id, 1 + random(r.beds === 1 ? 2 : 4)]],
        from, to, meals,
        status: "finalizada",
        paid: "todo",
        source: sourceDice < 45 ? "web" : sourceDice < 80 ? "whatsapp" : "telefono",
        agent: random(10) === 0 ? "MOPT" : undefined,
        createdAt: addDays(from, -(2 + random(6))),
      }));
      from = addDays(to, 1 + random(3));
    }
  }

  const cancelled: [string, ISODate, BookingStatus][] = [
    ["Marco Solano", "2026-12-12", "cancelada"],
    ["Irene Gamboa", "2026-12-21", "cancelada"],
    ["Hugo Castillo", "2026-12-28", "no_show"],
  ];
  cancelled.forEach(([name, from, status], i) => {
    result.push({
      ...booking({ code: `SL-2026-09${i}0`, name, rooms: [["101", 2]], from, to: addDays(from, 2), status }),
      cancelledAt: addDays(from, -4),
    });
  });
  return result;
}

export function seedState(): AppState {
  const current = currentBookings();
  return {
    version: STATE_VERSION,
    rooms: structuredClone(rooms),
    rates: structuredClone(rates),
    offers: structuredClone(offers),
    bookings: [...current, ...history(current)],
    extensions: [
      { id: "ext-1", bookingId: "SL-2027-0114", newCheckOut: "2027-01-16", status: "pendiente", createdAt: TODAY },
    ],
    waitlist: [
      { id: "w1", name: "Jorge Salas", phone: "8888 0000", from: "2027-01-22", to: "2027-01-23", people: 2 },
      { id: "w2", name: "María Brenes", phone: "8888 0000", from: "2027-01-22", to: "2027-01-23", people: 4 },
    ],
    settings: {
      depositPercent: DEPOSIT,
      checkInTime: "2 p. m.",
      checkOutTime: "11 a. m.",
      notices: { confirmation: true, reminder: true, extension: true },
      allies: [
        { id: "a1", name: "Hospedaje aliado 1 (por confirmar)", phone: "0000 0000" },
        { id: "a2", name: "Hospedaje aliado 2 (por confirmar)", phone: "0000 0000" },
      ],
    },
    closure: null,
    nextCode: 131,
  };
}
