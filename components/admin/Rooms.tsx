"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { nextRoomNumber } from "@/lib/data/examples";
import { futureBookings, saveRoom, type RoomInput } from "@/lib/data/settings";
import { capacity } from "@/lib/domain/availability";
import { dateRange, floorLabel, peopleLabel, roomFeatures } from "@/lib/domain/format";
import type { AppState, Room, RoomStatus } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { Alert, btn, Card, Check, Field, inputClass, Modal, Pill } from "../ui";
import { AdminPage } from "./shell";

const STATUS: Record<RoomStatus, { label: string; tone: "green" | "warn" | "danger" }> = {
  activa: { label: "Activa", tone: "green" },
  mantenimiento: { label: "Mantenimiento", tone: "warn" },
  inactiva: { label: "Desactivada", tone: "danger" },
};

const NEW: RoomInput = { number: "", floor: 1, beds: 1, shower: true, ac: false, status: "activa" };

export function Rooms() {
  const state = useStore();
  const [editing, setEditing] = useState<Room | "nueva" | null>(null);
  return (
    <AdminPage title="Habitaciones" subtitle="Lo que cambie aquí se refleja en la búsqueda pública" back="/admin/ajustes" wide>
      {state && (
        <>
          <button type="button" className={btn("primary", "w-full lg:w-auto")} onClick={() => setEditing("nueva")}>
            <Plus className="size-4" aria-hidden /> Nueva habitación
          </button>
          {([1, 2] as const).map((floor) => (
            <section key={floor}>
              <h2 className="mb-2 text-lg font-bold">
                {floorLabel(floor)} ({state.rooms.filter((r) => r.floor === floor).length})
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {state.rooms.filter((r) => r.floor === floor).map((r) => (
                  <li key={r.id}>
                    <Card data-testid={`habitacion-${r.number}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-lg font-bold">Hab. {r.number}</p>
                        <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Pill>
                      </div>
                      <p className="text-sm">{roomFeatures(r).join(" · ")}</p>
                      <p className="text-xs text-muted">Hasta {peopleLabel(capacity(r))}</p>
                      <button type="button" className={btn("outline", "mt-3 w-full")} onClick={() => setEditing(r)}>Editar {r.number}</button>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <Modal title={editing === "nueva" ? "Nueva habitación" : `Editar ${editing?.number ?? ""}`} open={editing !== null} onClose={() => setEditing(null)}>
            {editing && <RoomForm state={state} room={editing === "nueva" ? null : editing} onClose={() => setEditing(null)} />}
          </Modal>
        </>
      )}
    </AdminPage>
  );
}

function RoomForm({ state, room, onClose }: { state: AppState; room: Room | null; onClose: () => void }) {
  const [form, setForm] = useState<RoomInput>(room ?? { ...NEW, number: nextRoomNumber(state.rooms, NEW.floor) });
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  // Reservas que quedarían mal si se guarda el cambio.
  const affected = room
    ? futureBookings(state, room.id).filter(
        (b) =>
          (room.status === "activa" && form.status !== "activa") ||
          b.stays.some((s) => s.roomId === room.id && s.people > capacity(form)),
      )
    : [];

  const change = (value: Partial<RoomInput>) => {
    setForm({ ...form, ...value });
    setConfirmed(false);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (affected.length > 0 && !confirmed) {
      setConfirmed(true);
      return;
    }
    try {
      const { number, floor, beds, shower, ac, status } = form;
      saveRoom({ number, floor, beds, shower, ac, status }, room?.id);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Número">
        {(p) => <input {...p} className={inputClass} inputMode="numeric" value={form.number} onChange={(e) => change({ number: e.target.value })} />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Piso">
          {(p) => (
            <select {...p} className={inputClass} value={form.floor} onChange={(e) => {
                const floor = Number(e.target.value) as 1 | 2;
                // Si el número sigue siendo el sugerido, se sugiere el del otro piso.
                const suggested = !room && form.number === nextRoomNumber(state.rooms, form.floor);
                change(suggested ? { floor, number: nextRoomNumber(state.rooms, floor) } : { floor });
              }}>
              <option value={1}>Primero</option>
              <option value={2}>Segundo</option>
            </select>
          )}
        </Field>
        <Field label="Camas">
          {(p) => (
            <select {...p} className={inputClass} value={form.beds} onChange={(e) => change({ beds: Number(e.target.value) as 1 | 2 })}>
              <option value={1}>1 cama</option>
              <option value={2}>2 camas</option>
            </select>
          )}
        </Field>
      </div>
      <Check checked={form.shower} onChange={(shower) => change({ shower })}>Tiene ducha</Check>
      <Check checked={form.ac} onChange={(ac) => change({ ac })}>Tiene aire acondicionado</Check>
      <Field label="Estado">
        {(p) => (
          <select {...p} className={inputClass} value={form.status} onChange={(e) => change({ status: e.target.value as RoomStatus })}>
            <option value="activa">Activa</option>
            <option value="mantenimiento">En mantenimiento</option>
            <option value="inactiva">Desactivada</option>
          </select>
        )}
      </Field>
      {affected.length > 0 && (
        <Alert tone="danger">
          <strong>Atención: hay reservas vigentes en esta habitación.</strong>
          <ul className="my-1 list-disc pl-4">
            {affected.map((b) => (
              <li key={b.id}>{b.guest.name}, {dateRange(b.checkIn, b.checkOut)}</li>
            ))}
          </ul>
          No se cancelan. Cámbielas de habitación desde cada reserva.
        </Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      <button type="submit" className={btn(confirmed ? "danger" : "primary", "w-full")}>
        {confirmed ? "Guardar de todas formas" : "Guardar"}
      </button>
      <button type="button" className={btn("outline", "w-full")} onClick={onClose}>Cerrar</button>
    </form>
  );
}
