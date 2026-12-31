"use client";

import { Menu, X } from "lucide-react";
import { useId, useRef, useState } from "react";

/** Botón hamburguesa y su panel, solo en celular. El encabezado que lo contiene debe tener `relative` o `absolute`. */
export function MobileMenu({ label = "Menú", children }: { label?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div
      className="shrink-0 lg:hidden"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        className="grid size-12 place-items-center rounded-xl border border-white/40 bg-forest/40 text-white"
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      {open && (
        <nav
          id={id}
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 border-t border-white/10 bg-forest px-4 pb-4 text-left text-white shadow-xl"
          onClick={(e) => {
            if ((e.target as Element).closest("a, button")) setOpen(false);
          }}
        >
          {children}
        </nav>
      )}
    </div>
  );
}
