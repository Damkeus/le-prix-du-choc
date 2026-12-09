import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { buildPoints, type Group, SERIES, seriesByGroup, WAR_START, type ScenarioSeries } from "../data/scenarios";
import { formatMonth, formatMonthAxis, formatNumber } from "../lib/format";
import { AXIS_STYLE, GRID_COLOR, Segmented, TooltipCard } from "./ChartKit";
import { ColabCorner } from "./ColabBubble";

/** Palette de séries validée sur fond sombre (une couleur par série sélectionnée). */
const COLORS = ["#f4a259", "#26a443", "#1976c5", "#ce7396", "#05a5ae", "#8645b6", "#e2c044"];
const DEFAULT: Record<Group, string[]> = { food: ["fao_global"], energy: ["ttf"] };

type Row = { periode: string } & Record<string, number | string | [number, number]>;

const byId = (id: string): ScenarioSeries => SERIES.find((s) => s.id === id) as ScenarioSeries;

/** Un seul graphique pour toutes les séries : multi-sélection, valeurs natives (1 série) ou indice base 100 (plusieurs). */
export default function ScenarioChart() {
  const [group, setGroup] = useState<Group>("food");
  const [picked, setPicked] = useState<Record<Group, string[]>>(DEFAULT);
  const [showPlateau, setShowPlateau] = useState(true);
  const [showTrend, setShowTrend] = useState(true);

  const options = seriesByGroup(group);
  const selected = picked[group].map(byId);
  const single = selected.length === 1;

  const toggle = (id: string) =>
    setPicked((p) => {
      const cur = p[group];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return { ...p, [group]: next.length === 0 ? cur : next };
    });

  const rows = useMemo<Row[]>(() => {
    const built = selected.map((s) => ({ s, pts: buildPoints(s) }));
    const first = built[0];
    if (!first) return [];
    return first.pts.map((_, i) => {
      const row: Row = { periode: (first.pts[i] as { periode: string }).periode };
      for (const { s, pts } of built) {
        const p = pts[i] as { reel: number; plateau: number; tendance: number };
        const k = single ? 1 : 100 / (pts[0] as { reel: number }).reel;
        row[`${s.id}_reel`] = p.reel * k;
        row[`${s.id}_plateau`] = p.plateau * k;
        row[`${s.id}_tendance`] = p.tendance * k;
        if (single) row[`${s.id}_band`] = [Math.min(p.plateau, p.tendance), Math.max(p.plateau, p.tendance)];
      }
      return row;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, group]);

  const learnEnd = selected[0]?.learnEnd ?? "2021-12";
  const startPeriod = (rows[0]?.periode as string | undefined) ?? "2020-01";
  const unit = single ? (selected[0] as ScenarioSeries).unit : "indice, début de période = 100";

  return (
    <figure>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Group> label="Famille de prix" value={group} onChange={setGroup}
          options={[{ value: "food", label: "Alimentation (7 séries)" }, { value: "energy", label: "Énergie (3 séries)" }]} />

      </div>

      <fieldset className="mt-4">
        <legend className="mb-2 text-[12px] text-muted">Cochez les séries à comparer (plusieurs possibles)</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((s) => {
            const idx = picked[group].indexOf(s.id);
            const on = idx >= 0;
            const color = COLORS[idx % COLORS.length] as string;
            return (
              <label key={s.id}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ember ${
                  on ? "border-ember/60 bg-ember/10 text-ink" : "border-line text-dim hover:border-dim/60"}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(s.id)} />
                <span className="size-2.5 rounded-full" style={{ background: on ? color : "transparent", boxShadow: `inset 0 0 0 1.5px ${on ? color : "#8583a3"}` }} aria-hidden />
                {s.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-dim">
        <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" checked={showPlateau} onChange={(e) => setShowPlateau(e.target.checked)} />
          <span className="h-0 w-5 border-t-2 border-dashed border-soft" aria-hidden />Sans guerre : plateau</label>
        <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" checked={showTrend} onChange={(e) => setShowTrend(e.target.checked)} />
          <span className="h-0 w-5 border-t-2 border-dotted border-soft" aria-hidden />Sans guerre : tendance</label>
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 rounded bg-soft" aria-hidden />Réel (avec guerre)</span>
      </div>

      <ColabCorner figure={group === "food" ? "alimentation" : "energie"}
          title={group === "food" ? "Prix alimentaires : réel contre scénarios sans guerre" : "Énergie : réel contre scénarios sans guerre"}
          image={group === "food" ? "/colab/alimentation-scenarios.webp" : "/colab/energie-scenarios.webp"}
          alt={group === "food" ? "Capture Colab : sept graphiques, un par indice alimentaire" : "Capture Colab : trois graphiques, gaz TTF, Brent et Henry Hub"}>
      <div className="mt-3 h-[380px]" role="img"
        aria-label={`Courbes de ${selected.map((s) => s.label).join(", ")} : réel et scénarios sans guerre, ${unit}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 14, right: 12, bottom: 0, left: -4 }}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="periode" tickFormatter={formatMonthAxis} tick={AXIS_STYLE} minTickGap={32} stroke={GRID_COLOR} />
            <YAxis scale={single ? "auto" : "log"} domain={single ? ["auto", "auto"] : [40, "auto"]} allowDataOverflow={false}
              tick={AXIS_STYLE} stroke={GRID_COLOR} width={52}
              tickFormatter={(v: number) => formatNumber(v, v < 10 && single ? 1 : 0)} />
            <ReferenceArea x1={startPeriod} x2={learnEnd} fill="#ffffff" fillOpacity={0.05}
              label={{ value: "Apprentissage", position: "insideTopLeft", fill: "#8583a3", fontSize: 10 }} />
            <ReferenceLine x={WAR_START} stroke="#ef5f5f" strokeDasharray="3 3"
              label={{ value: "Invasion", position: "top", fill: "#ef5f5f", fontSize: 10 }} />
            <Tooltip cursor={{ stroke: "#c9c5d8", strokeOpacity: 0.3 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as Row;
                return (
                  <TooltipCard title={formatMonth(String(label))}>
                    {selected.map((s, i) => (
                      <div key={s.id} className="mb-1 last:mb-0">
                        <p style={{ color: COLORS[i % COLORS.length] }}>{s.label}</p>
                        <p className="text-soft">Réel : {formatNumber(row[`${s.id}_reel`] as number, 1)}{single ? ` ${s.unit}` : ""}</p>
                        {showPlateau && <p className="text-dim">Plateau : {formatNumber(row[`${s.id}_plateau`] as number, 1)}</p>}
                        {showTrend && <p className="text-dim">Tendance : {formatNumber(row[`${s.id}_tendance`] as number, 1)}</p>}
                      </div>
                    ))}
                  </TooltipCard>
                );
              }} />
            {single && <Area dataKey={`${(selected[0] as ScenarioSeries).id}_band`} stroke="none" fill={COLORS[0]} fillOpacity={0.1} isAnimationActive={false} />}
            {selected.flatMap((s, i) => {
              const c = COLORS[i % COLORS.length] as string;
              return [
                showPlateau && <Line key={`${s.id}p`} dataKey={`${s.id}_plateau`} stroke={c} strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="6 4" dot={false} isAnimationActive={false} />,
                showTrend && <Line key={`${s.id}t`} dataKey={`${s.id}_tendance`} stroke={c} strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="1.5 4" strokeLinecap="round" dot={false} isAnimationActive={false} />,
                <Line key={`${s.id}r`} dataKey={`${s.id}_reel`} stroke={c} strokeWidth={2.4} dot={false} activeDot={{ r: 5, stroke: "#0f0f22", strokeWidth: 2 }} />,
              ];
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      </ColabCorner>
      <figcaption className="mt-2 text-[12px] leading-relaxed text-muted">
        {single ? `Unité : ${unit}. ` : "Plusieurs séries : chacune est ramenée à 100 au premier mois, échelle logarithmique. "}
        Les scénarios « sans guerre » incluent l'inflation théorique (réinflation) : ils décrivent ce qu'aurait fait le prix sans
        l'invasion, pas un prix figé. Zone grisée : période d'apprentissage des scénarios. Source : notebook Colab, séries FAO, Banque mondiale.
      </figcaption>
    </figure>
  );
}
