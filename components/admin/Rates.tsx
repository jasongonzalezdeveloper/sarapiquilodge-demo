"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { EXAMPLE_OFFER } from "@/lib/data/examples";
import { saveOffers, saveRates } from "@/lib/data/settings";
import { colones, MEAL_LABELS, peopleLabel } from "@/lib/domain/format";
import { MEAL_KEYS } from "@/lib/domain/pricing";
import type { AppState, Offer, Rates as RatesType } from "@/lib/domain/types";
import { useStore } from "../hooks";
import { Alert, btn, Card, Check, Field, inputClass, Pill } from "../ui";
import { AdminPage } from "./shell";

export function Rates() {
  const state = useStore();
  return (
    <AdminPage title="Tarifas" subtitle="Precios con IVA incluido">
      {state && <Form state={state} />}
    </AdminPage>
  );
}

type PriceList = RatesType["perNight"];

const offerText = (o: Offer) =>
  o.condition === "noches" ? `${o.percent} % desde ${o.min} noches` : `${o.percent} % desde ${o.min} habitaciones`;

function Price({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        ₡
        <input type="number" inputMode="numeric" min="0" step="500" className={`${inputClass} !w-32 text-right font-bold`} value={Number.isNaN(value) ? "" : value} onChange={(e) => onChange(e.target.valueAsNumber)} />
      </span>
    </label>
  );
}

function Form({ state }: { state: AppState }) {
  const [rates, setRates] = useState(state.rates);
  const [offers, setOffers] = useState(state.offers);
  const [message, setMessage] = useState<{ tone: "green" | "danger"; text: string } | null>(null);
  const [adding, setAdding] = useState(false);

  const edit = (next: RatesType) => {
    setRates(next);
    setMessage(null);
  };
  const editOffers = (next: Offer[]) => {
    setOffers(next);
    setMessage(null);
  };
  const setAt = (list: PriceList, index: number, value: number) => list.map((n, i) => (i === index ? value : n)) as PriceList;

  function save() {
    try {
      saveRates(rates);
      saveOffers(offers);
      setMessage({ tone: "green", text: "Tarifas guardadas. Se aplican a las reservas nuevas." });
    } catch (e) {
      setMessage({ tone: "danger", text: (e as Error).message });
    }
  }

  return (
    <>
      <Card className="space-y-2">
        <h2 className="font-bold">Por noche, según las personas en la habitación</h2>
        {rates.perNight.map((price, i) => (
          <Price key={i} label={peopleLabel(i + 1)} value={price} onChange={(v) => edit({ ...rates, perNight: setAt(rates.perNight, i, v) })} />
        ))}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">Agentes del gobierno</h2>
        <Check checked={rates.agent.enabled} onChange={(enabled) => edit({ ...rates, agent: { ...rates.agent, enabled } })}>
          Ofrecer tarifa con descuento (el carnet se verifica al llegar)
        </Check>
        {rates.agent.enabled &&
          rates.agent.perNight.map((price, i) => (
            <Price key={i} label={`${peopleLabel(i + 1)} (agente)`} value={price} onChange={(v) => edit({ ...rates, agent: { ...rates.agent, perNight: setAt(rates.agent.perNight, i, v) } })} />
          ))}
        <p className="text-xs text-muted">No se suma con las ofertas.</p>
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">Comidas, por persona</h2>
        {MEAL_KEYS.map((k) => (
          <Price key={k} label={MEAL_LABELS[k]} value={rates.meals[k]} onChange={(v) => edit({ ...rates, meals: { ...rates.meals, [k]: v } })} />
        ))}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-bold">Ofertas</h2>
        {offers.map((o) => (
          <div key={o.id} className="rounded-xl border border-line p-3" data-testid="oferta">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold">{o.name}</p>
                <p className="text-xs text-muted">{offerText(o)}</p>
              </div>
              <Pill tone={o.active ? "green" : "neutral"}>{o.active ? "Activa" : "Pausada"}</Pill>
            </div>
            <div className="mt-2 flex gap-2">
              <button type="button" className={btn("outline", "flex-1")} onClick={() => editOffers(offers.map((x) => (x.id === o.id ? { ...x, active: !x.active } : x)))}>
                {o.active ? "Pausar" : "Activar"}
              </button>
              <button type="button" className={btn("dangerOutline", "flex-1")} onClick={() => editOffers(offers.filter((x) => x.id !== o.id))}>Quitar</button>
            </div>
          </div>
        ))}
        {adding ? (
          <NewOffer
            onCancel={() => setAdding(false)}
            onAdd={(o) => {
              editOffers([...offers, o]);
              setAdding(false);
            }}
          />
        ) : (
          <button type="button" className={btn("outline", "w-full")} onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden /> Crear oferta
          </button>
        )}
        <p className="text-xs text-muted">No se suman entre sí: se aplica la que más le convenga a la persona. Solo descuentan el hospedaje.</p>
      </Card>

      <Alert tone="info">Los cambios aplican solo a reservas nuevas. Las que ya existen conservan su precio.</Alert>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <button type="button" className={btn("primary", "w-full")} onClick={save}>Guardar tarifas</button>
      <p className="text-center text-xs text-muted">Hoy una persona paga {colones(state.rates.perNight[0])} por noche.</p>
    </>
  );
}

function NewOffer({ onAdd, onCancel }: { onAdd: (o: Offer) => void; onCancel: () => void }) {
  const [name, setName] = useState(EXAMPLE_OFFER);
  const [condition, setCondition] = useState<Offer["condition"]>("noches");
  const [min, setMin] = useState("3");
  const [percent, setPercent] = useState("5");
  const valid = name.trim() && Number(min) >= 1 && Number(percent) > 0 && Number(percent) <= 100;

  return (
    <div className="space-y-3 rounded-xl bg-canvas p-3">
      <Field label="Nombre de la oferta">
        {(p) => <input {...p} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <Field label="Se aplica por cantidad de">
        {(p) => (
          <select {...p} className={inputClass} value={condition} onChange={(e) => setCondition(e.target.value as Offer["condition"])}>
            <option value="noches">Noches</option>
            <option value="habitaciones">Habitaciones</option>
          </select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde">
          {(p) => <input {...p} type="number" min="1" className={inputClass} value={min} onChange={(e) => setMin(e.target.value)} />}
        </Field>
        <Field label="Descuento (%)">
          {(p) => <input {...p} type="number" min="1" max="100" className={inputClass} value={percent} onChange={(e) => setPercent(e.target.value)} />}
        </Field>
      </div>
      <button type="button" className={btn("dark", "w-full")} disabled={!valid} onClick={() => onAdd({ id: `oferta-${Date.now()}`, name: name.trim(), active: true, condition, min: Number(min), percent: Number(percent) })}>
        Agregar oferta
      </button>
      <button type="button" className={btn("outline", "w-full")} onClick={onCancel}>Cancelar</button>
    </div>
  );
}
