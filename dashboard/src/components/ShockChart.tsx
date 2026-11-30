import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonth, formatMonthAxis, formatNumber } from "../lib/format";
import type { Evenement, MarchePoint } from "../lib/types";
import { AXIS_STYLE, GRID_COLOR, TooltipCard } from "./ChartKit";

const TTF = "#f4a259";
const BRENT = "#9d99b6";
const TICKS = [50, 100, 200, 500, 1000, 2000];

interface Props {
  market: MarchePoint[];
  events: Evenement[];
}

/** TTF et Brent rebasés (2019-2020 = 100) sur UNE échelle logarithmique, annotés des événements du conflit. */
export default function ShockChart({ market, events }: Props) {
  const periods = new Set(market.map((m) => m.periode));
  const marks = events
    .map((e, i) => ({ ...e, n: i + 1, periode: e.date.slice(0, 7) }))
    .filter((e) => periods.has(e.periode));
  return (
    <figure>
      <div className="mb-2 flex flex-wrap gap-4 text-[12px] text-dim" aria-hidden>
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 rounded" style={{ background: TTF }} />Gaz européen (TTF)</span>
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 rounded border-t-2 border-dashed" style={{ borderColor: BRENT }} />Pétrole (Brent)</span>
      </div>
      <div className="h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={market} margin={{ top: 18, right: 12, bottom: 0, left: -6 }}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="periode" tickFormatter={formatMonthAxis} tick={AXIS_STYLE} minTickGap={28} stroke={GRID_COLOR} />
            <YAxis scale="log" domain={[40, 2200]} ticks={TICKS} allowDataOverflow tick={AXIS_STYLE} stroke={GRID_COLOR} width={44} />
            <ReferenceLine y={100} stroke="#3a3d5c" strokeDasharray="3 3" />
            {marks.map((e) => (
              <ReferenceLine key={e.code_evenement} x={e.periode} stroke="#3a3d5c"
                label={{ value: String(e.n), position: "top", fill: "#c9c5d8", fontSize: 10, fontFamily: "JetBrains Mono" }} />
            ))}
            <Tooltip
              cursor={{ stroke: "#c9c5d8", strokeOpacity: 0.3 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]?.payload as MarchePoint;
                return (
                  <TooltipCard title={formatMonth(String(label))}>
                    <p className="text-soft">TTF : {formatNumber(p.prix_ttf_eur_mwh, 1)} €/MWh (indice {formatNumber(p.ttf_base_ref, 0)})</p>
                    <p className="text-soft">Brent : {formatNumber(p.prix_brent_eur_bbl, 1)} €/baril (indice {formatNumber(p.brent_base_ref, 0)})</p>
                    {p.evenements && <p className="mt-1 max-w-56 text-dim">{p.evenements}</p>}
                  </TooltipCard>
                );
              }}
            />
            <Line type="monotone" dataKey="brent_base_ref" stroke={BRENT} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="ttf_base_ref" stroke={TTF} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#0f0f22", strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-[12px] text-muted">
        Indice 100 = moyenne 2019-2020, échelle logarithmique (un même écart vertical = une même multiplication). Prix en euros,
        convertis du dollar au change BCE du mois. Source : Banque mondiale (Pink Sheet), BCE.
      </figcaption>
      <ol className="mt-4 grid gap-1.5 text-[12px] text-dim sm:grid-cols-2">
        {marks.map((e) => (
          <li key={e.code_evenement} className="flex gap-2">
            <span className="font-mono text-ember">{e.n}</span>
            <span><span className="text-soft">{e.date.split("-").reverse().join("/")}</span> · {e.libelle}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
