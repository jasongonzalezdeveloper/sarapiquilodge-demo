// Sin "use client": estas clases también las usan las páginas que se generan en el servidor.
const VARIANTS = {
  primary: "bg-brand text-forest hover:bg-brand-hover",
  dark: "bg-forest text-white hover:bg-forest-soft",
  outline: "border-2 border-forest text-forest bg-white hover:bg-brand-soft",
  light: "bg-white text-forest hover:bg-brand-soft",
  danger: "bg-danger text-white hover:opacity-90",
  dangerOutline: "border-2 border-danger text-danger bg-white hover:bg-danger-soft",
};

export type Variant = keyof typeof VARIANTS;

export function btn(variant: Variant = "primary", extra = ""): string {
  return `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-center text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${extra}`;
}

export const inputClass =
  "min-h-12 w-full rounded-xl border border-line bg-white px-4 text-base text-ink placeholder:text-muted/70";
