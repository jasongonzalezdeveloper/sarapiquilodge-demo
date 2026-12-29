"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { changeDates, chooseClosureOption, findBooking, joinWaitlist, requestExtension } from "@/lib/data/bookings";
import { EXAMPLE_CODE } from "@/lib/data/examples";
import { isClosedRange } from "@/lib/domain/availability";
import { addDays, isISODate, TODAY } from "@/lib/domain/dates";
import { extensionConflicts } from "@/lib/domain/extensions";
import { colones, dateRange, longDate, nightsBetweenLabel, plural, shortDate, STATUS_LABELS } from "@/lib/domain/format";
import { balance, bookingTotal, paidTotal } from "@/lib/domain/pricing";
import type { AppState, Booking, ClosureChoice } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { Alert, btn, Card, Field, inputClass, Loading, Pill, Row } from "../ui";
import { StepHeader, whatsappLink } from "./chrome";

export function MyBooking() {
  const state = useStore();
  const code = useSearchParams().get("codigo") ?? "";
  const booking = state && code ? findBooking(state, code) : undefined;

  return (
    <>
      <StepHeader title="Mi reserva" back="/" />
      {!state ? (
        <Loading />
      ) : (
        <main className="mx-auto grid max-w-md gap-4 px-4 py-4">
          <Search key={code} code={code} />
          {code && !booking && <Alert tone="danger">No encontramos una reserva con el código {code}.</Alert>}
          {booking && <Detail key={booking.id} state={state} booking={booking} />}
        </main>
      )}
    </>
  );
}

function Search({ code }: { code: string }) {
  const router = useRouter();
  const [value, setValue] = useState(code || EXAMPLE_CODE);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.replace(`/mi-reserva?codigo=${encodeURIComponent(value.trim().toUpperCase())}`);
      }}
    >
      <Field label="Código de reserva" hint="Está en su confirmación. Para probar: SL-2027-0114.">
        {(p) => (
          <div className="flex gap-2">
            <input {...p} className={inputClass} value={value} placeholder="SL-2027-0000" autoCapitalize="characters" onChange={(e) => setValue(e.target.value)} />
            <button type="submit" className={btn("dark")} disabled={!value.trim()}>Buscar</button>
          </div>
        )}
      </Field>
    </form>
  );
}

const STATUS_TONE = {
  confirmada: "green",
  hospedado: "dark",
  finalizada: "neutral",
  cancelada: "danger",
  no_show: "danger",
} as const;

function Detail({ state, booking }: { state: AppState; booking: Booking }) {
  const active = booking.status === "confirmada" || booking.status === "hospedado";
  const request = state.extensions.find((e) => e.bookingId === booking.id);
  const affected =
    booking.status === "confirmada" && state.closure && isClosedRange(state, booking.checkIn, booking.checkOut);
  const rooms = [...new Set(booking.stays.map((s) => s.roomId))];

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted">{booking.code}</p>
            <p className="text-lg font-bold">{booking.guest.name}</p>
          </div>
          <Pill tone={STATUS_TONE[booking.status]}>{STATUS_LABELS[booking.status]}</Pill>
        </div>
        <Row label="Fechas" value={dateRange(booking.checkIn, booking.checkOut)} />
        <Row label={rooms.length === 1 ? "Habitación" : "Habitaciones"} value={rooms.join(", ")} />
        <Row label="Total" value={colones(bookingTotal(booking))} />
        <Row label="Pagado" value={colones(paidTotal(booking))} />
        <div className="mt-1 border-t border-line pt-1" data-testid="saldo">
          <Row strong label="Saldo pendiente" value={colones(balance(booking))} />
        </div>
      </Card>

      {booking.paymentLinkPending && <Alert>Falta pagar el anticipo con el enlace que le enviamos.</Alert>}

      {affected && <ClosureOptions state={state} booking={booking} />}

      {request && request.status !== "pendiente" && (
        <Alert tone={request.status === "aprobada" ? "green" : "info"}>
          <p className="font-bold">
            {request.status === "aprobada" ? "Extensión aprobada" : "Respuesta a su solicitud"}
          </p>
          <p>{request.answer}</p>
        </Alert>
      )}

      {request?.status === "pendiente" && (
        <Alert tone="info">
          <p className="font-bold">Solicitud enviada, pendiente de respuesta</p>
          <p>Pidió quedarse hasta el {longDate(request.newCheckOut)}. Le avisamos por WhatsApp.</p>
        </Alert>
      )}

      {active && !affected && request?.status !== "pendiente" && <Extend state={state} booking={booking} />}

      {!active && (
        <Link href="/disponibilidad" className={btn("primary")}>Hacer otra reserva</Link>
      )}

      <a href={whatsappLink(`Hola, escribo por mi reserva ${booking.code}.`)} target="_blank" rel="noreferrer" className={btn("outline")}>
        Consultar por WhatsApp
      </a>
    </>
  );
}

function Extend({ state, booking }: { state: AppState; booking: Booking }) {
  const [date, setDate] = useState(addDays(booking.checkOut, 1));
  const [other, setOther] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const valid = isISODate(date) && date > booking.checkOut;
  const occupied = valid && extensionConflicts(state, booking, date).length > 0;
  const closed = valid && isClosedRange(state, booking.checkOut, date);

  const newBalance = valid
    ? bookingTotal({
        ...booking,
        checkOut: date,
        stays: booking.stays.map((s) => (s.to === booking.checkOut ? { ...s, to: date } : s)),
      }) - paidTotal(booking)
    : 0;

  const chip = (selected: boolean) =>
    `min-h-12 rounded-xl border text-sm font-semibold ${selected ? "border-forest bg-forest text-white" : "border-line bg-white"}`;

  function send() {
    try {
      requestExtension(booking.id, date);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function wait() {
    const people = booking.stays.filter((s) => s.to === booking.checkOut).reduce((n, s) => n + s.people, 0);
    joinWaitlist(booking.guest.name, booking.guest.phone, booking.checkOut, date, people);
    setWaiting(true);
  }

  return (
    <Card>
      <h2 className="text-lg font-bold">¿Quiere quedarse más?</h2>
      <p className="text-xs text-muted">Su salida actual: {longDate(booking.checkOut)}.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[1, 2].map((n) => (
          <button key={n} type="button" className={chip(!other && date === addDays(booking.checkOut, n))} aria-pressed={!other && date === addDays(booking.checkOut, n)} onClick={() => { setOther(false); setDate(addDays(booking.checkOut, n)); }}>
            +{plural(n, "noche")}
          </button>
        ))}
        <button type="button" className={chip(other)} aria-pressed={other} onClick={() => setOther(true)}>Otra</button>
      </div>
      {other && (
        <div className="mt-3">
          <Field label="Nueva fecha de salida">
            {(p) => <input {...p} type="date" className={inputClass} min={addDays(booking.checkOut, 1)} value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
        </div>
      )}
      {closed && <div className="mt-3"><Alert tone="danger">Esas noches estamos cerrados.</Alert></div>}
      {occupied && !closed && (
        <div className="mt-3">
          <Alert>Su habitación está reservada esas noches. Puede que le toque cambiar de habitación.</Alert>
        </div>
      )}
      {valid && !closed && (
        <div className="mt-3 rounded-xl bg-canvas p-3">
          <Row label={`${nightsBetweenLabel(booking.checkOut, date)}, sale el ${shortDate(date)}`} value="" />
          <Row strong label="Nuevo saldo" value={colones(newBalance)} />
        </div>
      )}
      {booking.status === "hospedado" && booking.checkOut === TODAY && (
        <p className="mt-2 text-xs text-muted">Avísenos antes de las 10:00 a. m. del día de salida.</p>
      )}
      {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
      <button type="button" className={btn("primary", "mt-3 w-full")} disabled={!valid || closed} onClick={send}>
        Solicitar extensión
      </button>
      {occupied && !closed && (
        waiting ? (
          <p className="mt-3 text-center text-sm font-semibold text-brand-ink" role="status">Quedó en lista de espera.</p>
        ) : (
          <button type="button" className={btn("outline", "mt-3 w-full")} onClick={wait}>Entrar a lista de espera</button>
        )
      )}
    </Card>
  );
}

const CHOICES: { key: Exclude<ClosureChoice, "cambiar_fecha">; label: string; done: string }[] = [
  { key: "credito", label: "Crédito por 12 meses", done: "Elegió crédito por 12 meses. Le enviaremos el comprobante." },
  { key: "reembolso", label: "Reembolso del anticipo", done: "Elegió reembolso. Lo tramitamos y le avisamos por WhatsApp." },
];

function ClosureOptions({ state, booking }: { state: AppState; booking: Booking }) {
  const reopening = state.closure?.until ?? null;
  const [date, setDate] = useState(reopening ?? "");
  const [error, setError] = useState("");
  const chosen = CHOICES.find((c) => c.key === booking.closureChoice);

  function move() {
    try {
      changeDates(booking.id, date);
      chooseClosureOption(booking.id, "cambiar_fecha");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Card className="border-danger">
      <h2 className="font-bold text-danger">Cerrado por inundación en sus fechas</h2>
      {chosen ? (
        <p className="mt-2 text-sm" role="status">{chosen.done}</p>
      ) : (
        <>
          <p className="text-sm">Usted elige, sin costo:</p>
          {reopening && (
            <div className="mt-3">
              <Field label="Cambiar de fecha: nueva llegada" error={error}>
                {(p) => <input {...p} type="date" className={inputClass} min={reopening} value={date} onChange={(e) => setDate(e.target.value)} />}
              </Field>
              <button type="button" className={btn("primary", "mt-2 w-full")} disabled={!isISODate(date) || date < reopening} onClick={move}>
                Cambiar de fecha
              </button>
            </div>
          )}
          {CHOICES.map((c) => (
            <button key={c.key} type="button" className={btn("outline", "mt-2 w-full")} onClick={() => chooseClosureOption(booking.id, c.key)}>
              {c.label}
            </button>
          ))}
        </>
      )}
    </Card>
  );
}
