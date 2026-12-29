"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { roomTypes, type RoomType } from "@/lib/domain/availability";
import { addDays, isISODate, TODAY } from "@/lib/domain/dates";
import { colones, dateRange, floorLabel, nightsLabel, peopleLabel, plural, roomFeatures } from "@/lib/domain/format";
import { MEAL_KEYS, nightlyRate, quote } from "@/lib/domain/pricing";
import { MEAL_LABELS } from "@/lib/domain/format";
import type { AppState, Filters, MealKey } from "@/lib/domain/types";
import { getDraft, saveDraft, type BookingDraft } from "@/lib/data/draft";
import { Calendar, type Range } from "../Calendar";
import { useStore } from "../hooks";
import { Alert, btn, Card, Check, Loading, Pill, Stepper } from "../ui";
import { BookingLayout, StepHeader, SummaryBar } from "./chrome";
import { DepositLines, StayDetails } from "./Summary";
import { asset } from "@/lib/site";

export function Availability() {
  const state = useStore();
  return (
    <>
      <StepHeader title="Elija fechas y habitación" back="/" step={1} wide />
      {state ? <Picker state={state} /> : <Loading />}
    </>
  );
}

/** Reparte las personas entre las habitaciones, sin pasar de la capacidad. */
function spread(rooms: BookingDraft["rooms"], types: RoomType[], people: number) {
  let left = people;
  return rooms.map((room, i) => {
    const max = types.find((t) => t.key === room.type)?.capacity ?? 2;
    const share = Math.min(max, Math.max(1, Math.ceil(left / (rooms.length - i))));
    left -= share;
    return { ...room, people: share };
  });
}

function Picker({ state }: { state: AppState }) {
  const router = useRouter();
  const params = useSearchParams();
  const [initial] = useState(() => {
    const draft = getDraft();
    const from = params.get("llegada");
    const to = params.get("salida");
    const fromUrl = isISODate(from) && isISODate(to) && from >= TODAY && to > from;
    const opening = state.closure?.until ?? TODAY;
    const start = state.closure && opening > TODAY ? opening : TODAY;
    const people = Math.min(16, Math.max(1, Number(params.get("personas")) || 2));
    // Al volver de "Sus datos" se conserva lo que ya había elegido.
    if (draft && !from) {
      return {
        range: { from: draft.checkIn, to: draft.checkOut } as Range,
        filters: draft.filters,
        people: draft.rooms.reduce((n, r) => n + r.people, 0) || 2,
        rooms: draft.rooms,
        meals: draft.meals,
        agent: draft.agent,
      };
    }
    return {
      range: (fromUrl ? { from, to } : { from: start, to: addDays(start, 3) }) as Range,
      filters: { ac: params.get("aire") === "1", shower: params.get("ducha") === "1" },
      people,
      rooms: [] as BookingDraft["rooms"],
      meals: [] as MealKey[],
      agent: false,
    };
  });

  const [range, setRange] = useState<Range>(initial.range);
  const [filters, setFilters] = useState<Filters>(initial.filters);
  const [people, setPeople] = useState(initial.people);
  const [picked, setPicked] = useState(initial.rooms);
  const [meals, setMeals] = useState<MealKey[]>(initial.meals);
  const [agent, setAgent] = useState(initial.agent);
  const [showCalendar, setShowCalendar] = useState(false);

  const complete = range.to !== null;
  const out = range.to ?? addDays(range.from, 1);
  const search = { checkIn: range.from, checkOut: out, filters };
  const types = complete ? roomTypes(state, search) : [];

  // Si cambian las fechas o los filtros, se quitan las habitaciones que ya no están libres.
  const counts = new Map<string, number>();
  const rooms = picked.filter((r) => {
    const used = (counts.get(r.type) ?? 0) + 1;
    counts.set(r.type, used);
    return used <= (types.find((t) => t.key === r.type)?.free.length ?? 0);
  });
  const sleeps = rooms.reduce((n, r) => n + r.people, 0);

  const total = quote({
    checkIn: range.from,
    checkOut: out,
    stays: rooms.map((r, i) => ({ roomId: String(i), people: r.people, from: range.from, to: out })),
    meals,
    agent,
    rates: state.rates,
    offers: state.offers,
  });

  function setCount(type: RoomType, count: number) {
    const others = rooms.filter((r) => r.type !== type.key);
    const mine = Array.from({ length: count }, () => ({ type: type.key, people: 1 }));
    setPicked(spread([...others, ...mine], types, people));
  }

  function changePeople(value: number) {
    setPeople(value);
    setPicked(spread(rooms, types, value));
  }

  function setRoomPeople(index: number, value: number) {
    const next = rooms.map((r, i) => (i === index ? { ...r, people: value } : r));
    setPicked(next);
    setPeople(next.reduce((n, r) => n + r.people, 0));
  }

  function next() {
    const previous = getDraft();
    saveDraft({
      ...previous,
      checkIn: range.from,
      checkOut: out,
      filters,
      rooms,
      meals,
      agent,
    });
    router.push("/datos");
  }

  const relax = (["ac", "shower"] as const)
    .filter((key) => filters[key])
    .map((key) => ({ key, count: roomTypes(state, { ...search, filters: { ...filters, [key]: false } }).reduce((n, t) => n + t.free.length, 0) }));

  return (
    <BookingLayout>
      <main className="mx-auto grid w-full max-w-3xl content-start gap-4 px-4 py-4 lg:px-0">
        {state.closure && (
          <Alert tone="danger">
            Estamos cerrados por inundación. Las fechas marcadas como cerradas no se pueden reservar.
          </Alert>
        )}

        <section aria-label="Fechas y personas" className="space-y-3">
          <button type="button" className={`flex w-full items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 text-left ${complete ? "lg:hidden" : ""}`} aria-expanded={showCalendar || !complete} onClick={() => setShowCalendar(!showCalendar)}>
            <span>
              <span className="block text-xs text-muted">Fechas</span>
              <span className="font-semibold">
                {complete ? `${dateRange(range.from, out)} · ${nightsLabel(total.nights)}` : "Elija la salida"}
              </span>
            </span>
            <span className="text-sm font-semibold text-brand-ink">{showCalendar || !complete ? "Ocultar" : "Cambiar"}</span>
          </button>
          {/* En computadora el calendario queda siempre a la vista. */}
          <div className={showCalendar || !complete ? "" : "hidden lg:block"}>
            <Calendar state={state} filters={filters} range={range} onChange={(r) => { setRange(r); if (r.to) setShowCalendar(false); }} />
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-2">
            <span className="font-semibold">{peopleLabel(people)}</span>
            <Stepper label="personas en total" value={people} min={1} max={16} onChange={changePeople} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Check checked={filters.ac} onChange={(ac) => setFilters({ ...filters, ac })}>Con aire acondicionado</Check>
            <Check checked={filters.shower} onChange={(shower) => setFilters({ ...filters, shower })}>Con ducha</Check>
          </div>
        </section>

        <section aria-labelledby="libres" className="space-y-3">
          <h2 id="libres" className="text-lg font-bold">Habitaciones libres</h2>
          {complete && types.length === 0 && (
            <Alert>
              <p className="font-semibold">No hay habitaciones libres con esa búsqueda.</p>
              {relax.filter((r) => r.count > 0).map((r) => (
                <button key={r.key} type="button" className={btn("outline", "mt-2 w-full")} onClick={() => setFilters({ ...filters, [r.key]: false })}>
                  Quitar «{r.key === "ac" ? "Con aire acondicionado" : "Con ducha"}» ({plural(r.count, "libre")})
                </button>
              ))}
              {relax.every((r) => r.count === 0) && <p className="mt-1">Pruebe con otras fechas.</p>}
            </Alert>
          )}
          {types.map((type) => {
            const count = rooms.filter((r) => r.type === type.key).length;
            const perRoom = Math.min(type.capacity, people);
            return (
              <Card key={type.key} className={`flex gap-3 ${count ? "border-brand-ink ring-1 ring-brand-ink" : ""}`} data-testid="tipo-habitacion">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl sm:w-28">
                  <Image src={asset(type.floor === 1 ? "/img/hab1.jpg" : "/img/hab2.jpg")} alt="" fill sizes="112px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold leading-tight">{floorLabel(type.floor)}</h3>
                  <p className="text-xs text-muted">{roomFeatures(type).join(" · ")} · hasta {peopleLabel(type.capacity)}</p>
                  <p className="mt-1">
                    <Pill tone={type.free.length === 1 ? "warn" : "green"}>
                      {type.free.length === 1 ? "¡Queda 1!" : `Quedan ${type.free.length} de ${type.total}`}
                    </Pill>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm">
                      <strong>{colones(nightlyRate(state.rates.perNight, perRoom))}</strong>
                      <span className="text-xs text-muted"> / noche ({perRoom} pers.)</span>
                    </p>
                    <Stepper label={`habitaciones de ${floorLabel(type.floor)}, ${roomFeatures(type).join(", ")}`} value={count} min={0} max={type.free.length} onChange={(v) => setCount(type, v)} />
                  </div>
                </div>
              </Card>
            );
          })}
        </section>

        {rooms.length > 1 && (
          <section aria-labelledby="reparto">
            <h2 id="reparto" className="mb-2 text-lg font-bold">Personas por habitación</h2>
            <Card className="space-y-2">
              {rooms.map((r, i) => {
                const type = types.find((t) => t.key === r.type)!;
                return (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="text-sm">
                      <strong>Habitación {i + 1}</strong>
                      <span className="block text-xs text-muted">{floorLabel(type.floor)}, {plural(type.beds, "cama")}</span>
                    </span>
                    <Stepper label={`personas en la habitación ${i + 1}`} value={r.people} min={1} max={type.capacity} onChange={(v) => setRoomPeople(i, v)} />
                  </div>
                );
              })}
            </Card>
          </section>
        )}

        <fieldset>
          <legend className="mb-2 text-lg font-bold">Comidas (opcional)</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {MEAL_KEYS.map((key) => (
              <Check key={key} checked={meals.includes(key)} onChange={(on) => setMeals(on ? [...meals, key] : meals.filter((m) => m !== key))}>
                <span className="block font-semibold">{MEAL_LABELS[key]}</span>
                <span className="text-xs text-muted">{colones(state.rates.meals[key])} por persona y noche</span>
              </Check>
            ))}
          </div>
        </fieldset>

        {state.rates.agent.enabled && (
          <Check checked={agent} onChange={setAgent}>
            <span className="block font-semibold">Soy agente del gobierno</span>
            <span className="text-xs text-muted">
              Tarifa especial desde {colones(state.rates.agent.perNight[0])} por noche. Se verifica su carnet al llegar.
            </span>
          </Check>
        )}
      </main>

      <SummaryBar>
        <StayDetails from={range.from} to={range.to} q={total} />
        {rooms.length > 0 && <DepositLines total={total.total} percent={state.settings.depositPercent} />}
        {rooms.length > 0 && sleeps < people && (
          <p className="mb-2 text-xs font-semibold text-danger" role="alert">
            Faltan camas para {peopleLabel(people - sleeps)}. Agregue otra habitación.
          </p>
        )}
        {total.discount && rooms.length > 0 && (
          <p className="mb-1 text-xs font-semibold text-brand-ink">
            {total.discount.label}: ahorra {colones(total.discount.amount)}
          </p>
        )}
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-stretch">
          <p>
            <span className="block text-xs text-muted">
              {rooms.length ? `${plural(rooms.length, "habitación", "habitaciones")} · ${peopleLabel(sleeps)} · ${nightsLabel(total.nights)}` : "Elija una habitación"}
            </span>
            <span className="text-xl font-bold" data-testid="total">{colones(total.total)}</span>
          </p>
          <button type="button" className={btn("primary", "px-8")} disabled={!complete || rooms.length === 0 || sleeps < people} onClick={next}>
            Continuar
          </button>
        </div>
      </SummaryBar>
    </BookingLayout>
  );
}
