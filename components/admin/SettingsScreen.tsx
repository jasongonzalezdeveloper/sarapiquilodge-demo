"use client";

import { BedDouble, ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EXAMPLE_ALLY } from "@/lib/data/examples";
import { logOut } from "@/lib/data/session";
import { saveSettings } from "@/lib/data/settings";
import type { AppState, Settings } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { PHONE, WHATSAPP } from "../site/chrome";
import { Alert, btn, Card, Check, Field, inputClass, Row } from "../ui";
import { ClosureLink } from "./common";
import { AdminPage } from "./shell";

export function SettingsScreen() {
  const state = useStore();
  return (
    <AdminPage title="Ajustes" subtitle="Habitaciones, pagos y avisos">
      {state && <Form state={state} />}
    </AdminPage>
  );
}

function Form({ state }: { state: AppState }) {
  const [settings, setSettings] = useState(state.settings);
  const [allyName, setAllyName] = useState(EXAMPLE_ALLY.name);
  const [allyPhone, setAllyPhone] = useState(EXAMPLE_ALLY.phone);
  const [message, setMessage] = useState<{ tone: "green" | "danger"; text: string } | null>(null);
  const count = (floor: 1 | 2) => state.rooms.filter((r) => r.floor === floor && r.status === "activa").length;

  const edit = (value: Partial<Settings>) => {
    setSettings({ ...settings, ...value });
    setMessage(null);
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      saveSettings(settings);
      setMessage({ tone: "green", text: "Cambios guardados." });
    } catch (err) {
      setMessage({ tone: "danger", text: (err as Error).message });
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Link href="/admin/habitaciones" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
        <BedDouble aria-hidden />
        <span className="flex-1">
          <span className="block font-bold">Habitaciones</span>
          <span className="text-xs text-muted">{count(1)} activas en el primer piso, {count(2)} en el segundo</span>
        </span>
        <ChevronRight aria-hidden />
      </Link>

      <Card className="space-y-3">
        <h2 className="font-bold">Reservas y pagos</h2>
        <Field label="Anticipo (%)">
          {(p) => <input {...p} type="number" min="0" max="100" className={inputClass} value={Number.isNaN(settings.depositPercent) ? "" : settings.depositPercent} onChange={(e) => edit({ depositPercent: e.target.valueAsNumber })} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hora de entrada">
            {(p) => <input {...p} className={inputClass} value={settings.checkInTime} onChange={(e) => edit({ checkInTime: e.target.value })} />}
          </Field>
          <Field label="Hora de salida">
            {(p) => <input {...p} className={inputClass} value={settings.checkOutTime} onChange={(e) => edit({ checkOutTime: e.target.value })} />}
          </Field>
        </div>
        <Row label="Cancelación gratis" value="Hasta 72 horas antes" />
        <Row label="Pasarela de pago" value="Simulada" />
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">Avisos automáticos (simulados)</h2>
        <Check checked={settings.notices.confirmation} onChange={(v) => edit({ notices: { ...settings.notices, confirmation: v } })}>Confirmación por correo y WhatsApp</Check>
        <Check checked={settings.notices.reminder} onChange={(v) => edit({ notices: { ...settings.notices, reminder: v } })}>Recordatorio un día antes de llegar</Check>
        <Check checked={settings.notices.extension} onChange={(v) => edit({ notices: { ...settings.notices, extension: v } })}>Aviso a la lista de espera</Check>
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">Hospedajes aliados</h2>
        <p className="text-xs text-muted">Para recomendar cuando no hay cupo.</p>
        {settings.allies.map((a) => (
          <div key={a.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex-1">{a.name}</span>
            <span>{a.phone}</span>
            <button type="button" className="min-h-11 px-2 text-xs font-semibold text-danger underline" onClick={() => edit({ allies: settings.allies.filter((x) => x.id !== a.id) })}>Quitar</button>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nombre del aliado">
            {(p) => <input {...p} className={inputClass} value={allyName} onChange={(e) => setAllyName(e.target.value)} />}
          </Field>
          <Field label="Teléfono del aliado">
            {(p) => <input {...p} type="tel" className={inputClass} value={allyPhone} onChange={(e) => setAllyPhone(e.target.value)} />}
          </Field>
        </div>
        <button
          type="button"
          className={btn("outline", "w-full")}
          disabled={!allyName.trim() || !allyPhone.trim()}
          onClick={() => {
            edit({ allies: [...settings.allies, { id: `a-${Date.now()}`, name: allyName.trim(), phone: allyPhone.trim() }] });
            setAllyName("");
            setAllyPhone("");
          }}
        >
          + Agregar aliado
        </button>
      </Card>

      <Card>
        <h2 className="font-bold">Datos del negocio</h2>
        <Row label="WhatsApp" value={WHATSAPP} />
        <Row label="Teléfono" value={PHONE} />
        <Row label="Cédula jurídica" value="Por confirmar" />
      </Card>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <button type="submit" className={btn("primary", "w-full")}>Guardar cambios</button>
      <ClosureLink />
      <Link href="/demo" className={btn("outline", "w-full")}>Recorrido de la demo</Link>
      <button type="button" className={btn("outline", "w-full lg:!hidden")} onClick={logOut}>
        <LogOut className="size-4" aria-hidden /> Cerrar sesión
      </button>
    </form>
  );
}
