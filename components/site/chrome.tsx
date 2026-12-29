"use client";

import { ChevronLeft, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { asset, MAPS_LINK, PHONE, WHATSAPP, whatsappLink } from "@/lib/site";
import { btn } from "../ui";

export { MAPS_LINK, PHONE, WHATSAPP, whatsappLink };

const LINKS = [
  { href: "/#habitaciones", label: "Habitaciones" },
  { href: "/#comedor", label: "Comedor" },
  { href: "/#area-comun", label: "Área común" },
  { href: "/tours", label: "Explore Sarapiquí" },
  { href: "/#como-llegar", label: "Cómo llegar" },
  { href: "/mi-reserva", label: "Mi reserva" },
];

export function Logo({ className = "h-14 w-auto" }: { className?: string }) {
  return <Image src={asset("/img/logo.png")} alt="Sarapiquí Lodge" width={132} height={56} className={className} priority />;
}

export function DemoNotice() {
  return (
    <p className="bg-warn px-4 py-1.5 text-center text-xs font-medium text-warn-ink">
      Demo: datos de ejemplo, no se cobra nada.{" "}
      <Link href="/demo" className="underline">Ver recorrido</Link>
    </p>
  );
}

/** Encabezado del sitio. Con `overlay` va encima de la foto principal. */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-20" : "relative z-20 bg-forest"}>
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" aria-label="Sarapiquí Lodge, inicio">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-6 text-sm font-semibold text-white lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 hover:underline">{l.label}</Link>
          ))}
          <Link href="/disponibilidad" className={btn()}>Reservar</Link>
        </nav>
        <button
          type="button"
          className="grid size-12 place-items-center rounded-xl border border-white/40 bg-forest/40 text-white lg:hidden"
          aria-expanded={open}
          aria-controls="menu-movil"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="menu-movil" aria-label="Menú" className="absolute inset-x-0 top-full z-30 border-t border-white/10 bg-forest px-4 pb-4 lg:hidden">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-white/10 py-3.5 font-semibold text-white">
              {l.label}
            </Link>
          ))}
          <Link href="/disponibilidad" className={btn("primary", "mt-3 w-full")}>Reservar</Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-forest px-4 py-8 text-center text-xs text-white/80">
      <p className="mb-2 text-sm">
        Teléfono <a className="font-semibold text-white underline" href="tel:+50627666316">{PHONE}</a> · WhatsApp{" "}
        <a className="font-semibold text-white underline" href={whatsappLink("Hola, quiero información de las cabinas.")} target="_blank" rel="noreferrer">{WHATSAPP}</a>
      </p>
      <p>
        <Link href="/politicas" className="inline-block py-2 underline">Políticas de reserva</Link> ·{" "}
        <Link href="/privacidad" className="inline-block py-2 underline">Privacidad</Link> · Factura electrónica disponible
      </p>
      <p>Sarapiquí Lodge · Precios y horarios de ejemplo</p>
      <p><Link href="/admin" className="inline-block py-2 underline">Acceso administración</Link></p>
    </footer>
  );
}

/**
 * Encabezado de los pasos de reserva. Con `wide`, en computadora se ve el menú
 * del sitio y el título pasa al cuerpo de la página.
 */
export function StepHeader({ title, back, step, wide = false }: { title: string; back: string; step?: number; wide?: boolean }) {
  return (
    <>
      <DemoNotice />
      {wide && (
        <div className="hidden lg:block">
          <SiteHeader />
        </div>
      )}
      <header className={`bg-forest text-white ${wide ? "lg:bg-transparent lg:text-ink" : ""}`}>
        <div className={`mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 ${wide ? "lg:max-w-5xl lg:pb-1 lg:pt-7" : ""}`}>
          <Link href={back} aria-label="Volver" className={`grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 ${wide ? "lg:border lg:border-line lg:bg-white" : ""}`}>
            <ChevronLeft aria-hidden />
          </Link>
          <h1 className={`flex-1 text-lg font-semibold leading-tight ${wide ? "lg:text-3xl lg:font-bold" : ""}`}>{title}</h1>
          {step && <p className={`shrink-0 text-xs font-semibold text-white/80 ${wide ? "lg:text-muted" : ""}`}>Paso {step} de 3</p>}
        </div>
      </header>
    </>
  );
}

/** En celular, una sola columna. En computadora, contenido a la izquierda y resumen a la derecha. */
export function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:mx-auto lg:grid lg:w-full lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-6 lg:px-4 lg:pb-12">
      {children}
    </div>
  );
}

/** Total y botón principal: barra fija abajo en celular, tarjeta al lado en computadora. */
export function SummaryBar({ children }: { children: React.ReactNode }) {
  return (
    <aside
      aria-label="Su reserva"
      className="sticky bottom-0 z-10 border-t border-line bg-white px-4 py-3 shadow-[0_-8px_24px_-16px_rgb(11_46_12/0.4)] lg:bottom-auto lg:top-4 lg:mt-4 lg:rounded-2xl lg:border lg:p-5 lg:shadow-card"
    >
      <div className="mx-auto max-w-3xl">{children}</div>
    </aside>
  );
}
