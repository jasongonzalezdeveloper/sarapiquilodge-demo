"use client";

import { BedDouble, ChevronRight, RotateCcw, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { saveDraft } from "@/lib/data/draft";
import { resetData } from "@/lib/data/store";
import { Logo } from "./site/chrome";
import { Alert, btn, Card, Modal } from "./ui";

const ENTRIES = [
  { href: "/", title: "Soy huésped", text: "Ver la página, reservar y pagar un anticipo de mentira.", icon: User },
  { href: "/admin", title: "Soy el hospedaje", text: "Panel de administración. Toque «Acceder».", icon: BedDouble },
];

const TRY = [
  { who: "Huésped", text: "Reserve una habitación y «pague» el anticipo. Luego búsquela en Hoy, Calendario y Reservas." },
  { who: "Huésped", text: "En «Mi reserva» use el código SL-2027-0114 y pida extender la estadía." },
  { who: "Hospedaje", text: "Resuelva la solicitud de extensión desde Hoy y vuelva a «Mi reserva» para ver la respuesta." },
  { who: "Hospedaje", text: "Haga un check-in con «Check-in rápido» y un check-out; la habitación pasa a Limpieza." },
  { who: "Hospedaje", text: "Cree una reserva por llamada con «Nueva reserva»." },
  { who: "Hospedaje", text: "Cambie un precio en Tarifas y haga una reserva nueva." },
  { who: "Hospedaje", text: "En Ajustes, Habitaciones, quite el aire a una habitación y filtre en la búsqueda pública." },
  { who: "Hospedaje", text: "Active el cierre por inundación, mire la página pública y reabra." },
];

export function DemoGuide() {
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <>
      <header className="bg-forest px-4 py-6 text-center text-white">
        <Logo className="mx-auto h-16 w-auto" />
        <h1 className="mt-3 text-2xl font-bold">Recorrido de la demo</h1>
        <p className="text-sm text-white/80">Datos de ejemplo, no se cobra nada. «Hoy» es el lunes 11 de enero de 2027.</p>
      </header>
      <main className="mx-auto w-full max-w-2xl space-y-4 p-4">
        {ENTRIES.map((e) => (
          <Link key={e.href} href={e.href} className="flex items-center gap-4 rounded-2xl border-2 border-forest bg-white p-5">
            <e.icon className="size-8 shrink-0 text-brand-ink" aria-hidden />
            <span className="flex-1">
              <span className="block text-lg font-bold">{e.title}</span>
              <span className="text-sm text-muted">{e.text}</span>
            </span>
            <ChevronRight aria-hidden />
          </Link>
        ))}
        <Card>
          <h2 className="mb-2 font-bold">Cosas para probar</h2>
          <ol className="space-y-2">
            {TRY.map((item, i) => (
              <li key={item.text} className="flex gap-3 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold">{i + 1}</span>
                <span><strong>{item.who}:</strong> {item.text}</span>
              </li>
            ))}
          </ol>
        </Card>
        {done && <Alert tone="green">Listo: los datos de ejemplo quedaron como al principio.</Alert>}
        <button type="button" className={btn("outline", "w-full")} onClick={() => { setDone(false); setConfirming(true); }}>
          <RotateCcw className="size-4" aria-hidden /> Reiniciar datos de ejemplo
        </button>
      </main>
      <Modal title="Reiniciar datos" open={confirming} onClose={() => setConfirming(false)}>
        <p className="text-sm">Se borran las reservas y cambios hechos en este navegador y vuelven los datos de ejemplo.</p>
        <button type="button" className={btn("danger", "mt-4 w-full")} onClick={() => { resetData(); saveDraft(null); setConfirming(false); setDone(true); }}>
          Sí, reiniciar
        </button>
        <button type="button" className={btn("outline", "mt-2 w-full")} onClick={() => setConfirming(false)}>Cancelar</button>
      </Modal>
    </>
  );
}
