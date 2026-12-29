"use client";

import { colones, MEAL_LABELS, nightsLabel, peopleLabel, plural, shortDate } from "@/lib/domain/format";
import { depositFor, type Quote } from "@/lib/domain/pricing";
import { Row } from "../ui";

export function QuoteLines({ q }: { q: Quote }) {
  return (
    <>
      <Row label={`Hospedaje (${plural(q.rooms, "habitación", "habitaciones")}, ${nightsLabel(q.nights)})`} value={colones(q.lodgingBase)} />
      {q.discount && (
        <div className="text-brand-ink">
          <Row label={q.discount.label} value={`-${colones(q.discount.amount)}`} />
        </div>
      )}
      {q.mealLines.map((l) => (
        <Row key={l.key} label={`${MEAL_LABELS[l.key]} (${l.people} × ${l.nights})`} value={colones(l.amount)} />
      ))}
    </>
  );
}

/** Detalle de «Su reserva», solo en computadora (en celular no cabe en la barra). */
export function StayDetails({ from, to, q }: { from: string; to: string | null; q: Quote }) {
  return (
    <div className="mb-3 hidden border-b border-line pb-3 lg:block">
      <h2 className="mb-2 text-lg font-bold">Su reserva</h2>
      <Row label="Llegada" value={shortDate(from)} />
      <Row label="Salida" value={to ? shortDate(to) : "Elija la fecha"} />
      {q.rooms > 0 && (
        <>
          <Row label="Personas" value={peopleLabel(q.people)} />
          <div className="mt-2 border-t border-line pt-2">
            <QuoteLines q={q} />
          </div>
        </>
      )}
    </div>
  );
}

export function DepositLines({ total, percent }: { total: number; percent: number }) {
  const deposit = depositFor(total, percent);
  return (
    <div className="mb-3 hidden text-muted lg:block">
      <Row label={`Anticipo hoy (${percent} %)`} value={colones(deposit)} />
      <Row label="Saldo al llegar" value={colones(total - deposit)} />
    </div>
  );
}
