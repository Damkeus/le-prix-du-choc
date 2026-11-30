import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, rgba, span } from "../lib/anim";
import { countryName, fmtNum, monthly } from "../lib/data";

const W = 1240;
const H = 560;
const ORDER = ["FR", "ES", "DE", "IT", "PL"];
const SERIES = ORDER.map((code) => ({ code, pts: monthly(code, "CP00", "taux_annuel") }));
const Y_MAX = Math.ceil(Math.max(...SERIES.flatMap((s) => s.pts.map((p) => p.v))) / 5) * 5;
const x = (i: number, n: number) => (i / (n - 1)) * W;
const y = (v: number) => H - (Math.max(v, 0) / Y_MAX) * H;
const STEP = 18;
const LABEL_GAP = 40;
/** Étiquettes rangées à droite des courbes, triées par pic, espacées d'au moins LABEL_GAP px. */
const LABEL_Y: Record<string, number> = (() => {
  const peaks = SERIES.map((s) => ({ code: s.code, y: y(Math.max(...s.pts.map((p) => p.v))) })).sort((a, b) => a.y - b.y);
  const out: Record<string, number> = {};
  let prev = -Infinity;
  for (const p of peaks) {
    const placed = Math.max(p.y, prev + LABEL_GAP);
    out[p.code] = placed;
    prev = placed;
  }
  return out;
})();

/** 7-11 s : l'inflation se trace, pays par pays ; le pays en cours en braise, les autres restent en gris. */
export const S3Inflation: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 30 }}>
      <Eyebrow at={0}>Inflation sur un an, 2021 → 2024</Eyebrow>
      <svg width={W + 420} height={H + 50} viewBox={`-80 -30 ${W + 420} ${H + 50}`}>
        {[0, 5, 10, 15].filter((v) => v <= Y_MAX).map((v) => (
          <g key={v} opacity={span(f, 0, 16)}>
            <line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={BR.line} strokeDasharray="4 10" />
            <text x={-14} y={y(v) + 7} fill={BR.muted} fontFamily={FONT.mono} fontSize={20} textAnchor="end">{v} %</text>
          </g>
        ))}
        {SERIES.map((s, k) => {
          const start = 6 + k * STEP;
          const draw = span(f, start, start + 26, EASE.inOutCubic);
          const active = f >= start && f < start + STEP + 4;
          const path = s.pts.map((p, i) => `${i ? "L" : "M"}${x(i, s.pts.length).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
          const peak = s.pts.reduce((a, b) => (b.v > a.v ? b : a));
          const pi = s.pts.indexOf(peak);
          const last = k === SERIES.length - 1;
          const color = active || (last && f >= start) ? BR.ember : rgba(BR.soft, 0.32);
          return (
            <g key={s.code}>
              <path d={path} fill="none" stroke={color} strokeWidth={active ? 5 : 3} pathLength={1} strokeDasharray={`${draw} 1`} />
              <g opacity={span(f, start + 18, start + 26)}>
                <circle cx={x(pi, s.pts.length)} cy={y(peak.v)} r={7} fill={color} />
                <line x1={x(pi, s.pts.length)} y1={y(peak.v)} x2={W + 10} y2={LABEL_Y[s.code]} stroke={rgba(BR.soft, 0.18)} />
                <text x={W + 18} y={(LABEL_Y[s.code] ?? 0) + 8} fill={active ? BR.emberBright : BR.dim} fontFamily={FONT.sans} fontSize={26}>
                  {countryName(s.code)} · pic {fmtNum(peak.v, 1)} %
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
