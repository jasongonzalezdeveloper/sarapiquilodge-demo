"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { colones, longDate, nightsLabel, plural } from "@/lib/domain/format";
import { findBooking, markLinkPaid } from "@/lib/data/bookings";
import { diffDays, TODAY } from "@/lib/domain/dates";
import {
  arrivals, currentRooms, departures, occupancyToday, pendingExtensions, roomNow, toCollectToday, unpaidLinks, type RoomNow,
} from "@/lib/domain/today";
import type { AppState, Booking } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { btn, Card } from "../ui";
import { BalancePill, ClosureLink, roomsText } from "./common";
import { AdminPage } from "./shell";

const TILE: Record<RoomNow, { label: string; style: string }> = {
  libre: { label: "Libre", style: "border-line bg-white" },
  ocupada: { label: "Ocupada", style: "border-brand bg-brand-soft" },
  llega_hoy: { label: "Llega hoy", style: "border-forest bg-white" },
  sale_hoy: { label: "Sale hoy", style: "border-warn bg-warn" },
  limpiando: { label: "En limpieza", style: "border-info-soft bg-info-soft" },
  por_limpiar: { label: "Por limpiar", style: "border-danger-soft bg-danger-soft" },
  mantenimiento: { label: "Mantenimiento", style: "border-line bg-canvas text-muted" },
};

export function Today() {
  const state = useStore();
  const day = longDate(TODAY);
  return (
    <AdminPage
      title="Hoy"
      subtitle={day.charAt(0).toUpperCase() + day.slice(1)}
      wide
      actions={
        <Link href="/admin/nueva" className={btn("primary", "!hidden lg:!inline-flex")}>
          <Plus className="size-4" aria-hidden /> Nueva reserva
        </Link>
      }
    >
      {state && <Content state={state} />}
    </AdminPage>
  );
}

function Content({ state }: { state: AppState }) {
  const arriving = arrivals(state);
  const leaving = departures(state);
  const occupancy = occupancyToday(state);
  const extensions = pendingExtensions(state);
  const links = unpaidLinks(state);
  const count = (s: RoomNow) => state.rooms.filter((r) => roomNow(state, r) === s).length;

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["ocupadas", `${occupancy.occupied} / ${occupancy.total}`, "habitaciones ocupadas"],
          ["llegadas", arriving.length, "llegadas"],
          ["salidas", leaving.length, "salidas"],
          ["por-cobrar", colones(toCollectToday(state)), "por cobrar hoy"],
        ].map(([id, value, label]) => (
          <Card key={id} className="flex flex-col-reverse" data-testid={`dato-${id}`}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </Card>
        ))}
      </dl>

      {extensions.map((e) => {
        const b = findBooking(state, e.bookingId);
        if (!b) return null;
        return (
          <Link key={e.id} href={`/admin/reservas/${b.id}/extender`} className="block rounded-2xl bg-warn p-4 text-warn-ink">
            <span className="block font-bold">Solicitud de extensión</span>
            <span className="text-sm">{b.guest.name} quiere {nightsLabel(diffDays(b.checkOut, e.newCheckOut))} más. Toque para resolver ›</span>
          </Link>
        );
      })}

      <Link href="/admin/limpieza" className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 shadow-card">
        <span>
          <span className="block font-bold">Limpieza de habitaciones</span>
          <span className="text-xs text-muted">
            {count("por_limpiar")} por limpiar · {count("limpiando")} en limpieza · {count("sale_hoy")} por desocupar
          </span>
        </span>
        <ChevronRight aria-hidden />
      </Link>

      <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
        <section className="space-y-3" aria-labelledby="llegan">
          <h2 id="llegan" className="text-lg font-bold">Llegan hoy</h2>
          {arriving.length === 0 && <p className="text-sm text-muted">No quedan llegadas pendientes.</p>}
          {arriving.map((b) => <Arrival key={b.id} booking={b} />)}
        </section>

        <section className="space-y-3" aria-labelledby="salen">
          <h2 id="salen" className="text-lg font-bold">Salen hoy</h2>
          {leaving.length === 0 && <p className="text-sm text-muted">No quedan salidas pendientes.</p>}
          {leaving.map((b) => (
            <Card key={b.id} data-testid="salida">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/admin/reservas/${b.id}`} className="block">
                  <span className="block font-bold">{b.guest.name}</span>
                  <span className="text-xs text-muted">{roomsText(b)} · antes {state.settings.checkOutTime}</span>
                </Link>
                <BalancePill booking={b} />
              </div>
              <Link href={`/admin/reservas/${b.id}/check-out`} className={btn("dark", "mt-3 w-full")}>Check-out</Link>
            </Card>
          ))}
        </section>

        <section className="hidden space-y-3 lg:block" aria-labelledby="pendientes">
          <h2 id="pendientes" className="text-lg font-bold">Pendientes</h2>
          <Card className="space-y-2 text-sm">
            <p>Extensiones por resolver: <strong>{extensions.length}</strong></p>
            <p>Enlaces de pago sin pagar: <strong>{links.length}</strong></p>
            <p>Lista de espera: <strong>{plural(state.waitlist.length, "persona")}</strong></p>
          </Card>
        </section>
      </div>

      {links.length > 0 && (
        <section aria-labelledby="enlaces" className="space-y-2">
          <h2 id="enlaces" className="text-lg font-bold">Enlaces de pago sin pagar</h2>
          {links.map((b) => (
            <Card key={b.id} className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/admin/reservas/${b.id}`} className="text-sm">
                <strong className="block">{b.guest.name}</strong>
                <span className="text-muted">{roomsText(b)} · {b.code}</span>
              </Link>
              <button type="button" className={btn("outline")} onClick={() => markLinkPaid(b.id)}>Simular pago</button>
            </Card>
          ))}
        </section>
      )}

      <section aria-labelledby="ahora">
        <h2 id="ahora" className="mb-2 text-lg font-bold">Habitaciones ahora</h2>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {state.rooms.filter((r) => r.status !== "inactiva").map((r) => {
            const tile = TILE[roomNow(state, r)];
            const booking = [...arriving, ...leaving].find((b) => currentRooms(b).includes(r.id));
            const content = (
              <>
                <span className="block font-bold">{r.number}</span>
                <span className="block text-[11px]">{tile.label}</span>
              </>
            );
            return (
              <li key={r.id} className={`rounded-xl border-2 text-center ${tile.style}`}>
                {booking ? <Link href={`/admin/reservas/${booking.id}`} className="block p-2">{content}</Link> : <div className="p-2">{content}</div>}
              </li>
            );
          })}
        </ul>
      </section>

      <Link href="/admin/nueva" className={btn("dark", "w-full lg:!hidden")}>+ Nueva reserva (llamada o WhatsApp)</Link>
      <ClosureLink />
    </>
  );
}

function Arrival({ booking }: { booking: Booking }) {
  return (
    <Card data-testid="llegada">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/admin/reservas/${booking.id}`} className="block">
          <span className="block font-bold">{booking.guest.name}</span>
          <span className="text-xs text-muted">
            {roomsText(booking)} · {nightsLabel(diffDays(booking.checkIn, booking.checkOut))}
            {booking.guest.arrivalTime && ` · ${booking.guest.arrivalTime}`}
          </span>
        </Link>
        <BalancePill booking={booking} />
      </div>
      <Link href={`/admin/reservas/${booking.id}/check-in`} className={btn("primary", "mt-3 w-full")}>Check-in</Link>
    </Card>
  );
}
