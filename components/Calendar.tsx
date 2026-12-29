"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { dayState, type DayState } from "@/lib/domain/availability";
import { addDays, addMonths, daysInMonth, nightsBetween, startOfMonth, TODAY, weekday } from "@/lib/domain/dates";
import { longDate, monthTitle } from "@/lib/domain/format";
import type { AppState, Filters, ISODate } from "@/lib/domain/types";

export interface Range {
  from: ISODate;
  /** Null mientras falta elegir la salida. */
  to: ISODate | null;
}

export function Calendar({
  state, filters, range, onChange,
}: {
  state: AppState;
  filters: Filters;
  range: Range;
  onChange: (range: Range) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(range.from));
  const picking = range.to === null;
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => addDays(month, i));

  const canEndAt = (day: ISODate) =>
    picking && day > range.from && nightsBetween(range.from, day).every((n) => dayState(state, n, filters) === "libre");

  function pick(day: ISODate) {
    if (canEndAt(day)) onChange({ from: range.from, to: day });
    else onChange({ from: day, to: null });
  }

  const nav = "grid size-11 place-items-center rounded-xl border border-line disabled:opacity-40";

  return (
    <div className="rounded-2xl border border-line bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className={nav} aria-label="Mes anterior" disabled={month <= startOfMonth(TODAY)} onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p className="font-semibold" aria-live="polite">{monthTitle(month)}</p>
        <button type="button" className={nav} aria-label="Mes siguiente" disabled={month >= addMonths(TODAY, 11)} onClick={() => setMonth(addMonths(month, 1))}>
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted" aria-hidden>
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <span key={i} className="py-1">{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: weekday(month) }, (_, i) => <span key={`x${i}`} />)}
        {days.map((day) => {
          const status: DayState = dayState(state, day, filters);
          const isEnd = day === range.from || day === range.to;
          const inRange = range.to !== null && day > range.from && day < range.to;
          const enabled = status === "libre" || canEndAt(day);
          const label = status === "lleno" ? "lleno" : status === "cerrado" ? "cerrado" : null;

          let style = "text-ink hover:bg-brand-soft";
          if (status === "pasado") style = "text-muted/40";
          if (status === "lleno") style = "bg-canvas text-muted line-through";
          if (status === "cerrado") style = "bg-danger-soft text-danger-ink line-through";
          if (inRange) style = "bg-brand-soft text-forest rounded-none";
          if (isEnd) style = "bg-forest text-white font-bold";

          return (
            <button
              key={day}
              type="button"
              disabled={!enabled}
              onClick={() => pick(day)}
              aria-pressed={isEnd || inRange}
              aria-label={`${longDate(day)}${label ? `, ${label}` : ""}`}
              data-date={day}
              className={`flex h-12 flex-col items-center justify-center rounded-lg text-sm leading-none disabled:cursor-not-allowed ${style}`}
            >
              {Number(day.slice(8))}
              {label && <span className="mt-0.5 text-[9px] no-underline">{label}</span>}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-center text-xs text-muted" role="status">
        {picking ? "Ahora elija la fecha de salida." : "Toque otra fecha para cambiar la llegada."}
      </p>
    </div>
  );
}
