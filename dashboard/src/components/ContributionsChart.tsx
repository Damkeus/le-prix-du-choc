import { useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonth, formatMonthAxis, formatSigned } from "../lib/format";
import { COICOP_STYLE, CONTRIBUTION_ORDER, SeriesLabel } from "../lib/series";
import type { Contributions, Pays } from "../lib/types";
import { AXIS_STYLE, GRID_COLOR, SURFACE, TooltipCard } from "./ChartKit";

interface Props {
  contributions: Contributions;
  pays: Pays[];
}

const DEFAULT_ZONES = ["EA20", "FR", "DE", "IT", "ES", "PL"];

/** Contributions empilées des 4 grands postes à l'inflation, mois par mois, avec l'inflation publiée en ligne. */
export default function ContributionsChart({ contributions, pays }: Props) {
  const [zone, setZone] = useState("EA20");
  const zones = useMemo(
    () => [...DEFAULT_ZONES, ...Object.keys(contributions.series).filter((z) => !DEFAULT_ZONES.includes(z)).sort()],
    [contributions],
  );
  const name = (code: string) => pays.find((p) => p.code_pays === code)?.nom ?? code;
  const series = contributions.series[zone] ?? {};
  const rows = contributions.periodes.map((periode, i) => ({
    periode,
    publie: series.publie?.[i] ?? null,
    ...Object.fromEntries(CONTRIBUTION_ORDER.map((c) => [c, series[c]?.[i] ?? 0])),
  }));

  return (
    <figure>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="contrib-zone" className="text-[13px] text-dim">Pays</label>
        <select id="contrib-zone" value={zone} onChange={(e) => setZone(e.target.value)} className="px-3 py-1.5 text-[13px]">
          {zones.map((z) => <option key={z} value={z}>{name(z)}</option>)}
        </select>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-soft" aria-label="Légende">
        {CONTRIBUTION_ORDER.map((c) => <li key={c}><SeriesLabel code={c} /></li>)}
        <li className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 bg-ink" aria-hidden />Inflation publiée</li>
      </ul>
      <div className="mt-2 h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} stackOffset="sign" margin={{ top: 10, right: 8, bottom: 0, left: -18 }} barCategoryGap={1}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="periode" tickFormatter={formatMonthAxis} tick={AXIS_STYLE} minTickGap={24} stroke={GRID_COLOR} />
            <YAxis tick={AXIS_STYLE} stroke={GRID_COLOR} unit=" %" width={52} />
            <ReferenceLine y={0} stroke="#3a3d5c" />
            <Tooltip
              cursor={{ fill: "rgb(255 255 255 / 0.04)" }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as Record<string, number | null>;
                return (
                  <TooltipCard title={formatMonth(String(label))}>
                    {CONTRIBUTION_ORDER.map((c) => (
                      <p key={c} className="flex justify-between gap-4 text-soft">
                        <span>{COICOP_STYLE[c]?.label}</span><span className="tabular">{formatSigned(Number(row[c] ?? 0), 2, "pt")}</span>
                      </p>
                    ))}
                    <p className="mt-1 flex justify-between gap-4 border-t border-line pt-1 text-ink">
                      <span>Inflation publiée</span><span className="tabular">{formatSigned(Number(row.publie ?? 0), 1, "%")}</span>
                    </p>
                  </TooltipCard>
                );
              }}
            />
            {CONTRIBUTION_ORDER.map((c) => (
              <Bar key={c} dataKey={c} stackId="contrib" fill={COICOP_STYLE[c]?.color} stroke={SURFACE} strokeWidth={1} isAnimationActive={false} />
            ))}
            <Line type="monotone" dataKey="publie" stroke="#ece8f4" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-[12px] text-muted">
        Contributions en points de pourcentage au glissement annuel du HICP. Décomposition exacte de l'indice chaîné : la somme des
        quatre postes retombe sur l'inflation publiée, aux arrondis d'Eurostat près (testé dans dbt). Source : Eurostat.
      </figcaption>
    </figure>
  );
}
