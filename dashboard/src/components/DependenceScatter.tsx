import { useState } from "react";
import { CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { formatNumber } from "../lib/format";
import type { Association, Dependance, DependancePoint } from "../lib/types";
import { AXIS_STYLE, GRID_COLOR, Segmented, TooltipCard } from "./ChartKit";
import { StatusBadge } from "./Takeaway";

type ViewKey = "h1" | "h1_duree" | "h1_total" | "h2" | "h2_energie";
type NumericKey = {
  [K in keyof DependancePoint]: DependancePoint[K] extends number | null ? K : never;
}[keyof DependancePoint];

interface View {
  label: string;
  x: NumericKey;
  y: NumericKey;
  xLabel: string;
  yLabel: string;
  assoc: Association;
  status: string | null;
  excludeMasked: boolean;
}

const FOCUS = "#f4a259";
const OTHER = "#8583a3";

function views(dep: Dependance): Record<ViewKey, View> {
  const gas = { x: "part_gaz_russe_2021_pct" as const, xLabel: "Gaz importé de Russie en 2021 (%)", excludeMasked: true };
  const fossil = { x: "part_fossile_2021_pct" as const, xLabel: "Électricité d'origine fossile en 2021 (%)", excludeMasked: false };
  const sec = dep.h1.issues_secondaires;
  return {
    h1: { ...gas, label: "H1 · pic énergie", y: "pic_inflation_energie_pct", yLabel: "Pic d'inflation de l'énergie (%)", assoc: dep.h1.principal, status: dep.h1.statut },
    h1_total: { ...gas, label: "Gaz russe · pic total", y: "pic_inflation_totale_pct", yLabel: "Pic d'inflation totale (%)", assoc: sec.pic_inflation_totale_pct as Association, status: null },
    h1_duree: { ...gas, label: "Gaz russe · durée > 5 %", y: "duree_au_dessus_5pct_mois", yLabel: "Plus long épisode au-dessus de 5 % (mois)", assoc: sec.duree_au_dessus_5pct_mois as Association, status: null },
    h2: { ...fossil, label: "H2 · prix de l'électricité", y: "pic_inflation_electricite_pct", yLabel: "Pic d'inflation de l'électricité (%)", assoc: dep.h2.principal, status: dep.h2.statut },
    h2_energie: { ...fossil, label: "Fossile · pic énergie", y: "pic_inflation_energie_pct", yLabel: "Pic d'inflation de l'énergie (%)", assoc: dep.h2.fossile_vs_pic_energie, status: null },
  };
}

/** Nuage UE-27 : dépendance de 2021 contre ampleur ou durée du choc, avec ρ de Spearman et droite OLS. */
export default function DependenceScatter({ dependance }: { dependance: Dependance }) {
  const all = views(dependance);
  const [key, setKey] = useState<ViewKey>("h1");
  const v = all[key];
  const pts = dependance.points
    .filter((p) => p[v.x] !== null && !(v.excludeMasked && (p.origine_gaz_masquee || p.code_pays === "CY")))
    .map((p) => ({ ...p, x: p[v.x] as number, y: p[v.y] as number }));
  const xs = pts.map((p) => p.x);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const significant = v.assoc.spearman_p < 0.05;

  return (
    <figure>
      <Segmented label="Relation affichée" value={key} onChange={setKey}
        options={(Object.keys(all) as ViewKey[]).map((k) => ({ value: k, label: all[k].label }))} />
      <div className="mt-4 flex flex-wrap items-center gap-3 text-[13px]">
        {v.status && <StatusBadge hypothesis={key.startsWith("h1") ? "H1" : "H2"} status={v.status} />}
        <span className="font-mono text-soft tabular">
          ρ = {formatNumber(v.assoc.spearman_rho, 2)} · p = {formatNumber(v.assoc.spearman_p, 3)} · n = {v.assoc.n}
        </span>
        <span className="text-dim">{significant ? "lien significatif au seuil de 5 %" : "pas de lien net"}</span>
      </div>
      <div className="mt-3 h-[380px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 12, right: 16, bottom: 18, left: -4 }}>
            <CartesianGrid stroke={GRID_COLOR} />
            <XAxis type="number" dataKey="x" name={v.xLabel} tick={AXIS_STYLE} stroke={GRID_COLOR}
              label={{ value: v.xLabel, position: "insideBottom", offset: -12, fill: "#9d99b6", fontSize: 11 }} />
            <YAxis type="number" dataKey="y" name={v.yLabel} tick={AXIS_STYLE} stroke={GRID_COLOR} width={44}
              label={{ value: v.yLabel, angle: -90, position: "insideLeft", offset: 14, fill: "#9d99b6", fontSize: 11, style: { textAnchor: "middle" } }} />
            <ZAxis range={[70, 70]} />
            <ReferenceLine segment={[{ x: x0, y: v.assoc.intercept + v.assoc.slope * x0 }, { x: x1, y: v.assoc.intercept + v.assoc.slope * x1 }]}
              stroke={significant ? "#f4a259" : "#6f717d"} strokeDasharray="5 4" ifOverflow="extendDomain" />
            <Tooltip
              cursor={false}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (DependancePoint & { x: number; y: number }) | undefined;
                if (!active || !p) return null;
                return (
                  <TooltipCard title={p.nom}>
                    <p className="text-soft">{v.xLabel} : {formatNumber(p.x, 1)}</p>
                    <p className="text-soft">{v.yLabel} : {formatNumber(p.y, 1)}</p>
                  </TooltipCard>
                );
              }}
            />
            <Scatter data={pts.filter((p) => !p.pays_focus)} fill={OTHER} stroke="#0f0f22" strokeWidth={2}>
              <LabelList dataKey="code_pays" position="right" fill="#8583a3" fontSize={9} fontFamily="JetBrains Mono" />
            </Scatter>
            <Scatter data={pts.filter((p) => p.pays_focus)} fill={FOCUS} stroke="#0f0f22" strokeWidth={2}>
              <LabelList dataKey="nom" position="top" fill="#ffbf80" fontSize={11} />
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-[12px] leading-relaxed text-muted">
        Un point par pays (en braise : les 5 pays du récit). ρ de Spearman (rangs, robuste aux valeurs extrêmes) et droite des
        moindres carrés en pointillés.
        {v.excludeMasked && " Exclus : Autriche, Danemark, Croatie, Slovénie (origine du gaz non déclarée) et Chypre (aucun gaz importé)."}
        {" "}Corrélation ne veut pas dire causalité.
      </figcaption>
    </figure>
  );
}
