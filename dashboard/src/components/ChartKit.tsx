import { type ReactNode, Suspense } from "react";

export const AXIS_STYLE = { fill: "#8583a3", fontSize: 11, fontFamily: "JetBrains Mono, monospace" };
export const GRID_COLOR = "#1f2240";
export const SURFACE = "#0f0f22";

export function TooltipCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1 font-medium text-ink">{title}</p>
      {children}
    </div>
  );
}

/** Emplacement de graphique chargé à la demande (Recharts, Three.js), sans saut de mise en page. */
export function ChartSlot({ height, children }: { height: number; children: ReactNode }) {
  return (
    <Suspense fallback={<div className="animate-pulse rounded-2xl bg-surface/60" style={{ height }} aria-hidden />}>
      {children}
    </Suspense>
  );
}

/** Groupe de boutons-onglets accessible (radiogroup), pour les sélecteurs de pays ou de variable. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-3 py-1 text-[12px] transition-colors duration-200 ${
              active ? "border-ember/70 bg-ember/15 text-ember-pale" : "border-line text-dim hover:border-dim/60 hover:text-soft"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
