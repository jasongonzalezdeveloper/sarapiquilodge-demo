"use client";

import { Check as CheckIcon, Lock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createBooking, quoteDraft } from "@/lib/data/bookings";
import { resolveDraft, saveDraft, type BookingDraft } from "@/lib/data/draft";
import { EXAMPLE_AGENT, EXAMPLE_GUEST } from "@/lib/data/examples";
import { dateRange, colones, longDate, nightsLabel, peopleLabel, plural, shortDate } from "@/lib/domain/format";
import { balance, bookingTotal, depositFor, paidTotal } from "@/lib/domain/pricing";
import type { AppState, Guest } from "@/lib/domain/types";
import { useDraft, useStore } from "../hooks";
import { Alert, btn, Card, Check, Field, inputClass, Loading, Row } from "../ui";
import { BookingLayout, DemoNotice, Logo, StepHeader, SummaryBar, whatsappLink } from "./chrome";
import { DepositLines, QuoteLines, StayDetails } from "./Summary";
import { asset } from "@/lib/site";

function NothingChosen() {
  return (
    <main className="mx-auto max-w-3xl p-4">
      <Card className="text-center">
        <p className="font-semibold">Primero elija fechas y habitación.</p>
        <Link href="/disponibilidad" className={btn("primary", "mt-3")}>Ver disponibilidad</Link>
      </Card>
    </main>
  );
}

export function GuestData() {
  const state = useStore();
  const draft = useDraft();
  return (
    <>
      <StepHeader title="Sus datos" back="/disponibilidad" step={2} wide />
      {!state || draft === undefined ? <Loading /> : !draft ? <NothingChosen /> : <GuestForm state={state} draft={draft} />}
    </>
  );
}

function GuestForm({ state, draft }: { state: AppState; draft: BookingDraft }) {
  const router = useRouter();
  const [guest, setGuest] = useState<Guest>(
    draft.guest ? { ...draft.guest, companyId: draft.guest.companyId || EXAMPLE_GUEST.companyId } : EXAMPLE_GUEST,
  );
  const [company, setCompany] = useState(Boolean(draft.guest?.companyId));
  const [institution, setInstitution] = useState(draft.institution || EXAMPLE_AGENT.institution);
  const [badge, setBadge] = useState(draft.badge || EXAMPLE_AGENT.badge);
  // Marcada solo en la demo: en el sitio real el consentimiento lo marca la persona.
  const [privacy, setPrivacy] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const resolved = resolveDraft(state, draft);
  if (!resolved) return <NothingChosen />;
  const q = quoteDraft(state, resolved);

  const set = (key: keyof Guest) => (e: React.ChangeEvent<HTMLInputElement>) => setGuest({ ...guest, [key]: e.target.value });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (guest.name.trim().length < 3) found.name = "Escriba su nombre completo.";
    if (guest.phone.replace(/\D/g, "").length < 8) found.phone = "El número debe tener al menos 8 dígitos.";
    if (!/^\S+@\S+\.\S+$/.test(guest.email)) found.email = "Revise el correo, por ejemplo nombre@correo.com.";
    if (guest.idNumber.trim().length < 6) found.idNumber = "Escriba su cédula o pasaporte.";
    if (company && (guest.companyId ?? "").replace(/\D/g, "").length < 9) found.companyId = "Escriba la cédula jurídica.";
    if (draft.agent && institution.trim().length < 2) found.institution = "Escriba la institución.";
    if (draft.agent && badge.trim().length < 3) found.badge = "Escriba el número de carnet.";
    if (!privacy) found.privacy = "Debe aceptar el tratamiento de sus datos para reservar.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      e.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    saveDraft({ ...draft, institution, badge, guest: { ...guest, companyId: company ? guest.companyId : "" } });
    router.push("/pago");
  }

  return (
    <form noValidate onSubmit={submit}>
     <BookingLayout>
      <main className="mx-auto grid w-full max-w-3xl content-start gap-4 px-4 py-4 lg:grid-cols-2 lg:px-0 lg:[&>*:nth-child(n+6)]:col-span-2">
        <Field label="Nombre completo" error={errors.name}>
          {(p) => <input {...p} name="name" className={inputClass} autoComplete="name" value={guest.name} onChange={set("name")} />}
        </Field>
        <Field label="WhatsApp" error={errors.phone}>
          {(p) => <input {...p} name="phone" type="tel" className={inputClass} autoComplete="tel" value={guest.phone} onChange={set("phone")} />}
        </Field>
        <Field label="Correo" error={errors.email}>
          {(p) => <input {...p} name="email" type="email" className={inputClass} autoComplete="email" value={guest.email} onChange={set("email")} />}
        </Field>
        <Field label="Cédula o pasaporte" error={errors.idNumber}>
          {(p) => <input {...p} name="idNumber" className={inputClass} value={guest.idNumber} onChange={set("idNumber")} />}
        </Field>
        <Field label="Hora aproximada de llegada" hint="Opcional. La entrada es desde las 2 p. m.">
          {(p) => <input {...p} name="arrivalTime" className={inputClass} placeholder="Ejemplo: 6 p. m." value={guest.arrivalTime} onChange={set("arrivalTime")} />}
        </Field>

        {draft.agent && (
          <fieldset className="grid gap-4 rounded-2xl border border-brand-ink bg-brand-soft p-4">
            <legend className="px-1 font-bold">Agente del gobierno</legend>
            <Field label="Institución" error={errors.institution}>
              {(p) => <input {...p} name="institution" className={inputClass} value={institution} onChange={(e) => setInstitution(e.target.value)} />}
            </Field>
            <Field label="Número de carnet" error={errors.badge} hint="Muestre su carnet al llegar. Sin él se cobra la tarifa normal.">
              {(p) => <input {...p} name="badge" className={inputClass} value={badge} onChange={(e) => setBadge(e.target.value)} />}
            </Field>
          </fieldset>
        )}

        <Check checked={company} onChange={setCompany}>Necesito factura a nombre de empresa</Check>
        {company && (
          <Field label="Cédula jurídica" error={errors.companyId}>
            {(p) => <input {...p} name="companyId" className={inputClass} inputMode="numeric" value={guest.companyId} onChange={set("companyId")} />}
          </Field>
        )}

        <div>
          <label className={`flex items-start gap-3 rounded-xl border bg-white p-4 text-sm ${errors.privacy ? "border-danger" : "border-line"}`}>
            <input type="checkbox" name="privacy" className="mt-0.5 size-5 shrink-0" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            <span>
              Acepto que Sarapiquí Lodge use mis datos para gestionar la reserva, según la Ley 8968.{" "}
              <Link href="/privacidad" className="underline">Ver política de privacidad</Link>
            </span>
          </label>
          {errors.privacy && <p className="mt-1 text-xs font-semibold text-danger" role="alert">{errors.privacy}</p>}
        </div>
      </main>
      <SummaryBar>
        <StayDetails from={draft.checkIn} to={draft.checkOut} q={q} />
        <DepositLines total={q.total} percent={state.settings.depositPercent} />
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-stretch">
          <p>
            <span className="block text-xs text-muted">Total con IVA</span>
            <span className="text-xl font-bold">{colones(q.total)}</span>
          </p>
          <button type="submit" className={btn("primary")}>Revisar y pagar anticipo</button>
        </div>
      </SummaryBar>
     </BookingLayout>
    </form>
  );
}

export function Payment() {
  const state = useStore();
  const draft = useDraft();
  const rejected = useSearchParams().get("rechazado") === "1";
  const router = useRouter();

  let body = <Loading />;
  if (state && draft !== undefined) {
    const resolved = draft && resolveDraft(state, draft);
    if (!draft?.guest || !resolved) body = <NothingChosen />;
    else {
      const q = quoteDraft(state, resolved);
      const deposit = depositFor(q.total, state.settings.depositPercent);
      const split = (
        <div className="rounded-2xl bg-forest p-4 text-white">
          <Row strong label={`Paga hoy (${state.settings.depositPercent} %)`} value={colones(deposit)} />
          <Row label="Paga al llegar" value={colones(q.total - deposit)} />
        </div>
      );
      body = (
        <BookingLayout>
          <main className="mx-auto grid w-full max-w-3xl content-start gap-4 px-4 py-4 lg:px-0">
            {rejected && <Alert tone="danger">El pago fue rechazado y no se creó la reserva. Puede intentarlo de nuevo.</Alert>}
            <Card className="flex gap-3">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl">
                <Image src={asset("/img/hab2.jpg")} alt="" fill sizes="80px" className="object-cover" />
              </div>
              <div className="text-sm">
                <p className="font-bold">{plural(q.rooms, "habitación", "habitaciones")} · {peopleLabel(q.people)}</p>
                <p>{shortDate(draft.checkIn)} al {shortDate(draft.checkOut)}</p>
                <p>{nightsLabel(q.nights)} · {draft.guest.name}</p>
              </div>
            </Card>
            <Card>
              <QuoteLines q={q} />
              <div className="mt-2 border-t border-line pt-2">
                <Row strong label="Total con IVA" value={colones(q.total)} />
              </div>
            </Card>
            <div className="lg:hidden">{split}</div>
            <Card className="text-sm">
              <p className="font-bold">Si cambian los planes</p>
              <p>
                Cancelación gratis hasta 72 horas antes (se descuenta la comisión del cobro). Después, el anticipo queda como
                crédito por 6 meses. Si cerramos por inundación, usted elige: cambiar fecha, crédito o reembolso.
              </p>
            </Card>
          </main>
          <SummaryBar>
            <div className="mb-3 hidden lg:block">{split}</div>
            <button type="button" className={btn("primary", "w-full")} onClick={() => router.push("/pago/pasarela")}>
              Pagar {colones(deposit)}
            </button>
            <p className="mt-2 text-center text-xs text-muted">Se abre una pasarela externa (simulada en esta demo).</p>
          </SummaryBar>
        </BookingLayout>
      );
    }
  }

  return (
    <>
      <StepHeader title="Resumen y anticipo" back="/datos" step={3} wide />
      {body}
    </>
  );
}

/** Pantalla que imita a la pasarela externa. No pide datos de tarjeta. */
export function Gateway() {
  const state = useStore();
  const draft = useDraft();
  const router = useRouter();
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  // Mientras se redirige, el borrador ya se borró.
  if (paying) return <Loading />;
  if (!state || draft === undefined) return <Loading />;
  const resolved = draft && resolveDraft(state, draft);
  if (!draft?.guest || !resolved) return <NothingChosen />;
  const deposit = depositFor(quoteDraft(state, resolved).total, state.settings.depositPercent);
  const guest = draft.guest;

  function approve() {
    try {
      const booking = createBooking({ ...resolved!, guest, source: "web", deposit: "pasarela" });
      setPaying(true);
      saveDraft(null);
      router.replace(`/confirmacion?codigo=${booking.code}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-900 text-white">
      <p className="bg-amber-300 px-4 py-2 text-center text-sm font-bold text-slate-900">
        SIMULACIÓN: esta no es una pasarela real. No escriba datos de tarjeta.
      </p>
      <main className="m-auto w-full max-w-sm p-4">
        <div className="rounded-2xl bg-white p-6 text-center text-slate-900">
          <Lock className="mx-auto size-8 text-slate-500" aria-hidden />
          <h1 className="mt-2 text-lg font-bold">Pasarela de pagos de ejemplo</h1>
          <p className="text-sm text-slate-600">Comercio: Sarapiquí Lodge</p>
          <p className="mt-4 text-3xl font-bold">{colones(deposit)}</p>
          <p className="text-sm text-slate-600">Anticipo de la reserva</p>
          {error && <div className="mt-3"><Alert tone="danger">{error}</Alert></div>}
          <button type="button" onClick={approve} className="mt-5 min-h-12 w-full rounded-xl bg-slate-900 font-semibold text-white">
            Aprobar pago (simulado)
          </button>
          <button type="button" onClick={() => router.replace("/pago?rechazado=1")} className="mt-3 min-h-12 w-full rounded-xl border-2 border-slate-300 font-semibold">
            Rechazar pago
          </button>
        </div>
      </main>
    </div>
  );
}

export function Confirmation() {
  const state = useStore();
  const code = useSearchParams().get("codigo") ?? "";
  if (!state) return <Loading />;
  const booking = state.bookings.find((b) => b.code === code);

  if (!booking) {
    return (
      <main className="mx-auto max-w-md p-4 text-center">
        <p className="font-semibold">No encontramos esa reserva.</p>
        <Link href="/mi-reserva" className={btn("primary", "mt-3")}>Buscar mi reserva</Link>
      </main>
    );
  }

  return (
    <>
      <DemoNotice />
      <header className="bg-forest px-4 py-8 text-center text-white">
        <Logo className="mx-auto h-14 w-auto" />
        <span className="mx-auto mt-4 grid size-16 place-items-center rounded-full bg-brand text-forest">
          <CheckIcon className="size-8" strokeWidth={3} aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold">¡Reserva confirmada!</h1>
        <p className="text-sm">Código <strong data-testid="codigo">{booking.code}</strong></p>
      </header>
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Card>
          <Row label="Llegada" value={`${shortDate(booking.checkIn)}, desde ${state.settings.checkInTime}`} />
          <Row label="Salida" value={`${shortDate(booking.checkOut)}, antes de ${state.settings.checkOutTime}`} />
          <Row label="Habitaciones" value={booking.stays.length} />
          <Row label="Total" value={colones(bookingTotal(booking))} />
          <Row label="Anticipo pagado" value={colones(paidTotal(booking))} />
          <Row strong label="Saldo al llegar" value={colones(balance(booking))} />
        </Card>
        <p className="text-xs text-muted">
          En el sistema real se envía el detalle al correo y por WhatsApp. Los horarios están por confirmar.
        </p>
        <a
          href={whatsappLink(`Hola, mi reserva es ${booking.code}, del ${longDate(booking.checkIn)} al ${longDate(booking.checkOut)} (${dateRange(booking.checkIn, booking.checkOut)}).`)}
          target="_blank"
          rel="noreferrer"
          className={btn("primary", "w-full")}
        >
          Guardar en mi WhatsApp
        </a>
        <Link href={`/mi-reserva?codigo=${booking.code}`} className={btn("outline", "w-full")}>Ver mi reserva o extender</Link>
        <Link href="/" className={btn("outline", "w-full")}>Volver al inicio</Link>
      </main>
    </>
  );
}
