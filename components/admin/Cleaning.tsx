"use client";

import Link from "next/link";
import { setRoomCleaning } from "@/lib/data/bookings";
import { TODAY } from "@/lib/domain/dates";
import { floorLabel, longDate } from "@/lib/domain/format";
import { arrivals, currentRooms, departures, tonight } from "@/lib/domain/today";
import type { AppState, Room } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { btn, Card, Pill } from "../ui";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

export function Cleaning() {
  const state = useStore();
  return (
    <AdminPage title="Limpieza" subtitle={`Habitaciones · ${longDate(TODAY)}`}>
      {state && <Lists state={state} />}
    </AdminPage>
  );
}

function Lists({ state }: { state: AppState }) {
  const rooms = state.rooms.filter((r) => r.status === "activa");
  const leaving = departures(state);
  const arriving = arrivals(state);
  const occupiedByLeaving = (r: Room) => leaving.find((b) => currentRooms(b).includes(r.id));

  const toClean = rooms.filter((r) => occupiedByLeaving(r) || r.cleaning === "por_limpiar");
  const cleaning = rooms.filter((r) => r.cleaning === "limpiando" && !occupiedByLeaving(r));
  const ready = rooms.filter((r) => r.cleaning === "lista" && !occupiedByLeaving(r) && tonight(state, r.id)?.status !== "hospedado");

  const note = (r: Room) => {
    const arrival = arriving.find((b) => currentRooms(b).includes(r.id));
    if (arrival) return `Llega ${arrival.guest.name} hoy`;
    if (tonight(state, r.id)?.status === "hospedado") return "Limpieza diaria: el huésped se queda";
    return "Sin llegada hoy";
  };

  function card(r: Room, pill: React.ReactNode, text: string, action?: React.ReactNode) {
    return (
      <Card key={r.id} data-testid={`limpieza-${r.number}`}>
        <div className="flex items-start justify-between gap-2">
          <p>
            <span className="text-lg font-bold">Hab. {r.number}</span>{" "}
            <span className="text-xs text-muted">{floorLabel(r.floor)}</span>
          </p>
          {pill}
        </div>
        <p className="text-xs text-muted">{text}</p>
        {action && <div className="mt-3">{action}</div>}
      </Card>
    );
  }

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Por limpiar ({toClean.length})</h2>
        {toClean.map((r) => {
          const out = occupiedByLeaving(r);
          return out
            ? card(r, <Pill tone="warn">Aún ocupada</Pill>, `Salida de hoy: ${out.guest.name}`,
                <Link href={bookingHref(out.id, "check-out")} className={btn("outline", "w-full")}>Hacer check-out</Link>)
            : card(r, <Pill tone="warn">Por limpiar</Pill>, note(r),
                <button type="button" className={btn("dark", "w-full")} onClick={() => setRoomCleaning(r.id, "limpiando")}>Empezar limpieza</button>);
        })}
        {toClean.length === 0 && <p className="text-sm text-muted">Nada pendiente.</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">En limpieza ({cleaning.length})</h2>
        {cleaning.map((r) =>
          card(r, <Pill tone="info">En limpieza</Pill>, note(r),
            <button type="button" className={btn("primary", "w-full")} onClick={() => setRoomCleaning(r.id, "lista")}>Marcar lista</button>),
        )}
        {cleaning.length === 0 && <p className="text-sm text-muted">Ninguna.</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Listas ({ready.length})</h2>
        {ready.map((r) =>
          card(r, <Pill tone="green">✓ Lista</Pill>, note(r),
            <button type="button" className="min-h-11 text-xs font-semibold text-muted underline" onClick={() => setRoomCleaning(r.id, "por_limpiar")}>Volver a «Por limpiar»</button>),
        )}
      </section>
      <p className="text-xs text-muted">Las demás habitaciones están ocupadas y no tienen limpieza pendiente.</p>
    </>
  );
}
