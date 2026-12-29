"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { addDays, TODAY } from "@/lib/domain/dates";
import { colones, MEAL_LABELS, METHOD_LABELS, SOURCE_LABELS } from "@/lib/domain/format";
import { MEAL_KEYS } from "@/lib/domain/pricing";
import { bookingsCsv, buildReport, kitchenFor, PERIODS, type Report } from "@/lib/domain/reports";
import type { PaymentMethod, Source } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { btn, Card, Row } from "../ui";
import { AdminPage } from "./shell";

const percent = (n: number) => `${Math.round(n * 100)} %`;

function download(name: string, csv: string) {
  // El BOM hace que Excel lea bien las tildes.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function summaryCsv(label: string, r: Report) {
  const rows: [string, string | number][] = [
    ["Periodo", label],
    ["Ocupación (%)", Math.round(r.occupancy * 100)],
    ["Noches vendidas", r.nightsSold],
    ["Ingresos totales", r.revenue],
    ["Hospedaje", r.lodgingRevenue],
    ["Comidas", r.mealRevenue],
    ["Otros cargos", r.extraRevenue],
    ["ADR", r.adr],
    ["RevPAR", r.revpar],
    ["Reservas", r.bookings],
    ["Cancelaciones", r.cancellations],
    ["No se presentaron", r.noShows],
    ...Object.entries(r.byMethod).map(([k, v]) => [`Cobrado por ${METHOD_LABELS[k as PaymentMethod]}`, v] as [string, number]),
  ];
  return [["Indicador", "Valor"], ...rows].map((row) => row.map((v) => `"${v}"`).join(",")).join("\r\n");
}

function Bar({ label, ratio, value }: { label: string; ratio: number; value: string }) {
  return (
    <div className="py-1">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-2.5 rounded-full bg-canvas" aria-hidden>
        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
    </div>
  );
}

export function Reports() {
  const state = useStore();
  const [periodId, setPeriodId] = useState("enero");
  const chosen = PERIODS.find((p) => p.id === periodId)!;

  function content() {
    if (!state) return null;
    const r = buildReport(state, chosen.period);
    const sources = Object.values(r.bySource).reduce((a, b) => a + b, 0);
    const today = kitchenFor(state, TODAY);
    const tomorrow = kitchenFor(state, addDays(TODAY, 1));

    return (
      <>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Periodo">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === periodId} className={btn(p.id === periodId ? "dark" : "outline", "!px-2")} onClick={() => setPeriodId(p.id)}>
              {p.label}
            </button>
          ))}
        </div>

        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["ocupacion", "Ocupación", percent(r.occupancy)],
            ["ingresos", "Ingresos", colones(r.revenue)],
            ["adr", "ADR (precio medio por noche vendida)", colones(r.adr)],
            ["revpar", "RevPAR (por habitación disponible)", colones(r.revpar)],
          ].map(([id, label, value]) => (
            <Card key={id} className="flex flex-col-reverse justify-end" data-testid={`reporte-${id}`}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl font-bold">{value}</dd>
            </Card>
          ))}
        </dl>

        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <Card>
            <h2 className="mb-1 font-bold">Ocupación por piso</h2>
            <Bar label="Primer piso" ratio={r.byFloor[1]} value={percent(r.byFloor[1])} />
            <Bar label="Segundo piso" ratio={r.byFloor[2]} value={percent(r.byFloor[2])} />
            <p className="mt-1 text-xs text-muted">{r.nightsSold} de {r.nightsAvailable} noches-habitación.</p>
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">Ingresos</h2>
            <Row label="Hospedaje" value={colones(r.lodgingRevenue)} />
            <Row label="Comidas" value={colones(r.mealRevenue)} />
            <Row label="Otros cargos" value={colones(r.extraRevenue)} />
            <Row strong label="Total" value={colones(r.revenue)} />
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">Cobros por método</h2>
            {Object.entries(r.byMethod).map(([k, v]) => (
              <Row key={k} label={METHOD_LABELS[k as PaymentMethod]} value={colones(v)} />
            ))}
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">Origen de las reservas</h2>
            {Object.entries(r.bySource).map(([k, v]) => (
              <Bar key={k} label={SOURCE_LABELS[k as Source]} ratio={sources ? v / sources : 0} value={String(v)} />
            ))}
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">Estadías y cancelaciones</h2>
            <Row label="Reservas" value={r.bookings} />
            <Row label="Estadía promedio" value={`${r.averageStay.toFixed(1)} noches`} />
            <Row label="Cancelaciones" value={r.cancellations} />
            <Row label="No se presentaron" value={r.noShows} />
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">Comedor</h2>
            <table className="w-full text-sm">
              <caption className="sr-only">Raciones por tipo de comida</caption>
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th scope="col" className="py-1">Comida</th>
                  <th scope="col" className="text-right">Hoy</th>
                  <th scope="col" className="text-right">Mañana</th>
                  <th scope="col" className="text-right">{chosen.label}</th>
                </tr>
              </thead>
              <tbody>
                {MEAL_KEYS.map((k) => (
                  <tr key={k} className="border-t border-line">
                    <th scope="row" className="py-1 text-left font-normal">{MEAL_LABELS[k]}</th>
                    <td className="text-right tabular-nums">{today[k]}</td>
                    <td className="text-right font-bold tabular-nums">{tomorrow[k]}</td>
                    <td className="text-right tabular-nums">{r.meals[k]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className={btn("outline")} onClick={() => download(`resumen-${periodId}.csv`, summaryCsv(chosen.label, r))}>
            <Download className="size-4" aria-hidden /> Descargar resumen (CSV)
          </button>
          <button type="button" className={btn("outline")} onClick={() => download(`reservas-${periodId}.csv`, bookingsCsv(state, chosen.period))}>
            <Download className="size-4" aria-hidden /> Descargar reservas (CSV)
          </button>
        </div>
      </>
    );
  }

  return (
    <AdminPage title="Reportes" subtitle="Calculados con los datos de ejemplo" wide>
      {content()}
    </AdminPage>
  );
}
