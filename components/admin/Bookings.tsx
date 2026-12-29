"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cancelBooking, cancellationOutcome, findBooking, markLinkPaid, registerPayment, undoCheckIn } from "@/lib/data/bookings";
import { holdsRoom } from "@/lib/domain/availability";
import { diffDays, TODAY } from "@/lib/domain/dates";
import { colones, dateRange, floorLabel, MEAL_LABELS, METHOD_LABELS, nightsLabel, peopleLabel, SOURCE_LABELS } from "@/lib/domain/format";
import { balance, bookingQuote, bookingTotal, paidTotal } from "@/lib/domain/pricing";
import { currentRooms } from "@/lib/domain/today";
import type { AppState, Booking, PaymentMethod } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { QuoteLines } from "../site/Summary";
import { Alert, btn, Card, inputClass, Modal, Pill, Row } from "../ui";
import { BalancePill, ChangeRoomModal, roomsText, statusText } from "./common";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

const FILTERS = [
  { key: "proximas", label: "Próximas", match: (b: Booking) => b.status === "confirmada" },
  { key: "hospedado", label: "Hospedado", match: (b: Booking) => b.status === "hospedado" },
  { key: "saldo", label: "Debe saldo", match: (b: Booking) => holdsRoom(b) && balance(b) > 0 },
  { key: "canceladas", label: "Canceladas", match: (b: Booking) => b.status === "cancelada" || b.status === "no_show" },
];

const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function BookingList() {
  const state = useStore();
  const [filter, setFilter] = useState("proximas");
  const [query, setQuery] = useState("");
  const active = FILTERS.find((f) => f.key === filter)!;
  const q = plain(query.trim());
  const list = (state?.bookings ?? [])
    // Al buscar se revisan todas las reservas, sin importar el filtro.
    .filter((b) => (q ? plain(`${b.guest.name} ${b.guest.phone} ${b.code}`).includes(q) : active.match(b)))
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  return (
    <AdminPage
      title="Reservas"
      wide
      actions={
        <Link href="/admin/nueva" className={btn("primary", "!hidden lg:!inline-flex")}>
          <Plus className="size-4" aria-hidden /> Nueva reserva
        </Link>
      }
    >
      <input type="search" aria-label="Buscar nombre, teléfono o código" placeholder="Buscar nombre, teléfono o código" className={inputClass} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtro">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" aria-pressed={!q && filter === f.key} onClick={() => { setFilter(f.key); setQuery(""); }} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${!q && filter === f.key ? "border-forest bg-forest text-white" : "border-line bg-white"}`}>
            {f.label} ({(state?.bookings ?? []).filter(f.match).length})
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="text-sm text-muted">No hay reservas que coincidan.</p>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {list.map((b) => (
          <li key={b.id}>
            <Link href={bookingHref(b.id)} className="block rounded-2xl border border-line bg-white p-4 shadow-card" data-testid="reserva">
              <span className="flex items-start justify-between gap-2">
                <strong>{b.guest.name}</strong>
                <Pill tone={b.status === "hospedado" ? "dark" : "neutral"}>{statusText(b)}</Pill>
              </span>
              <span className="block text-sm">{dateRange(b.checkIn, b.checkOut)} · {nightsLabel(diffDays(b.checkIn, b.checkOut))}</span>
              <span className="mt-1 flex items-center justify-between gap-2">
                <span className="text-xs text-muted">{roomsText(b)} · {SOURCE_LABELS[b.source]} · {b.code}</span>
                <BalancePill booking={b} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/admin/nueva" className={btn("dark", "w-full lg:!hidden")}>+ Nueva reserva</Link>
    </AdminPage>
  );
}

export function BookingDetail({ id }: { id: string }) {
  const state = useStore();
  const booking = state && findBooking(state, id);
  return (
    <AdminPage title="Detalle de reserva" back="/admin/reservas">
      {state && (booking ? <Detail state={state} booking={booking} /> : <Alert tone="danger">No encontramos esa reserva.</Alert>)}
    </AdminPage>
  );
}

function Detail({ state, booking }: { state: AppState; booking: Booking }) {
  const [modal, setModal] = useState<"" | "room" | "cancel" | "pay" | "invoice">("");
  const [method, setMethod] = useState<PaymentMethod>("sinpe");
  const [message, setMessage] = useState("");
  const close = () => setModal("");
  const active = holdsRoom(booking);
  const due = balance(booking);
  const quote = bookingQuote(booking);
  const extension = state.extensions.find((e) => e.bookingId === booking.id && e.status === "pendiente");
  const arriving = booking.status === "confirmada" && booking.checkIn <= TODAY;

  const action = "flex min-h-12 w-full items-center justify-between border-t border-line text-left text-sm font-bold";
  const chevron = <ChevronRight className="size-4" aria-hidden />;

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xl font-bold">{booking.guest.name}</p>
            <p className="text-xs text-muted">{booking.code}</p>
          </div>
          <Pill tone={booking.status === "hospedado" ? "dark" : "warn"}>{statusText(booking)}</Pill>
        </div>
        {arriving && <Link href={bookingHref(booking.id, "check-in")} className={btn("primary", "mt-3 w-full")}>Hacer check-in ahora</Link>}
        {booking.status === "hospedado" && <Link href={bookingHref(booking.id, "check-out")} className={btn("dark", "mt-3 w-full")}>Hacer check-out</Link>}
        {booking.status === "hospedado" && booking.checkIn === TODAY && (
          <button type="button" className={btn("outline", "mt-2 w-full")} onClick={() => undoCheckIn(booking.id)}>Deshacer check-in</button>
        )}
      </Card>

      {message && <Alert tone="green">{message}</Alert>}
      {extension && (
        <Link href={bookingHref(booking.id, "extender")} className="block rounded-2xl bg-warn p-4 text-sm font-semibold text-warn-ink">
          Pidió extender su estadía. Toque para resolver ›
        </Link>
      )}
      {booking.closureChoice && (
        <Alert tone="info">
          Por el cierre eligió: {{ cambiar_fecha: "cambiar de fecha", credito: "crédito por 12 meses", reembolso: "reembolso del anticipo" }[booking.closureChoice]}.
        </Alert>
      )}

      <Card>
        <h2 className="mb-1 font-bold">Reserva</h2>
        <Row label="Habitación" value={currentRooms(booking).map((r) => `${r} · ${floorLabel(state.rooms.find((x) => x.id === r)?.floor ?? 1)}`).join(", ")} />
        <Row label="Fechas" value={`${dateRange(booking.checkIn, booking.checkOut)} (${nightsLabel(quote.nights)})`} />
        <Row label="Personas" value={peopleLabel(quote.people)} />
        <Row label="Comidas" value={booking.meals.map((m) => MEAL_LABELS[m]).join(", ") || "Sin comidas"} />
        <Row label="Origen" value={SOURCE_LABELS[booking.source]} />
        <Row label="WhatsApp" value={booking.guest.phone} />
        {booking.guest.idNumber && <Row label="Identificación" value={booking.guest.idNumber} />}
        {booking.guest.plate && <Row label="Placa" value={booking.guest.plate} />}
        {booking.guest.companyId && <Row label="Cédula jurídica" value={booking.guest.companyId} />}
        {booking.agent && <Row label="Agente de gobierno" value={`${booking.agent.institution} · ${booking.agent.badge}`} />}
      </Card>

      <Card>
        <h2 className="mb-1 font-bold">Pagos</h2>
        <Row label="Total" value={colones(bookingTotal(booking))} />
        {booking.payments.map((p) => (
          <Row key={p.id} label={`${p.concept === "anticipo" ? "Anticipo" : p.concept === "saldo" ? "Saldo" : "Reembolso"} (${METHOD_LABELS[p.method]})`} value={colones(p.amount)} />
        ))}
        {booking.payments.length === 0 && <Row label="Pagado" value={colones(paidTotal(booking))} />}
        <div className="mt-1 border-t border-line pt-1">
          <Row strong label="Saldo pendiente" value={colones(due)} />
        </div>
      </Card>

      <Card className="!py-1">
        <h2 className="py-2 font-bold">Otras acciones</h2>
        {booking.paymentLinkPending && (
          <button type="button" className={action} onClick={() => { markLinkPaid(booking.id); setMessage("Pago del enlace registrado (simulado)."); }}>Simular pago del enlace {chevron}</button>
        )}
        {active && due > 0 && (
          <>
            <button type="button" className={action} onClick={() => setModal("pay")}>Registrar pago {chevron}</button>
            <button type="button" className={action} onClick={() => setMessage(`Enlace de pago por ${colones(due)} enviado por WhatsApp (simulado).`)}>Enviar enlace de pago {chevron}</button>
          </>
        )}
        {active && (
          <>
            <Link href={bookingHref(booking.id, "extender")} className={action}>Extender estadía {chevron}</Link>
            <button type="button" className={action} onClick={() => setModal("room")}>Cambiar habitación {chevron}</button>
          </>
        )}
        <button type="button" className={action} onClick={() => setModal("invoice")}>Ver factura {chevron}</button>
        {booking.status === "confirmada" && (
          <button type="button" className={`${action} text-danger`} onClick={() => setModal("cancel")}>Cancelar reserva {chevron}</button>
        )}
      </Card>

      <ChangeRoomModal state={state} booking={booking} open={modal === "room"} onClose={close} />

      <Modal title="Cancelar reserva" open={modal === "cancel"} onClose={close}>
        <p className="text-sm">{cancellationOutcome(booking).message}</p>
        <button type="button" className={btn("danger", "mt-4 w-full")} onClick={() => { cancelBooking(booking.id); close(); }}>Sí, cancelar reserva</button>
        <button type="button" className={btn("outline", "mt-2 w-full")} onClick={close}>No cancelar</button>
      </Modal>

      <Modal title="Registrar pago" open={modal === "pay"} onClose={close}>
        <p className="text-sm">Saldo pendiente: <strong>{colones(due)}</strong></p>
        <label className="mt-3 block text-sm font-semibold">
          Método
          <select className={`${inputClass} mt-1`} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            <option value="sinpe">SINPE Móvil</option>
            <option value="efectivo">Efectivo</option>
            <option value="enlace">Enlace de pago</option>
          </select>
        </label>
        <button type="button" className={btn("primary", "mt-4 w-full")} onClick={() => { registerPayment(booking.id, due, method); close(); }}>Registrar {colones(due)}</button>
        <button type="button" className={btn("outline", "mt-2 w-full")} onClick={close}>Cerrar</button>
      </Modal>

      <Modal title="Factura de ejemplo" open={modal === "invoice"} onClose={close}>
        <Alert>Vista de demostración, sin valor fiscal.</Alert>
        <p className="mt-3 text-sm">{booking.guest.name}{booking.guest.companyId && ` · Céd. jurídica ${booking.guest.companyId}`}</p>
        <QuoteLines q={quote} />
        {booking.charges.map((c) => <Row key={c.id} label={c.label} value={colones(c.amount)} />)}
        <div className="border-t border-line pt-1">
          <Row strong label="Total (IVA incluido)" value={colones(bookingTotal(booking))} />
        </div>
        <button type="button" className={btn("outline", "mt-3 w-full")} onClick={close}>Cerrar</button>
      </Modal>
    </>
  );
}
