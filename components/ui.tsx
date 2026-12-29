"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { btn, inputClass, type Variant } from "./styles";

export { btn, inputClass, type Variant };

export function Field({
  label, hint, error, children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => React.ReactNode;
}) {
  const id = useId();
  const describedBy = error || hint ? `${id}-help` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {describedBy && (
        <p id={describedBy} className={`mt-1 text-xs ${error ? "font-semibold text-danger" : "text-muted"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function Card({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-2xl border border-line bg-white p-4 shadow-card ${className}`} {...props} />;
}

const TONES = {
  green: "bg-brand-soft text-brand-ink",
  dark: "bg-forest text-white",
  warn: "bg-warn text-warn-ink",
  danger: "bg-danger-soft text-danger-ink",
  info: "bg-info-soft text-info-ink",
  neutral: "bg-canvas text-muted",
};

export function Pill({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Check({
  checked, onChange, children, className = "",
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`flex min-h-12 items-center gap-3 rounded-xl border bg-white px-4 py-2 text-sm ${checked ? "border-brand-ink bg-brand-soft" : "border-line"} ${className}`}
    >
      <input type="checkbox" className="size-5 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export function Stepper({
  label, value, min, max, onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const button =
    "grid size-11 place-items-center rounded-xl border border-line bg-white text-forest disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Quitar: ${label}`}>
        <Minus className="size-4" aria-hidden />
      </button>
      <span className="w-8 text-center text-lg font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`Agregar: ${label}`}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function Modal({
  title, open, onClose, children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-5 text-ink backdrop:bg-forest/60"
    >
      {open && (
        <>
          <h2 id={titleId} className="mb-3 text-lg font-bold">
            {title}
          </h2>
          {children}
        </>
      )}
    </dialog>
  );
}

export function Loading() {
  return (
    <div className="grid min-h-60 place-items-center p-8 text-sm text-muted" role="status">
      Cargando...
    </div>
  );
}

export function Alert({ tone = "warn", children }: { tone?: "warn" | "danger" | "green" | "info"; children: React.ReactNode }) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`rounded-xl p-4 text-sm ${TONES[tone]}`}>
      {children}
    </div>
  );
}

export function Row({ label, value, strong }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-1 ${strong ? "text-lg font-bold" : "text-sm"}`}>
      <span>{label}</span>
      {/* Un monto nunca se parte en dos líneas. */}
      <span className={`text-right tabular-nums ${typeof value === "string" && value.includes("₡") ? "whitespace-nowrap" : ""}`}>{value}</span>
    </div>
  );
}
