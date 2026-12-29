"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addCharge, checkIn, checkOut, findBooking, removeAgentRate, removeCharge, setRoomCleaning } from "@/lib/data/bookings";
import { EXAMPLE_CHARGE, EXAMPLE_GUEST, EXAMPLE_PLATE } from "@/lib/data/examples";
import { dateRange, colones, floorLabel, MEAL_LABELS, METHOD_LABELS, nightsLabel, peopleLabel, roomFeatures } from "@/lib/domain/format";
import { balance, bookingQuote, bookingTotal, paidTotal } from "@/lib/domain/pricing";
import { arrivals, currentRooms } from "@/lib/domain/today";
import type { AppState, Booking, PaymentMethod } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { QuoteLines } from "../site/Summary";
import { Alert, btn, Card, Check, Field, inputClass, Modal, Pill, Row } from "../ui";
import { BalancePill, ChangeRoomModal, roomsText } from "./common";
import { AdminPage } from "./shell";
import { bookingHref } from "@/lib/site";

export function QuickCheckIn() {
  const state = useStore();
  const list = state ? arrivals(state) : [];
  return (
    <AdminPage title="Check-in rápido" subtitle="Toque a quién está llegando" back="/admin/hoy">
      {list.length === 0 && <Alert tone="green">No quedan llegadas pendientes hoy.</Alert>}
      {list.map((b) => (
        <Link key={b.id} href={bookingHref(b.id, "check-in")} className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-white p-4 shadow-card" data-testid="llegada">
          <span>
            <span className="block text-lg font-bold">{b.guest.name}</span>
            <span className="text-sm text-muted">{roomsText(b)} · {b.code}</span>
          </span>
          <BalancePill booking={b} />
        </Link>
      ))}
      <Link href="/admin/nueva" className={btn("outline", "w-full")}>Llegó sin reserva: crear una</Link>
    </AdminPage>
  );
}

function Summary({ state, booking }: { state: AppState; booking: Booking }) {
  const q = bookingQuote(booking);
  return (
    <Card className="text-sm">
      <p className="text-base font-bold">{booking.guest.name}</p>
      <p>{currentRooms(booking).map((id) => `Hab. ${id}, ${floorLabel(state.rooms.find((r) => r.id === id)?.floor ?? 1).toLowerCase()}`).join(" · ")}</p>
      <p>{dateRange(booking.checkIn, booking.checkOut)} · {nightsLabel(q.nights)}</p>
      <p>{peopleLabel(q.people)}{booking.meals.length > 0 && ` · con ${booking.meals.map((m) => MEAL_LABELS[m].toLowerCase()).join(", ")}`}</p>
    </Card>
  );
}

export function CheckInScreen({ id }: { id: string }) {
  const state = useStore();
  const booking = state && findBooking(state, id);
  return (
    <AdminPage title="Check-in" back="/admin/hoy">
      {state && (booking ? <CheckInForm state={state} booking={booking} /> : <Alert tone="danger">No encontramos esa reserva.</Alert>)}
    </AdminPage>
  );
}

const COLLECT: { key: PaymentMethod | "salida"; label: string }[] = [
  { key: "sinpe", label: "SINPE Móvil" },
  { key: "efectivo", label: "Efectivo" },
  { key: "enlace", label: "Enlace de pago" },
  { key: "salida", label: "Cobrar al salir" },
];

function CheckInForm({ state, booking }: { state: AppState; booking: Booking }) {
  const [idNumber, setIdNumber] = useState(booking.guest.idNumber || EXAMPLE_GUEST.idNumber);
  const [plate, setPlate] = useState(booking.guest.plate ?? EXAMPLE_PLATE);
  // Las confirmaciones vienen marcadas solo en la demo.
  const [verified, setVerified] = useState(true);
  const [badge, setBadge] = useState(true);
  const [method, setMethod] = useState<PaymentMethod | "salida">("sinpe");
  const [key, setKey] = useState(true);
  const [explained, setExplained] = useState(true);
  const [error, setError] = useState("");
  const [changing, setChanging] = useState(false);
  const router = useRouter();

  if (booking.status === "hospedado") {
    return (
      <>
        <Alert tone="green"><strong>{booking.guest.name}</strong> ya está hospedado. Saldo: {colones(balance(booking))}.</Alert>
        <Link href="/admin/hoy" className={btn("primary", "w-full")}>Volver a Hoy</Link>
        <Link href={bookingHref(booking.id)} className={btn("outline", "w-full")}>Ver reserva o deshacer</Link>
      </>
    );
  }
  if (booking.status !== "confirmada") return <Alert tone="danger">Esta reserva no está pendiente de llegada.</Alert>;

  const due = balance(booking);
  const rooms = currentRooms(booking).map((r) => state.rooms.find((x) => x.id === r)!);
  const ready = idNumber.trim().length >= 4 && verified && key && (!booking.agent || badge);

  function complete() {
    try {
      checkIn(booking.id, { idNumber: idNumber.trim(), plate: plate.trim(), method: method === "salida" ? null : method });
      router.push("/admin/hoy");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <Summary state={state} booking={booking} />

      <Card className="space-y-3">
        <h2 className="font-bold">1. Identificación</h2>
        <Field label="Cédula o pasaporte">
          {(p) => <input {...p} className={inputClass} value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />}
        </Field>
        <Field label="Placa del vehículo (opcional)">
          {(p) => <input {...p} className={inputClass} value={plate} onChange={(e) => setPlate(e.target.value)} />}
        </Field>
        <Check checked={verified} onChange={setVerified}>Identificación verificada</Check>
        {booking.agent && (
          <div className="space-y-2 rounded-xl bg-brand-soft p-3">
            <p className="text-sm">Tarifa de agente de gobierno: <strong>{booking.agent.institution}</strong>, carnet {booking.agent.badge}.</p>
            <Check checked={badge} onChange={setBadge}>Carnet de agente verificado</Check>
            <button type="button" className={btn("outline", "w-full")} onClick={() => removeAgentRate(booking.id)}>No presentó carnet: cobrar tarifa normal</button>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">2. Habitación</h2>
        {rooms.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold">Hab. {r.number}</p>
              <p className="text-xs text-muted">{roomFeatures(r).join(" · ")}</p>
            </div>
            {r.cleaning === "lista" ? (
              <Pill tone="green">Limpia y lista</Pill>
            ) : (
              <button type="button" className={btn("dark")} onClick={() => setRoomCleaning(r.id, "lista")}>Sin limpiar: marcar lista</button>
            )}
          </div>
        ))}
        <button type="button" className={btn("outline", "w-full")} onClick={() => setChanging(true)}>Cambiar habitación</button>
      </Card>

      <Card>
        <h2 className="mb-1 font-bold">3. Cobro del saldo</h2>
        <Row label="Total" value={colones(bookingTotal(booking))} />
        <Row label="Pagado" value={colones(paidTotal(booking))} />
        <Row strong label="Saldo" value={colones(due)} />
        {due > 0 && (
          <fieldset className="mt-2 grid grid-cols-2 gap-2">
            <legend className="sr-only">Cómo se cobra</legend>
            {COLLECT.map((c) => (
              <label key={c.key} className={`flex min-h-12 items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold ${method === c.key ? "border-forest bg-forest text-white" : "border-line"}`}>
                <input type="radio" name="cobro" className="sr-only" checked={method === c.key} onChange={() => setMethod(c.key)} />
                {c.label}
              </label>
            ))}
          </fieldset>
        )}
        {due > 0 && method !== "salida" && <p className="mt-2 text-xs text-muted">Se registra como pagado con {METHOD_LABELS[method]} (simulado).</p>}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">4. Entrega</h2>
        <Check checked={key} onChange={setKey}>Llave entregada</Check>
        <Check checked={explained} onChange={setExplained}>Se explicó la salida: antes de las {state.settings.checkOutTime}</Check>
      </Card>

      {error && <Alert tone="danger">{error}</Alert>}
      {!ready && <p className="text-center text-xs text-muted">Falta: identificación verificada y llave entregada{booking.agent ? ", y el carnet" : ""}.</p>}
      <button type="button" className={btn("primary", "w-full")} disabled={!ready} onClick={complete}>Completar check-in</button>

      <ChangeRoomModal state={state} booking={booking} open={changing} onClose={() => setChanging(false)} />
    </>
  );
}

export function CheckOutScreen({ id }: { id: string }) {
  const state = useStore();
  const booking = state && findBooking(state, id);
  return (
    <AdminPage title="Check-out" back="/admin/hoy">
      {state && (booking ? <CheckOutForm state={state} booking={booking} /> : <Alert tone="danger">No encontramos esa reserva.</Alert>)}
    </AdminPage>
  );
}

function CheckOutForm({ state, booking }: { state: AppState; booking: Booking }) {
  const router = useRouter();
  const [checks, setChecks] = useState([true, true, true]);
  const [method, setMethod] = useState<PaymentMethod>("efectivo");
  const [invoice, setInvoice] = useState(true);
  const [email, setEmail] = useState(booking.guest.email || EXAMPLE_GUEST.email);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("Consumo del comedor");
  const [amount, setAmount] = useState(EXAMPLE_CHARGE);
  const [error, setError] = useState("");

  if (booking.status === "finalizada") {
    return (
      <>
        <Alert tone="green">Check-out listo. Las habitaciones pasaron a «Por limpiar».</Alert>
        <Link href="/admin/limpieza" className={btn("primary", "w-full")}>Ir a Limpieza</Link>
        <Link href="/admin/hoy" className={btn("outline", "w-full")}>Volver a Hoy</Link>
      </>
    );
  }
  if (booking.status !== "hospedado") return <Alert tone="danger">Esta persona no está hospedada.</Alert>;

  const due = balance(booking);
  const value = Number(amount);

  function complete() {
    try {
      checkOut(booking.id, due > 0 ? method : null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
      router.refresh();
    }
  }

  return (
    <>
      <Summary state={state} booking={booking} />

      <Card>
        <h2 className="mb-1 font-bold">1. Cuenta</h2>
        <QuoteLines q={bookingQuote(booking)} />
        {booking.charges.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex-1">{c.label}</span>
            <span className="tabular-nums">{colones(c.amount)}</span>
            <button type="button" className="min-h-11 px-2 text-xs font-semibold text-danger underline" onClick={() => removeCharge(booking.id, c.id)}>Quitar</button>
          </div>
        ))}
        <Row label="Pagado" value={colones(paidTotal(booking))} />
        <Row strong label="Saldo" value={colones(due)} />
        <button type="button" className="mt-2 min-h-12 w-full rounded-xl border border-dashed border-forest text-sm font-bold" onClick={() => setAdding(true)}>
          + Agregar cargo (comedor u otro)
        </button>
        {due > 0 && (
          <label className="mt-3 block text-sm font-semibold">
            Cobrar el saldo con
            <select className={`${inputClass} mt-1`} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              <option value="efectivo">Efectivo</option>
              <option value="sinpe">SINPE Móvil</option>
              <option value="enlace">Enlace de pago</option>
            </select>
          </label>
        )}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">2. Revisión de la habitación</h2>
        {["Llave devuelta", "Sin daños", "Sin objetos olvidados"].map((text, i) => (
          <Check key={text} checked={checks[i]} onChange={(on) => setChecks(checks.map((c, j) => (j === i ? on : c)))}>{text}</Check>
        ))}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">3. Factura</h2>
        <Check checked={invoice} onChange={setInvoice}>Enviar factura electrónica al correo (simulado)</Check>
        {invoice && (
          <Field label="Correo">
            {(p) => <input {...p} type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
        )}
      </Card>

      {error && <Alert tone="danger">{error}</Alert>}
      {!checks[0] && <p className="text-center text-xs text-muted">Marque «Llave devuelta» para terminar.</p>}
      <button type="button" className={btn("primary", "w-full")} disabled={!checks[0]} onClick={complete}>
        {due > 0 ? `Cobrar ${colones(due)} y completar check-out` : "Completar check-out"}
      </button>
      <p className="text-center text-xs text-muted">Total de la estadía: {colones(bookingTotal(booking))}</p>

      <Modal title="Agregar cargo" open={adding} onClose={() => setAdding(false)}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            addCharge(booking.id, label.trim() || "Otro cargo", Math.round(value));
            setAmount(EXAMPLE_CHARGE);
            setAdding(false);
          }}
        >
          <Field label="Detalle">
            {(p) => <input {...p} className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} />}
          </Field>
          <Field label="Monto en colones">
            {(p) => <input {...p} type="number" inputMode="numeric" min="1" className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} />}
          </Field>
          <button type="submit" className={btn("primary", "w-full")} disabled={!(value > 0)}>Agregar</button>
          <button type="button" className={btn("outline", "w-full")} onClick={() => setAdding(false)}>Cerrar</button>
        </form>
      </Modal>
    </>
  );
}
