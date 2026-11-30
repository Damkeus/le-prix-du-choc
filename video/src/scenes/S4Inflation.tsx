import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, rgba, span } from "../lib/anim";
import { countryName, fmtNum, monthly } from "../lib/data";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.inflation.start);
const W = 1240;
const H = 560;
/** Ordre du récit : deux pays en fond, puis ceux que la voix nomme, au moment où elle les nomme. */
const ROWS = [
  { code: "DE", from: () => cue("l'inflation"), named: false },
  { code: "ES", from: () => cue("l'inflation") + 0.3, named: false },
  { code: "PL", from: () => cue("Plus", 27.9), named: true },
  { code: "IT", from: () => cue("Plus", 29.8), named: true },
  { code: "FR", from: () => cue("Un", 31), named: true },
];
const SERIES = ROWS.map((r) => ({ ...r, pts: monthly(r.code, "CP00", "taux_annuel") }));
const Y_MAX = Math.ceil(Math.max(...SERIES.flatMap((s) => s.pts.map((p) => p.v))) / 5) * 5;
const x = (i: number, n: number) => (i / (n - 1)) * W;
const y = (v: number) => H - (Math.max(v, 0) / Y_MAX) * H;
const LABEL_GAP = 42;
const LABEL_Y: Record<string, number> = (() => {
  const peaks = SERIES.map((s) => ({ code: s.code, y: y(Math.max(...s.pts.map((p) => p.v))) })).sort((a, b) => a.y - b.y);
  const out: Record<string, number> = {};
  let prev = -Infinity;
  for (const p of peaks) {
    out[p.code] = Math.max(p.y, prev + LABEL_GAP);
    prev = out[p.code]!;
  }
  return out;
})();

/** 26-33 s : l'inflation emporte tout ; la voix nomme la Pologne, l'Italie, la France. */
export const S4Inflation: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 30 }}>
      <Eyebrow at={at(cue("Puis"))}>Inflation sur un an, 2021 → 2024</Eyebrow>
      <svg width={W + 440} height={H + 50} viewBox={`-80 -30 ${W + 440} ${H + 50}`}>
        {[0, 5, 10, 15].filter((v) => v <= Y_MAX).map((v) => (
          <g key={v} opacity={span(f, 0, 20)}>
            <line x1={0} x2={W} y1={y(v)} y2={y(v)} stroke={BR.line} strokeDasharray="4 10" />
            <text x={-14} y={y(v) + 7} fill={BR.muted} fontFamily={FONT.mono} fontSize={20} textAnchor="end">{v} %</text>
          </g>
        ))}
        {SERIES.map((s, k) => {
          const start = at(s.from());
          const end = k + 1 < SERIES.length ? at(SERIES[k + 1]!.from()) : 99999;
          const draw = span(f, start, start + (s.named ? 34 : 50), EASE.inOutCubic);
          const active = s.named && f >= start && f < end + 6;
          const path = s.pts.map((p, i) => `${i ? "L" : "M"}${x(i, s.pts.length).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
          const peak = s.pts.reduce((a, b) => (b.v > a.v ? b : a));
          const pi = s.pts.indexOf(peak);
          const color = active ? BR.ember : rgba(BR.soft, s.named ? 0.45 : 0.25);
          return (
            <g key={s.code}>
              <path d={path} fill="none" stroke={color} strokeWidth={active ? 6 : 3} pathLength={1} strokeDasharray={`${draw} 1`} />
              <g opacity={span(f, start + 16, start + 30)}>
                <circle cx={x(pi, s.pts.length)} cy={y(peak.v)} r={active ? 9 : 6} fill={color} />
                <line x1={x(pi, s.pts.length)} y1={y(peak.v)} x2={W + 10} y2={LABEL_Y[s.code]} stroke={rgba(BR.soft, 0.18)} />
                <text x={W + 18} y={(LABEL_Y[s.code] ?? 0) + 9} fill={active ? BR.emberBright : BR.dim} fontFamily={FONT.sans} fontSize={active ? 32 : 26}>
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
