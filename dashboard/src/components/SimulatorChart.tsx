import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonth, formatMonthAxis, formatNumber } from "../lib/format";
import type { SimResult } from "../lib/types";
import { AXIS_STYLE, GRID_COLOR, TooltipCard } from "./ChartKit";

const FELT = "#f4a259";
const OFFICIAL = "#9d99b6";

/** Inflation ressentie (votre panier) contre inflation officielle du pays, mois par mois. */
export default function SimulatorChart({ result }: { result: SimResult }) {
  return (
    <figure className="mt-5">
      <div className="mb-1 flex flex-wrap gap-4 text-[12px] text-dim" aria-hidden>
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5" style={{ background: FELT }} />Votre inflation</span>
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 border-t-2 border-dashed" style={{ borderColor: OFFICIAL }} />Inflation officielle</span>
      </div>
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={result.serie} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="periode" tickFormatter={formatMonthAxis} tick={AXIS_STYLE} minTickGap={26} stroke={GRID_COLOR} />
            <YAxis tick={AXIS_STYLE} stroke={GRID_COLOR} unit=" %" width={50} />
            <ReferenceLine y={0} stroke="#3a3d5c" />
            <Tooltip content={({ active, payload, label }) => {
              const row = payload?.[0]?.payload as SimResult["serie"][number] | undefined;
              if (!active || !row) return null;
              return (
                <TooltipCard title={formatMonth(String(label))}>
                  <p className="text-soft">Votre inflation : {formatNumber(row.inflation_ressentie_pct, 1)} %</p>
                  <p className="text-soft">Officielle : {formatNumber(row.inflation_officielle_pct, 1)} %</p>
                </TooltipCard>
              );
            }} />
            <Line dataKey="inflation_officielle_pct" stroke={OFFICIAL} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            <Line dataKey="inflation_ressentie_pct" stroke={FELT} strokeWidth={2.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-1 text-[11px] text-muted">
        Glissement annuel d'un panier fixe (pondérations de votre budget, base décembre 2020) à partir des indices HICP du pays.
      </figcaption>
    </figure>
  );
}
