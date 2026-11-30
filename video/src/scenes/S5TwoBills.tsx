import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { WordReveal } from "../kit/WordReveal";
import { EASE, rgba, rise, span } from "../lib/anim";
import { countryName, fmtNum, monthly, transmissionRow } from "../lib/data";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.factures.start);
const W = 1280;
const H = 380;
const ROWS = [
  { code: "ES", color: BR.ember, from: () => cue("Espagne"), until: () => cue("même", 37) },
  { code: "FR", color: BR.soft, from: () => cue("France", 38), until: () => cue("hausse", 40) },
];
const SERIES = ROWS.map((r) => ({ ...r, pts: monthly(r.code, "CP0451", "indice_base_ref") }));
const ALL = SERIES.flatMap((s) => s.pts.map((p) => p.v));
const [Y_MIN, Y_MAX] = [Math.min(...ALL, 100) - 10, Math.max(...ALL) + 10];
const x = (i: number, n: number) => (i / (n - 1)) * W;
const y = (v: number) => H - ((v - Y_MIN) / (Y_MAX - Y_MIN)) * H;

function caption(code: string): string {
  const row = transmissionRow(code, "CP0451");
  if (!row || row.k_star === null || row.corr_k_star === null) return "";
  if (row.corr_k_star < 0.5) return `suit à peine le TTF (corrélation maximale ${fmtNum(row.corr_k_star, 2)})`;
  return row.k_star === 0
    ? `suit le TTF le mois même (corrélation ${fmtNum(row.corr_k_star, 2)})`
    : `suit le TTF avec ${row.k_star} mois de décalage (corrélation ${fmtNum(row.corr_k_star, 2)})`;
}

/** 33-43 s : même choc, deux factures d'électricité ; l'Espagne suit le marché, la France lisse et repousse. */
export const S5TwoBills: React.FC = () => {
  const f = useCurrentFrame();
  const title = [
    { text: "Même", at: at(cue("Même")) },
    { text: "choc,", at: at(cue("choc")) },
    { text: "deux", at: at(cue("deux", 33.5)) },
    { text: "factures.", at: at(cue("factures")), style: { fontFamily: FONT.serifItalic, fontStyle: "italic", color: BR.ember } },
  ];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 24 }}>
      <Eyebrow at={at(cue("Même"))}>Prix de l'électricité au détail · base 100 = 2019-2020</Eyebrow>
      <div style={{ fontFamily: FONT.serif, fontSize: 92, color: BR.ink }}><WordReveal at={0} words={title} /></div>
      <svg width={W + 300} height={H + 30} viewBox={`-40 -10 ${W + 300} ${H + 30}`}>
        <line x1={0} x2={W} y1={y(100)} y2={y(100)} stroke={BR.line} strokeDasharray="4 10" />
        {SERIES.map((s) => {
          const draw = span(f, at(s.from()), at(s.until()) + 10, EASE.inOutCubic);
          const path = s.pts.map((p, i) => `${i ? "L" : "M"}${x(i, s.pts.length).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
          const last = s.pts[s.pts.length - 1]!;
          return (
            <g key={s.code}>
              <path d={path} fill="none" stroke={rgba(s.color, 0.2)} strokeWidth={16} pathLength={1} strokeDasharray={`${draw} 1`} />
              <path d={path} fill="none" stroke={s.color} strokeWidth={5} pathLength={1} strokeDasharray={`${draw} 1`} />
              <text x={W + 18} y={y(last.v) + 10} fill={s.color} fontFamily={FONT.sans} fontSize={32} opacity={span(f, at(s.until()), at(s.until()) + 14)}>
                {countryName(s.code)}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", gap: 80, minHeight: 80 }}>
        {SERIES.map((s) => (
          <div key={s.code} style={{ ...rise(f, at(s.from()), 14, 26), fontFamily: FONT.sans, fontSize: 30, color: BR.soft, maxWidth: 700 }}>
            <span style={{ color: s.color, fontWeight: 600 }}>{countryName(s.code)}</span> : {caption(s.code)}
          </div>
        ))}
      </div>
      <div style={{ ...rise(f, at(cue("il", 40.5)), 12, 24), fontFamily: FONT.serifItalic, fontStyle: "italic", fontSize: 40, color: BR.emberPale }}>
        Le bouclier n'a pas supprimé la hausse : il l'a lissée et repoussée.
      </div>
    </AbsoluteFill>
  );
};
