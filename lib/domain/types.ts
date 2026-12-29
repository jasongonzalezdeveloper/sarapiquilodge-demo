/** Fecha en formato AAAA-MM-DD. */
export type ISODate = string;

export type Floor = 1 | 2;
export type RoomStatus = "activa" | "mantenimiento" | "inactiva";
export type CleaningStatus = "lista" | "por_limpiar" | "limpiando";

export interface Room {
  id: string;
  number: string;
  floor: Floor;
  beds: 1 | 2;
  shower: boolean;
  ac: boolean;
  status: RoomStatus;
  cleaning: CleaningStatus;
}

export type MealKey = "desayuno" | "almuerzo" | "cena";

/** Precio por noche según la cantidad de personas: posición 0 = 1 persona. */
export type PersonRates = [number, number, number, number];

export interface Rates {
  perNight: PersonRates;
  /** Tarifa para agentes de gobierno. */
  agent: { enabled: boolean; perNight: PersonRates };
  meals: Record<MealKey, number>;
}

export interface Offer {
  id: string;
  name: string;
  active: boolean;
  condition: "noches" | "habitaciones";
  min: number;
  percent: number;
}

export interface Filters {
  ac: boolean;
  shower: boolean;
}

export type BookingStatus =
  | "confirmada"
  | "hospedado"
  | "finalizada"
  | "cancelada"
  | "no_show";

export type Source = "web" | "whatsapp" | "telefono";

export type PaymentMethod = "pasarela" | "sinpe" | "efectivo" | "enlace";

export interface Payment {
  id: string;
  date: ISODate;
  amount: number;
  method: PaymentMethod;
  concept: "anticipo" | "saldo" | "reembolso";
}

export interface Charge {
  id: string;
  label: string;
  amount: number;
}

/** Tramo de una estadía en una habitación. `to` es el día de salida. */
export interface Stay {
  roomId: string;
  from: ISODate;
  to: ISODate;
  people: number;
}

export interface Guest {
  name: string;
  phone: string;
  email: string;
  idNumber: string;
  arrivalTime?: string;
  plate?: string;
  /** Cédula jurídica para factura a empresa. */
  companyId?: string;
}

export interface AgentInfo {
  institution: string;
  badge: string;
}

export type ClosureChoice = "cambiar_fecha" | "credito" | "reembolso";

export interface Booking {
  id: string;
  code: string;
  guest: Guest;
  checkIn: ISODate;
  checkOut: ISODate;
  stays: Stay[];
  meals: MealKey[];
  agent?: AgentInfo;
  filters: Filters;
  source: Source;
  status: BookingStatus;
  /** Precios y ofertas vigentes al reservar. Los cambios posteriores no la afectan. */
  terms: { rates: Rates; offers: Offer[]; depositPercent: number };
  payments: Payment[];
  charges: Charge[];
  createdAt: ISODate;
  paymentLinkPending?: boolean;
  closureChoice?: ClosureChoice;
  checkInPaymentId?: string;
  cancelledAt?: ISODate;
}

export type ExtensionStatus =
  | "pendiente"
  | "aprobada"
  | "lista_espera"
  | "aliado"
  | "sin_cupo";

export interface ExtensionRequest {
  id: string;
  bookingId: string;
  newCheckOut: ISODate;
  status: ExtensionStatus;
  createdAt: ISODate;
  /** Mensaje que ve el huésped en Mi reserva. */
  answer?: string;
}

export interface WaitlistEntry {
  id: string;
  name: string;
  phone: string;
  from: ISODate;
  to: ISODate;
  people: number;
}

export interface Ally {
  id: string;
  name: string;
  phone: string;
}

export interface Settings {
  depositPercent: number;
  checkInTime: string;
  checkOutTime: string;
  notices: { confirmation: boolean; reminder: boolean; extension: boolean };
  allies: Ally[];
}

export interface Closure {
  /** Texto que ve el público. */
  message?: string;
  from: ISODate;
  /** Fecha estimada de reapertura; null si todavía no se sabe. */
  until: ISODate | null;
}

export interface AppState {
  version: number;
  rooms: Room[];
  rates: Rates;
  offers: Offer[];
  bookings: Booking[];
  extensions: ExtensionRequest[];
  waitlist: WaitlistEntry[];
  settings: Settings;
  closure: Closure | null;
  nextCode: number;
}
