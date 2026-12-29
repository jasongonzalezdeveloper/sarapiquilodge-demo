"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { isClosedNight } from "@/lib/domain/availability";
import { addDays, diffDays, nightsBetween, TODAY, weekday } from "@/lib/domain/dates";
import { dateRange, floorLabel, longDate, weekdayName } from "@/lib/domain/format";
import { balance } from "@/lib/domain/pricing";
import type { AppState, Booking, ISODate, Room } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { btn, Card } from "../ui";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

const COLUMNS = { gridTemplateColumns: "2.75rem repeat(7, minmax(0, 1fr))" };

const visible = (b: Booking) => b.status !== "cancelada" && b.status !== "no_show";

function barStyle(b: Booking) {
  if (b.status === "finalizada") return { style: "bg-line text-ink", note: "Finalizada" };
  return balance(b) > 0
    ? { style: "bg-warn text-warn-ink", note: "Debe saldo" }
    : { style: "bg-forest text-white", note: "Pagada" };
}

export function AdminCalendar() {
  const state = useStore();
  const [start, setStart] = useState<ISODate>(TODAY);
  return (
    <AdminPage title="Calendario" subtitle={dateRange(start, addDays(start, 6))} wide>
      {state && (
        <>
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={btn("outline", "!px-3")} onClick={() => setStart(addDays(start, -7))} aria-label="Semana anterior">
              <ChevronLeft aria-hidden />
            </button>
            <button type="button" className={btn("outline")} onClick={() => setStart(TODAY)}>Hoy</button>
            <button type="button" className={btn("outline", "!px-3")} onClick={() => setStart(addDays(start, 7))} aria-label="Semana siguiente">
              <ChevronRight aria-hidden />
            </button>
          </div>
          <ul className="flex flex-wrap gap-3 text-xs">
            {[["bg-forest", "Pagada"], ["bg-warn", "Debe saldo"], ["bg-line", "Finalizada"], ["border border-line bg-white", "Libre"], ["bg-danger-soft", "Cerrado"]].map(([style, label]) => (
              <li key={label} className="flex items-center gap-1">
                <span className={`size-3 rounded ${style}`} aria-hidden /> {label}
              </li>
            ))}
          </ul>
          <Week state={state} start={start} />
          <Month state={state} onPick={setStart} />
        </>
      )}
    </AdminPage>
  );
}

function Week({ state, start }: { state: AppState; start: ISODate }) {
  const days = nightsBetween(start, addDays(start, 7));
  return (
    <Card className="!p-2">
      <div className="grid text-center text-[11px] font-semibold" style={COLUMNS}>
        <span />
        {days.map((d) => (
          <span key={d} className={`rounded-lg py-1 ${d === TODAY ? "bg-brand text-forest" : "text-muted"}`}>
            {weekdayName(d).slice(0, 2)}
            <span className="block text-sm text-ink">{Number(d.slice(8))}</span>
          </span>
        ))}
      </div>
      {([1, 2] as const).map((floor) => (
        <section key={floor}>
          <h2 className="mt-3 mb-1 text-xs font-bold text-muted">{floorLabel(floor)}</h2>
          {state.rooms.filter((r) => r.floor === floor && r.status !== "inactiva").map((room) => (
            <RoomRow key={room.id} state={state} room={room} days={days} />
          ))}
        </section>
      ))}
    </Card>
  );
}

function RoomRow({ state, room, days }: { state: AppState; room: Room; days: ISODate[] }) {
  const first = days[0];
  const end = addDays(days[days.length - 1], 1);
  const bars = state.bookings.filter(visible).flatMap((b) =>
    b.stays
      .filter((s) => s.roomId === room.id && s.from < end && s.to > first)
      .map((s) => ({
        booking: b,
        from: diffDays(first, s.from > first ? s.from : first),
        to: diffDays(first, s.to < end ? s.to : end),
        nights: diffDays(s.from, s.to),
      })),
  );

  return (
    <div className="grid gap-y-0 border-t border-line py-0.5" style={COLUMNS}>
      <span className="self-center text-xs font-bold" style={{ gridColumn: 1, gridRow: 1 }}>{room.number}</span>
      {days.map((d, i) => {
        const closed = isClosedNight(state, d);
        const free = !bars.some((b) => i >= b.from && i < b.to);
        const style = { gridColumn: i + 2, gridRow: 1 };
        const box = `h-11 border-l border-line ${closed ? "bg-danger-soft" : ""}`;
        return free && !closed && d >= TODAY && room.status === "activa" ? (
          <Link key={d} href={`/admin/nueva?llegada=${d}`} aria-label={`Nueva reserva desde el ${longDate(d)}, habitación ${room.number} libre`} className={box} style={style} />
        ) : (
          <span key={d} className={`${box} ${room.status !== "activa" ? "bg-canvas" : ""}`} style={style} />
        );
      })}
      {bars.map(({ booking, from, to, nights }) => {
        const bar = barStyle(booking);
        return (
          <Link
            key={`${booking.id}-${from}`}
            href={bookingHref(booking.id)}
            aria-label={`${booking.guest.name}, habitación ${room.number}, ${dateRange(booking.checkIn, booking.checkOut)}, ${bar.note}`}
            className={`z-10 mx-px my-0.5 min-w-0 overflow-hidden rounded-lg px-1 py-1 text-[10px] leading-tight ${bar.style}`}
            style={{ gridColumn: `${from + 2} / ${to + 2}`, gridRow: 1 }}
          >
            <span className="block truncate font-bold">{booking.guest.name}</span>
            <span className="block truncate">{nights === 1 ? "1 noche" : `${nights} noches`}</span>
          </Link>
        );
      })}
      {room.status === "mantenimiento" && (
        <span className="z-10 self-center text-center text-[10px] font-semibold text-muted" style={{ gridColumn: "2 / 9", gridRow: 1 }}>
          En mantenimiento
        </span>
      )}
    </div>
  );
}

function Month({ state, onPick }: { state: AppState; onPick: (start: ISODate) => void }) {
  const days = nightsBetween("2027-01-01", "2027-02-01");
  const total = state.rooms.filter((r) => r.status === "activa").length;
  const sold = (night: ISODate) =>
    new Set(
      state.bookings.filter(visible).flatMap((b) => b.stays.filter((s) => s.from <= night && night < s.to).map((s) => s.roomId)),
    ).size;

  return (
    <Card>
      <h2 className="font-bold">Enero: noches reservadas</h2>
      <p className="mb-2 text-xs text-muted">Habitaciones ocupadas por noche, de {total}. Toque un día para ver su semana.</p>
      <div className="grid grid-cols-7 gap-1">
        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"].map((d) => (
          <span key={d} className="text-center text-[11px] text-muted">{d}</span>
        ))}
        {Array.from({ length: weekday(days[0]) }, (_, i) => <span key={i} />)}
        {days.map((d) => {
          const n = sold(d);
          const closed = isClosedNight(state, d);
          const style = closed ? "bg-danger-soft" : n === 0 ? "bg-canvas" : n >= total ? "bg-forest text-white" : n >= total / 2 ? "bg-brand text-forest" : "bg-brand-soft";
          return (
            <button key={d} type="button" onClick={() => onPick(addDays(d, -weekday(d)))} aria-label={`${longDate(d)}: ${closed ? "cerrado" : `${n} de ${total} ocupadas`}`} className={`min-h-11 rounded-lg text-center leading-tight ${style}`}>
              <span className="block text-[10px]">{Number(d.slice(8))}</span>
              <span className="block text-sm font-bold">{n}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
