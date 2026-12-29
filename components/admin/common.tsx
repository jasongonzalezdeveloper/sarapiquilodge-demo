"use client";

import { ChevronRight, Waves } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { changeRoom } from "@/lib/data/bookings";
import { capacity, isRoomFree } from "@/lib/domain/availability";
import { TODAY } from "@/lib/domain/dates";
import { colones, floorLabel, roomFeatures, STATUS_LABELS } from "@/lib/domain/format";
import { balance } from "@/lib/domain/pricing";
import { currentRooms } from "@/lib/domain/today";
import type { AppState, Booking } from "@/lib/domain/types";
import { Alert, btn, Modal, Pill } from "../ui";

export const roomsText = (b: Booking) => `Hab. ${currentRooms(b).join(", ")}`;

export function BalancePill({ booking }: { booking: Booking }) {
  if (booking.status === "cancelada" || booking.status === "no_show") {
    return <Pill tone="danger">{STATUS_LABELS[booking.status]}</Pill>;
  }
  const due = balance(booking);
  if (booking.paymentLinkPending) return <Pill tone="info">Enlace sin pagar</Pill>;
  return due > 0 ? <Pill tone="warn">Debe {colones(due)}</Pill> : <Pill tone="green">Pagada</Pill>;
}

export function statusText(b: Booking): string {
  if (b.status === "confirmada" && b.checkIn === TODAY) return "Llega hoy";
  if (b.status === "hospedado" && b.checkOut <= TODAY) return "Sale hoy";
  return STATUS_LABELS[b.status];
}

export function ClosureLink() {
  return (
    <Link href="/admin/cierre" className="flex items-center gap-3 rounded-2xl bg-danger p-4 text-white lg:hidden">
      <Waves aria-hidden />
      <span className="flex-1">
        <span className="block font-bold">Cierre por inundación</span>
        <span className="block text-xs text-white/85">Solo emergencias por clima</span>
      </span>
      <ChevronRight aria-hidden />
    </Link>
  );
}

export function ChangeRoomModal({
  state, booking, open, onClose,
}: {
  state: AppState;
  booking: Booking;
  open: boolean;
  onClose: () => void;
}) {
  const mine = currentRooms(booking);
  const [from, setFrom] = useState(mine[0]);
  const [error, setError] = useState("");
  const source = mine.includes(from) ? from : mine[0];
  const people = booking.stays.find((s) => s.roomId === source)?.people ?? 1;
  const options = state.rooms.filter(
    (r) =>
      r.status === "activa" &&
      !booking.stays.some((s) => s.roomId === r.id) &&
      capacity(r) >= people &&
      isRoomFree(state, r.id, booking.checkIn, booking.checkOut, booking.id),
  );

  function move(to: string) {
    try {
      changeRoom(booking.id, source, to);
      setError("");
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Modal title="Cambiar habitación" open={open} onClose={onClose}>
      {mine.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Habitación que se cambia">
          {mine.map((id) => (
            <button key={id} type="button" aria-pressed={id === source} className={btn(id === source ? "dark" : "outline")} onClick={() => setFrom(id)}>
              {id}
            </button>
          ))}
        </div>
      )}
      <p className="mb-2 text-sm text-muted">De la {source} a una habitación libre en esas fechas:</p>
      {error && <Alert tone="danger">{error}</Alert>}
      {options.length === 0 && <Alert>No hay otra habitación libre que alcance.</Alert>}
      <ul className="space-y-2">
        {options.map((r) => (
          <li key={r.id}>
            <button type="button" className="w-full rounded-xl border border-line p-3 text-left hover:border-brand-ink" onClick={() => move(r.id)}>
              <span className="font-bold">Hab. {r.number}</span>{" "}
              <span className="text-xs text-muted">{floorLabel(r.floor)} · {roomFeatures(r).join(" · ")}{r.cleaning !== "lista" && " · sin limpiar"}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={btn("outline", "mt-3 w-full")} onClick={onClose}>Cerrar</button>
    </Modal>
  );
}
