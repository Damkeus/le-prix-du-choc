import { Flame, Pause, Play, Zap } from "lucide-react";
import { lazy, useEffect, useMemo, useState } from "react";
import { formatNumber, formatVolumeMm3 } from "../lib/format";
import { FRAME_ASPECT, RUSSIA, toPercent } from "../lib/geo";
import { prefersReducedMotion } from "../lib/gsap";
import type { DependancePoint, FluxGaz, Pays } from "../lib/types";
import { ChartSlot, Segmented } from "./ChartKit";
import type { MapValue } from "./EuropeMap";
import type { FlowNode } from "./GasFlow3D";

// Three.js (~130 kB gz) : chargé à la demande, jamais dans le JS initial
const GasFlow3D = lazy(() => import("./GasFlow3D").then((m) => ({ default: m.GasFlow3D })));
// Fond de carte (contours Natural Earth, ≈ 26 kB gz) : chargé à la demande, comme la 3D
const EuropeMap = lazy(() => import("./EuropeMap"));

const STEP_MS = 1700;

interface Props {
  flux: FluxGaz;
  pays: Pays[];
  points: DependancePoint[];
}

function FlowMap({ flux, pays }: Omit<Props, "points">) {
  const [yearIdx, setYearIdx] = useState(flux.annees.indexOf(2021));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return;
    const id = window.setInterval(() => setYearIdx((i) => (i + 1) % flux.annees.length), STEP_MS);
    return () => window.clearInterval(id);
  }, [playing, flux.annees.length]);

  const located = useMemo(() => pays.filter((p) => !p.est_agregat && p.lat !== null && p.lon !== null), [pays]);
  const nodes: FlowNode[] = useMemo(
    () =>
      located.map((p) => ({
        code: p.code_pays,
        lat: p.lat as number,
        lon: p.lon as number,
        russia: flux.pays[p.code_pays]?.russie_mm3[yearIdx] ?? 0,
        total: flux.pays[p.code_pays]?.total_mm3[yearIdx] ?? 0,
        masked: p.origine_gaz_masquee,
      })),
    [located, flux, yearIdx],
  );
  const maxRussia = useMemo(
    () => Math.max(...Object.values(flux.pays).flatMap((c) => c.russie_mm3)),
    [flux],
  );
  const year = flux.annees[yearIdx] as number;
  const mapValues = useMemo(() => {
    const out: Record<string, MapValue> = {};
    for (const p of located) {
      const c = flux.pays[p.code_pays];
      const total = c?.total_mm3[yearIdx] ?? 0;
      out[p.code_pays] = { share: total > 0 ? (100 * (c?.russie_mm3[yearIdx] ?? 0)) / total : null, masked: p.origine_gaz_masquee };
    }
    return out;
  }, [located, flux, yearIdx]);
  const share = flux.ue27.part_russie_pct[yearIdx];
  const russiaPos = toPercent(RUSSIA);

  return (
    <figure className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <Segmented
          label="Année affichée"
          value={String(year)}
          options={flux.annees.map((a) => ({ value: String(a), label: a }))}
          onChange={(v) => { setPlaying(false); setYearIdx(flux.annees.indexOf(Number(v))); }}
        />
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12px] text-soft hover:border-ember/60"
          aria-pressed={playing}
        >
          {playing ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
          {playing ? "Pause" : "Lecture 2019 → 2024"}
        </button>
      </div>
      <div className="relative w-full bg-night-deep/60" style={{ aspectRatio: FRAME_ASPECT }}>
        <ChartSlot height={0}>
          <EuropeMap values={mapValues} year={year} />
        </ChartSlot>
        <ChartSlot height={0}>
          <GasFlow3D nodes={nodes} maxRussia={maxRussia} />
        </ChartSlot>
        <span className="pointer-events-none absolute -translate-x-1/2 translate-y-3 font-mono text-[11px] text-s-energie"
          style={{ left: `${russiaPos.left}%`, top: `${russiaPos.top}%` }}>Russie</span>
        {located.filter((p) => p.pays_focus || p.origine_gaz_masquee).map((p) => {
          const pos = toPercent({ lat: p.lat as number, lon: p.lon as number });
          return (
            <span key={p.code_pays}
              className={`pointer-events-none absolute -translate-x-1/2 translate-y-2 font-mono text-[10px] ${p.origine_gaz_masquee ? "text-muted" : "text-soft"}`}
              style={{ left: `${pos.left}%`, top: `${pos.top}%` }}>
              {p.code_pays}{p.origine_gaz_masquee ? " ?" : ""}
            </span>
          );
        })}
        <div className="absolute bottom-3 left-4 hidden rounded-xl bg-night-deep/80 px-3 py-2 sm:block" aria-hidden>
          <p className="font-mono text-[11px] text-muted">{year} · part de la Russie dans les importations de l'UE</p>
          <p className="font-serif text-3xl text-ink tabular">{share === null || share === undefined ? "n.d." : `${formatNumber(share, 1)} %`}</p>
          <p className="text-[11px] text-dim">{formatVolumeMm3(flux.ue27.russie_mm3[yearIdx] ?? 0)} venus de Russie</p>
        </div>
      </div>
      {/* Encadré superposé à la carte sur grand écran, placé sous la carte sur mobile (lu par les lecteurs d'écran) */}
      <div className="border-t border-line px-4 py-3 sm:sr-only" aria-live="polite">
        <p className="font-mono text-[11px] text-muted">{year} · part de la Russie dans les importations de l'UE</p>
        <p className="font-serif text-3xl text-ink tabular">{share === null || share === undefined ? "n.d." : `${formatNumber(share, 1)} %`}</p>
        <p className="text-[11px] text-dim">{formatVolumeMm3(flux.ue27.russie_mm3[yearIdx] ?? 0)} venus de Russie</p>
      </div>
      <figcaption className="px-4 py-3 text-[12px] leading-relaxed text-muted">
        <Flame size={12} className="mr-1 inline text-s-gaz" aria-hidden />
        Chaque particule représente du gaz importé de Russie, par pays d'origine (Eurostat, annuel) ; la couleur d'un pays,
        sa part de gaz russe cette année-là (survolez un pays pour la valeur). Contours : Natural Earth. « ? » : origine non déclarée
        (Autriche, Danemark, Croatie, Slovénie), flux sous-estimé. Les totaux incluent les échanges entre pays de l'UE.
      </figcaption>
    </figure>
  );
}

/** Classement UE-27 : part du gaz russe 2021 et part fossile de l'électricité 2021 (deux barres, deux icônes). */
function DependenceRanking({ points }: { points: DependancePoint[] }) {
  const rows = [...points].sort((a, b) => (b.part_gaz_russe_2021_pct ?? -1) - (a.part_gaz_russe_2021_pct ?? -1));
  return (
    <figure className="card p-4">
      <div className="mb-3 flex flex-wrap gap-4 text-[12px] text-dim">
        <span className="inline-flex items-center gap-1.5"><Flame size={13} className="text-s-gaz" aria-hidden />Gaz importé de Russie, 2021</span>
        <span className="inline-flex items-center gap-1.5"><Zap size={13} className="text-s-electricite" aria-hidden />Électricité d'origine fossile, 2021</span>
      </div>
      <table className="w-full text-[12px]">
        <caption className="sr-only">Part du gaz russe dans les importations et part fossile du mix électrique, 2021, par pays</caption>
        <thead className="sr-only"><tr><th>Pays</th><th>Gaz russe (%)</th><th>Électricité fossile (%)</th></tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.code_pays} className={p.pays_focus ? "text-ink" : "text-dim"}>
              <th scope="row" className="w-24 py-[3px] pr-2 text-left font-normal">
                {p.nom}{p.origine_gaz_masquee && <span className="text-muted" title="Origine du gaz non déclarée"> ?</span>}
              </th>
              <td className="w-[45%] py-[3px] pr-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 rounded-r-full bg-s-gaz" style={{ width: `${(p.part_gaz_russe_2021_pct ?? 0) * 0.62}%`, opacity: p.origine_gaz_masquee ? 0.35 : 1 }} />
                  <span className="whitespace-nowrap tabular text-[11px]">{p.part_gaz_russe_2021_pct === null ? "—" : `${formatNumber(p.part_gaz_russe_2021_pct, 0)} %`}</span>
                </div>
              </td>
              <td className="py-[3px]">
                <div className="flex items-center gap-2">
                  <div className="h-2 rounded-r-full bg-s-electricite" style={{ width: `${p.part_fossile_2021_pct * 0.62}%` }} />
                  <span className="whitespace-nowrap tabular text-[11px]">{formatNumber(p.part_fossile_2021_pct, 0)} %</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function DependencePanel({ flux, pays, points }: Props) {
  return (
    <div className="grid gap-6">
      <FlowMap flux={flux} pays={pays} />
      <DependenceRanking points={points} />
    </div>
  );
}
