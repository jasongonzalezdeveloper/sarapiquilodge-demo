"use client";

import {
  BarChart3, BedDouble, CalendarDays, ChevronLeft, ClipboardList, DollarSign, House, LogIn, LogOut, Plus, Settings, Sparkles, Waves,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logIn, logOut } from "@/lib/data/session";
import { useSession, useStore } from "../hooks";
import { MobileMenu } from "../MobileMenu";
import { Logo } from "../site/chrome";
import { btn, Field, inputClass, Loading, Pill } from "../ui";

const NAV = [
  { href: "/admin/hoy", label: "Hoy", icon: House },
  { href: "/admin/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/admin/reservas", label: "Reservas", icon: ClipboardList },
  { href: "/admin/limpieza", label: "Limpieza", icon: Sparkles },
  { href: "/admin/tarifas", label: "Tarifas", icon: DollarSign },
  { href: "/admin/reportes", label: "Reportes", icon: BarChart3 },
  { href: "/admin/ajustes", label: "Ajustes", icon: Settings },
];
const PAGES = [...NAV, { href: "/admin/habitaciones", label: "Habitaciones", icon: BedDouble }];
/** Las más usadas: van en la barra de abajo en celular. El resto queda en el menú. */
const QUICK = NAV.slice(0, 4);

/** La demo se exporta con barra final (`/admin/hoy/`); se quita para comparar rutas. */
const useRoute = () => usePathname().replace(/\/$/, "");

function PageLinks({ className }: { className: string }) {
  const route = useRoute();
  return (
    <div className={className}>
      {PAGES.map((item) => {
        const active = route === item.href || route.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${active ? "bg-brand text-forest" : "hover:bg-white/10"}`}>
            <item.icon className="size-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function SessionActions() {
  return (
    <>
      <Link href="/admin/cierre" className={btn("danger", "w-full")}>
        <Waves className="size-4" aria-hidden /> Cierre por inundación
      </Link>
      <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm hover:bg-white/10" onClick={logOut}>
        <LogOut className="size-4" aria-hidden /> Cerrar sesión
      </button>
    </>
  );
}

/** Pide acceso antes de mostrar cualquier pantalla del panel. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const route = useRoute();

  if (session === undefined) return <Loading />;
  if (!session) return <Login />;

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col bg-forest p-4 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto">
        <Logo />
        <Link href="/admin/checkin" className={btn("light", "mt-4")}>
          <LogIn className="size-4" aria-hidden /> Check-in rápido
        </Link>
        <nav aria-label="Panel" className="mt-4">
          <PageLinks className="flex flex-col gap-1" />
        </nav>
        <div className="mt-auto space-y-2 pt-4">
          <SessionActions />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">{children}</div>

      {NAV.some((n) => n.href === route) && (
        <div className="sticky bottom-0 z-20 border-t border-line bg-white lg:hidden">
          <div className="grid grid-cols-2 gap-2 p-2 pb-1">
            <Link href="/admin/checkin" className={btn("primary", "!px-2")}>
              <LogIn className="size-4" aria-hidden /> Check-in rápido
            </Link>
            <Link href="/admin/nueva" className={btn("dark", "!px-2")}>
              <Plus className="size-4" aria-hidden /> Nueva reserva
            </Link>
          </div>
          <nav aria-label="Accesos rápidos" className="grid grid-cols-4 gap-1 px-2 pb-1">
            {QUICK.map((item) => (
              <Link key={item.href} href={item.href} aria-current={route === item.href ? "page" : undefined} className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold ${route === item.href ? "bg-forest text-white" : "text-forest"}`}>
                <item.icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}

function Login() {
  const [user, setUser] = useState("recepcion@ejemplo.com");
  const [password, setPassword] = useState("demo");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-forest p-4">
      <Logo className="h-20 w-auto" />
      <form
        className="mt-6 w-full max-w-sm space-y-4 rounded-2xl bg-white p-6"
        onSubmit={(e) => {
          e.preventDefault();
          logIn();
        }}
      >
        <div>
          <h1 className="text-xl font-bold">Panel del hospedaje</h1>
          <p className="text-sm text-muted">Acceso de demostración: los datos ya están puestos, toque «Acceder».</p>
        </div>
        <Field label="Usuario">
          {(p) => <input {...p} className={inputClass} autoComplete="off" value={user} onChange={(e) => setUser(e.target.value)} />}
        </Field>
        <Field label="Contraseña">
          {(p) => <input {...p} type="password" className={inputClass} autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <button type="submit" className={btn("primary", "w-full")}>Acceder</button>
      </form>
      <Link href="/demo" className="mt-4 py-2 text-sm text-white underline">Volver a la demo</Link>
    </main>
  );
}

/** Encabezado y contenido de una pantalla del panel. */
export function AdminPage({
  title, subtitle, back, actions, wide, children,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  actions?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const state = useStore();
  return (
    <>
      <header className="relative z-30 flex items-center gap-3 bg-forest px-4 py-3 text-white lg:border-b lg:border-line lg:bg-white lg:px-6 lg:text-ink">
        {back && (
          <Link href={back} aria-label="Volver" className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 lg:border lg:border-line">
            <ChevronLeft aria-hidden />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold leading-tight">{title}</h1>
          {subtitle && <p className="text-xs text-white/80 lg:text-muted">{subtitle}</p>}
        </div>
        {actions}
        {!back && state && (state.closure ? <Pill tone="danger">Cerrado</Pill> : <Pill tone="green">Abierto</Pill>)}
        <MobileMenu label="Panel">
          <div className="grid grid-cols-2 gap-2 py-3">
            <Link href="/admin/checkin" className={btn("primary", "!px-2")}>
              <LogIn className="size-4" aria-hidden /> Check-in rápido
            </Link>
            <Link href="/admin/nueva" className={btn("light", "!px-2")}>
              <Plus className="size-4" aria-hidden /> Nueva reserva
            </Link>
          </div>
          <PageLinks className="grid grid-cols-2 gap-1" />
          <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
            <SessionActions />
          </div>
        </MobileMenu>
      </header>
      <main className={`mx-auto w-full flex-1 space-y-4 p-4 lg:p-6 ${wide ? "max-w-6xl" : "max-w-2xl"}`}>
        {state ? children : <Loading />}
      </main>
    </>
  );
}
