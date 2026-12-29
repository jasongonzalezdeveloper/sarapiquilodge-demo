"use client";

import Link from "next/link";
import { useState } from "react";
import { declineExtension, findBooking, requestExtension, resolveExtension } from "@/lib/data/bookings";
import { holdsRoom } from "@/lib/domain/availability";
import { addDays, diffDays, isISODate } from "@/lib/domain/dates";
import { colones, nightsLabel, shortDate } from "@/lib/domain/format";
import { applyExtension, extensionConflicts, extensionOptions } from "@/lib/domain/extensions";
import { balance, bookingTotal } from "@/lib/domain/pricing";
import type { AppState, Booking, ISODate } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { Alert, btn, Card, Field, inputClass, Pill, Row } from "../ui";
import { roomsText } from "./common";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

export function ExtendScreen({ id }: { id: string }) {
  const state = useStore();
  const booking = state && findBooking(state, id);
  return (
    <AdminPage title="Extender estadía" subtitle={booking ? `${booking.guest.name} · ${roomsText(booking)}` : undefined} back={bookingHref(id)}>
      {state && (!booking ? <Alert tone="danger">No encontramos esa reserva.</Alert>
        : !holdsRoom(booking) ? <Alert tone="danger">Esta reserva ya no se puede extender.</Alert>
        : <Form state={state} booking={booking} />)}
    </AdminPage>
  );
}

function Form({ state, booking }: { state: AppState; booking: Booking }) {
  const request = state.extensions.find((e) => e.bookingId === booking.id && e.status === "pendiente");
  const [picked, setPicked] = useState<ISODate>(addDays(booking.checkOut, 1));
  const [optionId, setOptionId] = useState("");
  const [doneId, setDoneId] = useState("");
  const [error, setError] = useState("");

  const answer = state.extensions.find((e) => e.id === doneId)?.answer;
  if (answer) {
    return (
      <>
        <Alert tone="green">{answer}</Alert>
        <p className="text-sm text-muted">Aviso enviado por WhatsApp (simulado). La persona lo ve en «Mi reserva» con el código {booking.code}.</p>
        <Link href={bookingHref(booking.id)} className={btn("primary", "w-full")}>Ver reserva</Link>
        <Link href="/admin/hoy" className={btn("outline", "w-full")}>Volver a Hoy</Link>
      </>
    );
  }

  const until = request?.newCheckOut ?? picked;
  const valid = isISODate(until) && until > booking.checkOut;
  const options = valid ? extensionOptions(state, booking, until) : [];
  const chosen = options.find((o) => o.id === optionId) ?? options.find((o) => o.recommended) ?? options[0];
  const conflicts = valid ? extensionConflicts(state, booking, until) : [];
  const after = chosen && applyExtension(state, booking.id, chosen).find((b) => b.id === booking.id)!;

  /** Si la extensión la inicia recepción, se registra la solicitud en el momento. */
  function requestId(): string {
    if (request) return request.id;
    requestExtension(booking.id, until);
    return `ext-${booking.code}-${until}`;
  }

  function confirm() {
    if (!chosen) return;
    try {
      const rid = requestId();
      resolveExtension(rid, chosen);
      setDoneId(rid);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function decline(status: "lista_espera" | "aliado" | "sin_cupo") {
    const rid = requestId();
    declineExtension(rid, status);
    setDoneId(rid);
  }

  const ally = state.settings.allies[0];

  return (
    <>
      <Card className="space-y-2">
        <p className="font-bold">
          {valid ? `+${nightsLabel(diffDays(booking.checkOut, until))} · del ${shortDate(booking.checkOut)} al ${shortDate(until)}` : "Elija la nueva fecha de salida"}
        </p>
        {request ? (
          <Pill tone="warn">Solicitud de la persona huésped</Pill>
        ) : (
          <>
            <div className="flex gap-2">
              {[1, 2].map((n) => (
                <button key={n} type="button" aria-pressed={picked === addDays(booking.checkOut, n)} className={btn(picked === addDays(booking.checkOut, n) ? "dark" : "outline", "flex-1")} onClick={() => setPicked(addDays(booking.checkOut, n))}>
                  +{nightsLabel(n)}
                </button>
              ))}
            </div>
            <Field label="Otra fecha de salida">
              {(p) => <input {...p} type="date" className={inputClass} min={addDays(booking.checkOut, 1)} value={picked} onChange={(e) => setPicked(e.target.value)} />}
            </Field>
          </>
        )}
      </Card>

      {conflicts.length > 0 && (
        <Alert tone="danger">
          {conflicts.map((c) => (
            <span key={c.room.id} className="block">
              La {c.room.number} no está libre{c.others.length > 0 && `: la tiene ${c.others.map((o) => `${o.guest.name} desde el ${shortDate(o.checkIn)}`).join(", ")}`}.
            </span>
          ))}
        </Alert>
      )}

      {valid && options.length === 0 && <Alert>No hay forma de extender con las habitaciones del lodge. Use las opciones de abajo.</Alert>}

      <fieldset className="space-y-2">
        <legend className="sr-only">Opciones para extender</legend>
        {options.map((o) => (
          <label key={o.id} className={`flex gap-3 rounded-2xl border-2 bg-white p-4 ${chosen?.id === o.id ? "border-brand-ink" : "border-line"}`} data-testid="opcion">
            <input type="radio" name="opcion" className="mt-1 size-5 shrink-0" checked={chosen?.id === o.id} onChange={() => setOptionId(o.id)} />
            <span>
              <span className="flex flex-wrap items-center gap-2 font-bold">
                {o.title} {o.recommended && <Pill tone="green">Recomendada</Pill>}
              </span>
              <span className="text-sm text-muted">{o.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {after && (
        <Card>
          <Row label="Extra" value={colones(bookingTotal(after) - bookingTotal(booking))} />
          <Row strong label="Nuevo saldo" value={colones(balance(after))} />
          <button type="button" className={btn("primary", "mt-2 w-full")} onClick={confirm}>Confirmar y avisar por WhatsApp</button>
        </Card>
      )}
      {error && <Alert tone="danger">{error}</Alert>}

      {valid && (
        <Card className="space-y-2">
          <h2 className="font-bold">Si ninguna sirve</h2>
          <button type="button" className={btn("outline", "w-full")} onClick={() => decline("lista_espera")}>Poner en lista de espera</button>
          <button type="button" className={btn("outline", "w-full")} onClick={() => decline("aliado")}>
            Recomendar {ally ? ally.name : "un hospedaje cercano"}
          </button>
          <button type="button" className={btn("dangerOutline", "w-full")} onClick={() => decline("sin_cupo")}>Avisar que no hay disponibilidad</button>
        </Card>
      )}
    </>
  );
}
