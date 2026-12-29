"use client";

import { ArrowRight, Car, Snowflake, Truck, Wifi } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { availableRooms, isClosedNight } from "@/lib/domain/availability";
import { addDays, diffDays, TODAY } from "@/lib/domain/dates";
import { colones, floorLabel, longDate, nightsLabel, peopleLabel, shortDate } from "@/lib/domain/format";
import { nightlyRate } from "@/lib/domain/pricing";
import type { AppState, Filters, Floor } from "@/lib/domain/types";
import { getTours } from "@/lib/data/tours";
import { Calendar, type Range } from "../Calendar";
import { useStore } from "../hooks";
import { btn, Card, Check, Loading, Pill, Stepper } from "../ui";
import { DemoNotice, MAPS_LINK, PHONE, SiteFooter, SiteHeader, WHATSAPP, whatsappLink } from "./chrome";
import { asset } from "@/lib/site";

export function Home() {
  const state = useStore();
  const closed = state ? isClosedNight(state, TODAY) : false;
  return (
    <>
      <DemoNotice />
      {state && closed ? <ClosedHome state={state} /> : <OpenHome state={state} />}
    </>
  );
}

function searchHref(range: Range, people: number, filters: Filters) {
  const q = new URLSearchParams({
    llegada: range.from,
    salida: range.to ?? addDays(range.from, 1),
    personas: String(people),
  });
  if (filters.ac) q.set("aire", "1");
  if (filters.shower) q.set("ducha", "1");
  return `/disponibilidad?${q}`;
}

function OpenHome({ state }: { state: AppState | null }) {
  const router = useRouter();
  const [range, setRange] = useState<Range>({ from: TODAY, to: addDays(TODAY, 3) });
  const [people, setPeople] = useState(2);
  const [filters, setFilters] = useState<Filters>({ ac: false, shower: false });
  const [picking, setPicking] = useState(false);
  const out = range.to ?? addDays(range.from, 1);

  return (
    <>
      <div className="relative">
        <SiteHeader overlay />
        <section className="relative isolate flex min-h-[30rem] items-end px-4 pb-24 pt-24 text-white lg:min-h-[34rem]">
          <Image src={asset("/img/hero.jpg")} alt="Vista aérea del bosque alrededor del lodge" fill priority sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest/90 via-forest/50 to-forest/40" />
          <div className="mx-auto w-full max-w-5xl">
            <p className="mb-3 inline-block rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-forest">Puerto Viejo de Sarapiquí</p>
            <h1 className="max-w-xl text-4xl font-bold leading-[1.1] lg:text-6xl">Descanse bien después del trabajo</h1>
            <p className="mt-3 max-w-md text-sm lg:text-base">
              Cabinas céntricas, comedor y parqueo privado para su vehículo o camión, rodeados de naturaleza.
            </p>
          </div>
        </section>
      </div>

      <main>
        <section aria-label="Buscar habitación" className="relative z-10 mx-auto -mt-16 max-w-5xl px-4">
          <Card className="shadow-xl lg:p-5">
            <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto_auto] lg:items-stretch">
              <div className="grid grid-cols-2 gap-3 lg:col-span-2">
                {([["Llegada", range.from], ["Salida", range.to]] as const).map(([label, value]) => (
                  <button
                    key={label}
                    type="button"
                    aria-expanded={picking}
                    onClick={() => setPicking(!picking)}
                    className="min-h-14 rounded-xl border border-line px-3 text-left"
                  >
                    <span className="block text-xs text-muted">{label}</span>
                    <span className="block font-semibold">{value ? shortDate(value) : "Elija"}</span>
                  </button>
                ))}
              </div>
              <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-line px-3 py-1">
                <span className="text-sm">
                  <span className="block font-semibold">{peopleLabel(people)}</span>
                  <span className="text-xs text-brand-ink">{nightsLabel(diffDays(range.from, out))}</span>
                </span>
                <Stepper label="personas" value={people} min={1} max={16} onChange={setPeople} />
              </div>
              <button type="button" className={btn("primary", "min-h-14 lg:px-8")} onClick={() => router.push(searchHref(range, people, filters))}>
                Ver disponibilidad
              </button>
            </div>
            <fieldset className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex">
              <legend className="sr-only">Filtros opcionales</legend>
              <Check checked={filters.ac} onChange={(ac) => setFilters({ ...filters, ac })}>Con aire acondicionado</Check>
              <Check checked={filters.shower} onChange={(shower) => setFilters({ ...filters, shower })}>Con ducha</Check>
            </fieldset>
            {picking && state && (
              <div className="mx-auto mt-3 max-w-sm">
                <Calendar
                  state={state}
                  filters={filters}
                  range={range}
                  onChange={(next) => {
                    setRange(next);
                    if (next.to) setPicking(false);
                  }}
                />
              </div>
            )}
          </Card>
        </section>

        <section id="habitaciones" className="mx-auto max-w-5xl scroll-mt-4 px-4 py-10">
          <h2 className="text-2xl font-bold lg:text-3xl">Habitaciones</h2>
          <p className="mt-1 text-sm text-muted">
            De 1 o 2 camas, con baño, TV e internet. La mayoría con aire acondicionado. Desayuno opcional.
          </p>
          {state ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {([1, 2] as Floor[]).map((floor) => (
                <FloorCard key={floor} state={state} floor={floor} from={range.from} to={out} people={people} filters={filters} href={searchHref(range, people, filters)} />
              ))}
            </div>
          ) : (
            <Loading />
          )}
          <p className="mt-3 text-xs text-muted">
            Precio por habitación y por noche según la cantidad de personas. Precios y cantidades de ejemplo. IVA incluido.
          </p>
        </section>

        <section id="comedor" className="scroll-mt-4 bg-forest py-10 text-white">
          <div className="mx-auto grid max-w-5xl gap-5 px-4 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-bold lg:text-3xl">Comedor</h2>
              <p className="mt-2 text-sm text-white/85">
                Agregue sus comidas a la reserva y empiece el día sin salir del lodge.
              </p>
              {state && (
                <ul className="mt-4 space-y-1 text-sm">
                  <li>Desayuno <strong>{colones(state.rates.meals.desayuno)}</strong> por persona</li>
                  <li>Almuerzo <strong>{colones(state.rates.meals.almuerzo)}</strong> por persona</li>
                  <li>Cena <strong>{colones(state.rates.meals.cena)}</strong> por persona</li>
                </ul>
              )}
              <p className="mt-3 text-xs text-white/70">Horario y menú: por confirmar.</p>
            </div>
            <div className="grid min-h-44 place-items-center rounded-2xl bg-forest-soft text-sm text-white/70">Foto del comedor</div>
          </div>
        </section>

        <ToursStrip />

        <section id="area-comun" className="mx-auto grid max-w-5xl scroll-mt-4 gap-5 px-4 py-10 lg:grid-cols-2 lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src={asset("/img/deck.jpg")} alt="Terraza de madera con jardín en el área común" fill sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
          </div>
          <div>
            <h2 className="text-2xl font-bold lg:text-3xl">Área común</h2>
            <p className="mt-2 text-sm text-muted">Una terraza entre jardines para descansar al final del día.</p>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {[
                [Truck, "Parqueo para camión"],
                [Car, "Parqueo privado y seguro"],
                [Wifi, "Internet y TV"],
                [Snowflake, "Aire acondicionado"],
              ].map(([Icon, label]) => {
                const I = Icon as typeof Car;
                return (
                  <li key={label as string} className="flex items-center gap-2 rounded-xl border border-line bg-white p-3 text-sm font-medium">
                    <I className="size-5 shrink-0 text-brand-ink" aria-hidden />
                    {label as string}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <Location />
      </main>
      <SiteFooter />

      <div className="sticky bottom-0 z-20 flex gap-3 border-t border-line bg-white p-3 lg:hidden">
        <a href={whatsappLink("Hola, quiero consultar por una habitación.")} target="_blank" rel="noreferrer" className={btn("outline")}>WhatsApp</a>
        <Link href={searchHref(range, people, filters)} className={btn("primary", "flex-1")}>Reservar ahora</Link>
      </div>
    </>
  );
}

function FloorCard({
  state, floor, from, to, people, filters, href,
}: {
  state: AppState;
  floor: Floor;
  from: string;
  to: string;
  people: number;
  filters: Filters;
  href: string;
}) {
  const total = state.rooms.filter((r) => r.floor === floor && r.status === "activa").length;
  const free = availableRooms(state, { checkIn: from, checkOut: to, filters }).filter((r) => r.floor === floor).length;
  const photo = floor === 1 ? "/img/hab1.jpg" : "/img/pasillo.jpg";
  const perRoom = Math.min(people, 4);
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="relative aspect-[16/10]">
        <Image src={asset(photo)} alt={floor === 1 ? "Habitación del primer piso" : "Corredor del segundo piso"} fill sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
        <p className="absolute left-3 top-3">
          {free === 0 ? <Pill tone="danger">Sin espacio en esas fechas</Pill>
            : free === 1 ? <Pill tone="warn">¡Queda 1 de {total}!</Pill>
            : <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold">Quedan {free} de {total}</span>}
        </p>
      </div>
      <div className="p-4">
        <h3 className="text-lg font-bold">{floorLabel(floor)}</h3>
        <p className="text-xs text-muted">
          {floor === 1 ? "Acceso directo desde el parqueo." : "Corredor con vista al bosque."}
        </p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <p>
            <span className="text-xl font-bold">{colones(nightlyRate(state.rates.perNight, perRoom))}</span>
            <span className="block text-xs text-muted">por noche, {peopleLabel(perRoom)}</span>
          </p>
          <Link href={href} className={btn("dark")}>Reservar</Link>
        </div>
      </div>
    </article>
  );
}

function ToursStrip() {
  return (
    <section className="mx-auto max-w-5xl px-4 pt-10">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold lg:text-3xl">Explore Sarapiquí</h2>
          <p className="mt-1 text-sm text-muted">Tours cerca del lodge. Consulte por WhatsApp.</p>
        </div>
        <Link href="/tours" className="flex shrink-0 items-center gap-1 py-2 text-sm font-semibold text-brand-ink">
          Ver todos <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {getTours().slice(0, 4).map((t) => (
          <li key={t.slug}>
            <Link href={`/tours/${t.slug}`} className="block overflow-hidden rounded-2xl border border-line bg-white shadow-card">
              <span className="relative block aspect-[4/3]">
                <Image src={asset(t.photos[0])} alt="" fill sizes="(min-width: 1024px) 240px, 50vw" className="object-cover" />
              </span>
              <span className="block p-3 text-sm font-semibold">{t.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Location() {
  return (
    <section id="como-llegar" className="mx-auto grid max-w-5xl scroll-mt-4 gap-5 px-4 pb-10 lg:grid-cols-2 lg:items-center">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:order-2">
        <Image src={asset("/img/aereo.jpg")} alt="Vista aérea del lodge y su parqueo" fill sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
      </div>
      <div>
        <h2 className="text-2xl font-bold lg:text-3xl">Cómo llegar</h2>
        <p className="mt-2 text-sm text-muted">En el centro de Puerto Viejo de Sarapiquí, Heredia.</p>
        <a href={MAPS_LINK} target="_blank" rel="noreferrer" className={btn("outline", "mt-4 w-full sm:w-72")}>Abrir en Google Maps</a>
        <p className="mt-4 text-sm">
          Teléfono <a className="font-bold underline" href="tel:+50627666316">{PHONE}</a>
          <br />
          WhatsApp <a className="font-bold underline" href={whatsappLink("Hola, quiero información.")} target="_blank" rel="noreferrer">{WHATSAPP}</a>
        </p>
      </div>
    </section>
  );
}

function ClosedHome({ state }: { state: AppState }) {
  const until = state.closure?.until ?? null;
  const [range, setRange] = useState<Range>({ from: until ?? TODAY, to: null });
  const router = useRouter();
  return (
    <>
      <div className="bg-danger px-4 py-3 text-center text-white" role="alert">
        <p className="font-bold">Cerrado temporalmente por inundación</p>
        <p className="text-sm">{until ? `Reabrimos aproximadamente el ${longDate(until)}.` : "Avisaremos la fecha de reapertura."}</p>
      </div>
      <SiteHeader />
      <main>
        <section className="relative isolate px-4 py-14 text-center text-white">
          <Image src={asset("/img/rio.jpg")} alt="" fill sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-forest/85" />
          <h1 className="text-4xl font-bold">Volvemos pronto</h1>
          <p className="mx-auto mt-3 max-w-md text-sm">
            {state.closure?.message ?? "El río creció y preferimos cuidar a nuestros huéspedes."}
            {until && " Ya puede reservar a partir de la reapertura."}
          </p>
        </section>
        <div className="mx-auto grid max-w-3xl gap-4 px-4 py-6 lg:grid-cols-2 lg:items-start">
          <div className="space-y-3">
            <Calendar state={state} filters={{ ac: false, shower: false }} range={range} onChange={setRange} />
            {until && (
              <button type="button" className={btn("primary", "w-full")} onClick={() => router.push(searchHref({ from: range.from, to: range.to ?? addDays(range.from, 3) }, 2, { ac: false, shower: false }))}>
                Reservar desde el {longDate(until).replace(/^\S+ /, "")}
              </button>
            )}
          </div>
          <Card>
            <h2 className="font-bold">¿Ya tenía reserva en estas fechas?</h2>
            <p className="mt-1 text-sm text-muted">Usted elige, sin costo:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>Cambiar de fecha</li>
              <li>Crédito por 12 meses</li>
              <li>Reembolso del anticipo</li>
            </ul>
            <Link href="/mi-reserva" className={btn("dark", "mt-4 w-full")}>Ver mi reserva</Link>
            <a href={whatsappLink("Hola, tengo una reserva y vi que están cerrados por inundación.")} target="_blank" rel="noreferrer" className={btn("outline", "mt-3 w-full")}>
              Consultar por WhatsApp
            </a>
          </Card>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
