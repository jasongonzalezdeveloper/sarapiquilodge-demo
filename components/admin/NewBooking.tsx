"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBooking, quoteDraft, type Draft, type NewBooking as NewBookingInput } from "@/lib/data/bookings";
import { EXAMPLE_AGENT, EXAMPLE_CALLER } from "@/lib/data/examples";
import { availableRooms, capacity } from "@/lib/domain/availability";
import { addDays, isISODate, TODAY } from "@/lib/domain/dates";
import { colones, floorLabel, MEAL_LABELS, plural, roomFeatures } from "@/lib/domain/format";
import { MEAL_KEYS, depositFor } from "@/lib/domain/pricing";
import type { AppState, MealKey, Source } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { QuoteLines } from "../site/Summary";
import { Alert, btn, Card, Check, Field, inputClass, Pill, Row, Stepper } from "../ui";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

export function NewBooking({ arrival }: { arrival?: string }) {
  const state = useStore();
  return (
    <AdminPage title="Nueva reserva" subtitle="Por llamada o WhatsApp" back="/admin/hoy">
      {state && <Form state={state} arrival={arrival} />}
    </AdminPage>
  );
}

function Form({ state, arrival }: { state: AppState; arrival?: string }) {
  const router = useRouter();
  const first = arrival && isISODate(arrival) && arrival >= TODAY ? arrival : TODAY;
  const [name, setName] = useState(EXAMPLE_CALLER.name);
  const [phone, setPhone] = useState(EXAMPLE_CALLER.phone);
  const [source, setSource] = useState<Source>("whatsapp");
  const [checkIn, setCheckIn] = useState(first);
  const [checkOut, setCheckOut] = useState(addDays(first, 2));
  const [filters, setFilters] = useState({ ac: false, shower: false });
  // Empieza con la primera habitación libre ya elegida.
  const [chosen, setChosen] = useState<Record<string, number>>(() => {
    const [room] = availableRooms(state, { checkIn: first, checkOut: addDays(first, 2), filters: { ac: false, shower: false } });
    return room ? { [room.id]: Math.min(2, capacity(room)) } : {};
  });
  const [meals, setMeals] = useState<MealKey[]>([]);
  const [agent, setAgent] = useState(false);
  const [institution, setInstitution] = useState(EXAMPLE_AGENT.institution);
  const [badge, setBadge] = useState(EXAMPLE_AGENT.badge);
  const [error, setError] = useState("");

  const validDates = isISODate(checkIn) && isISODate(checkOut) && checkIn >= TODAY && checkOut > checkIn;
  const free = validDates ? availableRooms(state, { checkIn, checkOut, filters }) : [];
  // Si al cambiar fechas o filtros una habitación ya no está libre, se descarta.
  const rooms = free.filter((r) => r.id in chosen).map((r) => ({ roomId: r.id, people: Math.min(chosen[r.id], capacity(r)) }));
  const draft: Draft = {
    checkIn, checkOut, filters, meals, rooms,
    agent: agent ? { institution: institution.trim(), badge: badge.trim() } : undefined,
  };
  const q = validDates && rooms.length ? quoteDraft(state, draft) : null;
  const deposit = q ? depositFor(q.total, state.settings.depositPercent) : 0;

  const toggle = (id: string) => {
    const next = { ...chosen };
    if (id in next) delete next[id];
    else next[id] = 2;
    setChosen(next);
  };

  function create(method: NewBookingInput["deposit"]) {
    if (name.trim().length < 3) return setError("Escriba el nombre.");
    if (phone.replace(/\D/g, "").length < 8) return setError("Escriba un teléfono de al menos 8 dígitos.");
    if (!q) return setError("Elija al menos una habitación libre.");
    if (agent && (!institution.trim() || !badge.trim())) return setError("Para la tarifa de agente falta la institución y el carnet.");
    try {
      const booking = createBooking({ ...draft, guest: { name: name.trim(), phone: phone.trim(), email: "", idNumber: "" }, source, deposit: method });
      router.push(bookingHref(booking.id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <Field label="Nombre">
        {(p) => <input {...p} className={inputClass} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <Field label="Teléfono / WhatsApp">
        {(p) => <input {...p} className={inputClass} type="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} />}
      </Field>
      <Field label="Cómo llegó">
        {(p) => (
          <select {...p} className={inputClass} value={source} onChange={(e) => setSource(e.target.value as Source)}>
            <option value="whatsapp">WhatsApp</option>
            <option value="telefono">Llamada</option>
          </select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Llegada">
          {(p) => (
            <input {...p} type="date" className={inputClass} min={TODAY} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (isISODate(e.target.value) && e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }} />
          )}
        </Field>
        <Field label="Salida">
          {(p) => <input {...p} type="date" className={inputClass} min={isISODate(checkIn) ? addDays(checkIn, 1) : TODAY} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Check checked={filters.ac} onChange={(ac) => setFilters({ ...filters, ac })}>Con aire</Check>
        <Check checked={filters.shower} onChange={(shower) => setFilters({ ...filters, shower })}>Con ducha</Check>
      </div>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">Libres esas noches</h2>
          <Pill tone={free.length > 1 ? "green" : "warn"}>{plural(free.length, "libre")}</Pill>
        </div>
        {!validDates && <Alert tone="danger">Revise las fechas.</Alert>}
        {validDates && free.length === 0 && <Alert>No hay habitaciones libres con esas condiciones.</Alert>}
        <ul className="space-y-2">
          {free.map((r) => (
            <li key={r.id} className="rounded-xl border border-line p-2">
              <Check checked={r.id in chosen} onChange={() => toggle(r.id)} className="!border-0">
                <strong>Hab. {r.number}</strong>
                <span className="block text-xs text-muted">{floorLabel(r.floor)} · {roomFeatures(r).join(" · ")}</span>
              </Check>
              {r.id in chosen && (
                <div className="flex items-center justify-between px-2 pt-1">
                  <span className="text-sm">Personas</span>
                  <Stepper label={`Personas en la ${r.number}`} value={Math.min(chosen[r.id], capacity(r))} min={1} max={capacity(r)} onChange={(v) => setChosen({ ...chosen, [r.id]: v })} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">Comidas (por persona y noche)</legend>
        {MEAL_KEYS.map((k) => (
          <Check key={k} checked={meals.includes(k)} onChange={(on) => setMeals(on ? [...meals, k] : meals.filter((m) => m !== k))}>
            {MEAL_LABELS[k]} · {colones(state.rates.meals[k])}
          </Check>
        ))}
      </fieldset>
      {state.rates.agent.enabled && <Check checked={agent} onChange={setAgent}>Es agente del gobierno (tarifa con descuento)</Check>}
      {agent && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Institución">
            {(p) => <input {...p} className={inputClass} value={institution} onChange={(e) => setInstitution(e.target.value)} />}
          </Field>
          <Field label="Carnet">
            {(p) => <input {...p} className={inputClass} value={badge} onChange={(e) => setBadge(e.target.value)} />}
          </Field>
        </div>
      )}

      {q && (
        <Card>
          <QuoteLines q={q} />
          <div className="border-t border-line pt-1">
            <Row strong label="Total" value={colones(q.total)} />
            <Row label={`Anticipo (${state.settings.depositPercent} %)`} value={colones(deposit)} />
          </div>
        </Card>
      )}

      {error && <Alert tone="danger">{error}</Alert>}
      <button type="button" className={btn("primary", "w-full")} onClick={() => create("enlace")}>Enviar enlace de pago por WhatsApp (simulado)</button>
      <button type="button" className={btn("outline", "w-full")} onClick={() => create("sinpe")}>Ya pagó por SINPE</button>
      <button type="button" className={btn("outline", "w-full")} onClick={() => create("llegada")}>Paga en efectivo al llegar</button>
      <p className="text-xs text-muted">La habitación queda apartada mientras paga. <Link href="/admin/reservas" className="underline">Ver reservas</Link></p>
    </>
  );
}
