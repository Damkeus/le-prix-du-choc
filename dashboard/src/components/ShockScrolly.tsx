import { Flame } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatMonth, formatNumber } from "../lib/format";
import { prefersReducedMotion } from "../lib/gsap";
import { story } from "../lib/story";
import type { Evenement, MarchePoint } from "../lib/types";

interface Props {
  market: MarchePoint[];
  events: Evenement[];
  reference: number;
}

const W = 1000;
const H = 360;
const LOG_MIN = Math.log(5);

/**
 * Le choc raconté au scroll : le graphique reste épinglé, chaque cran de défilement avance d'un mois.
 * La courbe du TTF se dessine (masque qui s'élargit), le compteur suit, l'événement du conflit le plus récent
 * s'affiche, et la scène 3D de fond « chauffe » au rythme du prix (story.heat).
 * Mouvement réduit : le graphique complet, sans épinglage.
 */
export function ShockScrolly({ market, events, reference }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(market.length - 1);
  const [reduced] = useState(prefersReducedMotion);
  const max = useMemo(() => Math.max(...market.map((m) => m.prix_ttf_eur_mwh)), [market]);
  const logMax = Math.log(max * 1.15);
  const x = (i: number) => (i / (market.length - 1)) * W;
  const y = (v: number) => H - ((Math.log(Math.max(v, 5)) - LOG_MIN) / (logMax - LOG_MIN)) * H;
  const path = useMemo(
    () => market.map((m, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(m.prix_ttf_eur_mwh).toFixed(1)}`).join(" "),
    [market],
  );
  const brent = useMemo(() => {
    const bmax = Math.max(...market.map((m) => m.brent_base_ref));
    return market.map((m, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${(H - (m.brent_base_ref / bmax) * H * 0.35).toFixed(1)}`).join(" ");
  }, [market]);
  const marks = useMemo(() => events
    .map((e) => ({ ...e, i: market.findIndex((m) => m.periode === e.date.slice(0, 7)) }))
    .filter((e) => e.i >= 0), [events, market]);

  useEffect(() => {
    if (reduced) return;
    const el = wrapRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
      const i = Math.round(p * (market.length - 1));
      setIdx(i);
      const m = market[i];
      if (m) story.set({ heat: Math.min(1, Math.log(m.prix_ttf_eur_mwh / reference + 1) / Math.log(max / reference + 1)) });
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced, market, max, reference]);

  const m = market[idx] as MarchePoint;
  const lastEvent = [...marks].reverse().find((e) => e.i <= idx);
  const ratio = m.prix_ttf_eur_mwh / reference;

  const panel = (
    <div className="card-ember overflow-hidden p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">{formatMonth(m.periode)}</p>
          <p className="mt-1 font-serif text-6xl leading-none text-ember-bright tabular sm:text-7xl">
            {formatNumber(m.prix_ttf_eur_mwh, 0)}<span className="ml-2 font-sans text-xl text-dim">€/MWh</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[12px] text-dim">par rapport à 2019-2020</p>
          <p className="font-serif text-4xl tabular text-ink">×{formatNumber(ratio, 1)}</p>
        </div>
      </div>

      <svg viewBox={`-10 -10 ${W + 20} ${H + 40}`} className="mt-5 w-full" role="img"
        aria-label={`Prix du gaz européen (TTF), de ${formatMonth(market[0]?.periode ?? "")} à ${formatMonth(m.periode)}`}>
        <defs>
          <clipPath id="ttf-reveal"><rect x={-10} y={-10} width={x(idx) + 10} height={H + 30} /></clipPath>
          <linearGradient id="ttf-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#f4a259" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f4a259" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[10, 50, 100, 200].map((v) => (
          <g key={v}>
            <line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke="#1f2240" strokeDasharray="3 8" />
            <text x={W} y={y(v) - 6} textAnchor="end" fill="#8583a3" fontSize={13} fontFamily="JetBrains Mono">{v} €</text>
          </g>
        ))}
        <path d={brent} fill="none" stroke="#6f717d" strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6} />
        <g clipPath="url(#ttf-reveal)">
          <path d={`${path} L${W},${H} L0,${H} Z`} fill="url(#ttf-fill)" />
          <path d={path} fill="none" stroke="#f4a259" strokeWidth={3} />
        </g>
        {marks.map((e) => (
          <g key={e.code_evenement} opacity={e.i <= idx ? 1 : 0.25}>
            <line x1={x(e.i)} x2={x(e.i)} y1={H} y2={H + 10} stroke={e.i <= idx ? "#f4a259" : "#3a3d5c"} strokeWidth={2} />
          </g>
        ))}
        <circle cx={x(idx)} cy={y(m.prix_ttf_eur_mwh)} r={7} fill="#ffe2c4" />
        <circle cx={x(idx)} cy={y(m.prix_ttf_eur_mwh)} r={16} fill="none" stroke="#f4a259" strokeOpacity={0.4} />
        {[2019, 2020, 2021, 2022, 2023, 2024].map((yr) => {
          const i = market.findIndex((mm) => mm.periode === `${yr}-01`);
          return i < 0 ? null : <text key={yr} x={x(i)} y={H + 28} fill="#8583a3" fontSize={13} fontFamily="JetBrains Mono">{yr}</text>;
        })}
      </svg>

      <div className="mt-4 min-h-[3.2rem]" aria-live="polite">
        {lastEvent && (
          <p key={lastEvent.code_evenement} className="flex items-start gap-2 text-[14px] text-soft motion-safe:animate-[fadeUp_0.6s_ease-out]">
            <Flame size={16} className="mt-0.5 shrink-0 text-ember" aria-hidden />
            <span><span className="font-mono text-ember-bright">{lastEvent.date.split("-").reverse().join("/")}</span> · {lastEvent.libelle}</span>
          </p>
        )}
      </div>
      <p className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-ember" />Gaz européen (TTF), €/MWh, échelle log</span>
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 border-t-2 border-dashed border-neutral" />Pétrole (Brent), indice</span>
        <span>Source : Banque mondiale, BCE</span>
      </p>
    </div>
  );

  if (reduced) return panel;
  return (
    <div ref={wrapRef} className="relative h-[300vh]">
      <div className="sticky top-[8vh]">
        {panel}
        <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-[0.25em] text-muted">Faites défiler : un cran, un mois</p>
      </div>
    </div>
  );
}
