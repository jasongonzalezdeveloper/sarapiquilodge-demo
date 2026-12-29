"use client";

import Link from "next/link";
import { useState } from "react";
import { closeForFlood, reopen } from "@/lib/data/settings";
import { holdsRoom } from "@/lib/domain/availability";
import { addDays, isISODate, TODAY } from "@/lib/domain/dates";
import { colones, dateRange, longDate, plural } from "@/lib/domain/format";
import { paidTotal } from "@/lib/domain/pricing";
import type { AppState, ClosureChoice, ISODate } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { Alert, btn, Card, Field, inputClass, Modal, Pill, Row } from "../ui";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

const CHOICES: Record<ClosureChoice, string> = {
  cambiar_fecha: "Cambió la fecha",
  credito: "Crédito",
  reembolso: "Reembolso",
};

export function ClosureScreen() {
  const state = useStore();
  return (
    <AdminPage title="Cierre por inundación" subtitle="Solo emergencias por clima" back="/admin/hoy">
      {state && (state.closure ? <Active state={state} /> : <Setup state={state} />)}
    </AdminPage>
  );
}

/** Reservas vigentes que tocan las fechas cerradas. */
const affectedBy = (state: AppState, until: ISODate | null) =>
  state.bookings
    .filter((b) => holdsRoom(b) && b.checkOut > TODAY && (until === null || b.checkIn < until))
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

function Affected({ state, until, notified }: { state: AppState; until: ISODate | null; notified: boolean }) {
  const list = affectedBy(state, until);
  return (
    <>
      <h2 className="font-bold">Reservas afectadas ({list.length})</h2>
      {list.length === 0 && <p className="text-sm text-muted">No hay reservas en esas fechas.</p>}
      <ul className="max-h-80 overflow-y-auto">
        {list.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm">
            <Link href={bookingHref(b.id)}>
              <strong className="block">{b.guest.name}</strong>
              <span className="text-xs text-muted">{dateRange(b.checkIn, b.checkOut)} · pagado {colones(paidTotal(b))}</span>
            </Link>
            {b.closureChoice ? <Pill tone="green">{CHOICES[b.closureChoice]}</Pill> : <Pill tone={notified ? "info" : "warn"}>{notified ? "Avisado" : "Sin avisar"}</Pill>}
          </li>
        ))}
      </ul>
    </>
  );
}

function Setup({ state }: { state: AppState }) {
  const [mode, setMode] = useState<"3" | "7" | "fecha" | "sin">("7");
  const [date, setDate] = useState(addDays(TODAY, 5));
  const [text, setText] = useState("El río creció y preferimos cuidar a nuestros huéspedes.");
  const [notified, setNotified] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const until = mode === "sin" ? null : mode === "fecha" ? date : addDays(TODAY, Number(mode));
  const valid = until === null || (isISODate(until) && until > TODAY);
  const reopening = until === null ? "Sin fecha aún" : valid ? longDate(until) : "Revise la fecha";

  return (
    <>
      <fieldset>
        <legend className="mb-2 font-bold">¿Hasta cuándo no hay hospedaje?</legend>
        <div className="grid grid-cols-2 gap-2">
          {([["3", "3 días"], ["7", "1 semana"], ["fecha", "Elegir fecha"], ["sin", "Sin fecha aún"]] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={mode === key} className={btn(mode === key ? "dark" : "outline")} onClick={() => setMode(key)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      {mode === "fecha" && (
        <Field label="Reapertura estimada">
          {(p) => <input {...p} type="date" min={addDays(TODAY, 1)} className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
      )}
      <Card>
        <Row label="Cierra desde" value="Hoy, 11 ene" />
        <Row strong label="Reapertura estimada" value={reopening} />
      </Card>
      <Field label="Mensaje en la página">
        {(p) => <textarea {...p} rows={3} className={`${inputClass} py-3`} value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      {valid && (
        <Card className="space-y-2">
          <Affected state={state} until={until} notified={notified} />
          <button type="button" className={btn("dark", "w-full")} onClick={() => setNotified(true)}>Avisar a todos por WhatsApp (simulado)</button>
          <p className="text-xs text-muted">Cada persona elige: cambiar fecha, crédito o reembolso.</p>
        </Card>
      )}
      <button type="button" className={btn("danger", "w-full")} disabled={!valid} onClick={() => setConfirming(true)}>
        Activar cierre y bloquear fechas
      </button>

      <Modal title="Confirmar cierre" open={confirming} onClose={() => setConfirming(false)}>
        <p className="text-sm">
          La página pública mostrará el aviso de cierre y no se podrá reservar. Reapertura estimada: <strong>{reopening}</strong>. Hay {plural(affectedBy(state, until).length, "reserva afectada", "reservas afectadas")}; ninguna se cancela sola.
        </p>
        <button type="button" className={btn("danger", "mt-4 w-full")} onClick={() => closeForFlood(until, text)}>Sí, activar el cierre</button>
        <button type="button" className={btn("outline", "mt-2 w-full")} onClick={() => setConfirming(false)}>No todavía</button>
      </Modal>
    </>
  );
}

function Active({ state }: { state: AppState }) {
  const closure = state.closure!;
  return (
    <>
      <Alert tone="danger">
        <strong>El hospedaje está cerrado.</strong> Reapertura estimada: {closure.until ? longDate(closure.until) : "sin fecha todavía"}.
      </Alert>
      <Card>
        <Affected state={state} until={closure.until} notified />
      </Card>
      <button type="button" className={btn("primary", "w-full")} onClick={reopen}>Reabrir hospedaje</button>
      <Link href="/" className={btn("outline", "w-full")}>Ver la página pública</Link>
    </>
  );
}
