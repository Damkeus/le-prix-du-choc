import { HandCoins } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "../lib/format";
import { Gap } from "../lib/series";
import type { Aides } from "../lib/types";
import { AXIS_STYLE, GRID_COLOR, Segmented, TooltipCard } from "./ChartKit";
import { StatusBadge } from "./Takeaway";

const FOCUS = ["FR", "DE", "IT", "ES", "PL"];

/** Aides aux ménages en % du PIB (barres classées) puis salaire réel trimestriel d'un pays mis en avant. */
export default function AidsPanel({ aides }: { aides: Aides }) {
  const [country, setCountry] = useState("FR");
  const ranked = aides.pays.filter((p) => p.aides_menages_pct_pib !== null).sort((a, b) => (b.aides_menages_pct_pib ?? 0) - (a.aides_menages_pct_pib ?? 0));
  const max = Math.max(...ranked.map((p) => p.aides_menages_pct_pib ?? 0));
  const byCountry = new Map<string, { periode: string; [k: string]: number | string }>();
  for (const r of aides.salaire_reel_trimestriel_focus) {
    const row = byCountry.get(r.periode) ?? { periode: r.trimestre };
    row[r.code_pays] = r.indice_salaire_reel_2021;
    byCountry.set(r.periode, row);
  }
  const wages = [...byCountry.values()];
  const name = (c: string) => aides.pays.find((p) => p.code_pays === c)?.nom ?? c;
  const selected = aides.pays.find((p) => p.code_pays === country);

  return (
    <div className="grid gap-8">
      <figure className="card p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-[13px]">
          <StatusBadge hypothesis="H4" status={aides.statut} />
          <span className="font-mono text-soft tabular">
            aides ↔ pic énergie : ρ = {formatNumber(aides.aides_vs_pic_energie.spearman_rho, 2)} · p = {formatNumber(aides.aides_vs_pic_energie.spearman_p, 2)}
          </span>
        </div>
        <p className="mb-3 inline-flex items-center gap-1.5 text-[12px] text-dim">
          <HandCoins size={14} className="text-ember" aria-hidden />Aides budgétaires aux ménages contre la crise énergétique, % du PIB 2022
        </p>
        <ol className="grid gap-[3px] text-[12px]">
          {ranked.map((p) => (
            <li key={p.code_pays} className={`grid grid-cols-[6.5rem_1fr_3rem] items-center gap-2 ${p.pays_focus ? "text-ink" : "text-dim"}`}>
              <span className="truncate">{p.nom}</span>
              <span className="h-2 rounded-r-full" style={{ width: `${((p.aides_menages_pct_pib ?? 0) / max) * 100}%`, background: p.pays_focus ? "#f4a259" : "#3a3d5c" }} />
              <span className="text-right tabular">{formatNumber(p.aides_menages_pct_pib ?? 0, 1)} %</span>
            </li>
          ))}
        </ol>
        <figcaption className="mt-3 text-[12px] text-muted">{aides.avertissement} Source : Bruegel, Eurostat.</figcaption>
      </figure>

      <figure>
        <Segmented label="Pays mis en avant" value={country} onChange={setCountry} options={FOCUS.map((c) => ({ value: c, label: name(c) }))} />
        {selected && selected.creux_salaire_reel_pct !== null && (
          <p className="mt-3 text-[13px] text-soft" aria-live="polite">
            {selected.nom} : pire écart du salaire réel <Gap value={selected.creux_salaire_reel_pct} unit="%" /> ({selected.trimestre_creux}),
            fin 2024 <Gap value={selected.salaire_reel_fin_2024_pct ?? 0} unit="%" />.
          </p>
        )}
        <div className="mt-3 h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wages} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="periode" tick={AXIS_STYLE} stroke={GRID_COLOR} minTickGap={18} />
              <YAxis domain={["auto", "auto"]} tick={AXIS_STYLE} stroke={GRID_COLOR} width={44} />
              <ReferenceLine y={100} stroke="#6f717d" strokeDasharray="3 3" label={{ value: "même trimestre de 2021", position: "insideTopLeft", fill: "#8583a3", fontSize: 10 }} />
              <Tooltip content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <TooltipCard title={String(label)}>
                    {payload.map((s) => <p key={String(s.dataKey)} className="text-soft">{name(String(s.dataKey))} : {formatNumber(Number(s.value), 1)}</p>)}
                  </TooltipCard>
                );
              }} />
              {FOCUS.filter((c) => c !== country).map((c) => (
                <Line key={c} dataKey={c} stroke="#3a3d5c" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              ))}
              <Line dataKey={country} stroke="#f4a259" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <figcaption className="mt-2 text-[12px] text-muted">
          Salaire réel : indice des salaires (Eurostat, non désaisonnalisé) déflaté par le HICP, chaque trimestre comparé au même
          trimestre de 2021 (= 100). Les autres pays du récit en gris. Salaire réel sous son niveau de 2021 dans{" "}
          {aides.pays_avec_baisse_salaire_reel} pays sur {aides.pays_couverts_salaire}.
        </figcaption>
      </figure>
    </div>
  );
}
