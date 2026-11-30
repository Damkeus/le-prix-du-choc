import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { WordReveal } from "../kit/WordReveal";
import { EASE, rgba, rise, span } from "../lib/anim";
import { countryName, fmtNum, monthly, transmissionRow } from "../lib/data";

const W = 1280;
const H = 360;
const ROWS = [
  { code: "ES", color: BR.ember },
  { code: "FR", color: BR.soft },
];
const SERIES = ROWS.map((r) => ({ ...r, pts: monthly(r.code, "CP0451", "indice_base_ref") }));
const ALL = SERIES.flatMap((s) => s.pts.map((p) => p.v));
const [Y_MIN, Y_MAX] = [Math.min(...ALL, 100) - 10, Math.max(...ALL) + 10];
const x = (i: number, n: number) => (i / (n - 1)) * W;
const y = (v: number) => H - ((v - Y_MIN) / (Y_MAX - Y_MIN)) * H;

function caption(code: string): string {
  const row = transmissionRow(code, "CP0451");
  if (!row || row.k_star === null || row.corr_k_star === null) return "";
  // Lien rompu si la corrélation maximale reste faible : on décrit, sans inventer de chiffre
  return row.corr_k_star < 0.5
    ? `suit à peine le TTF (corrélation maximale ${fmtNum(row.corr_k_star, 2)})`
    : row.k_star === 0
      ? `suit le TTF le mois même (corrélation ${fmtNum(row.corr_k_star, 2)})`
      : `suit le TTF avec ${row.k_star} mois de décalage (corrélation ${fmtNum(row.corr_k_star, 2)})`;
}

/** 11-15 s : même choc, deux factures d'électricité. Espagne (tarif indexé) contre France (bouclier). */
export const S4TwoBills: React.FC = () => {
  const f = useCurrentFrame();
  const draw = span(f, 18, 80, EASE.inOutCubic);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 26 }}>
      <Eyebrow at={0}>Prix de l'électricité au détail · base 100 = 2019-2020</Eyebrow>
      <div style={{ fontFamily: FONT.serif, fontSize: 78, color: BR.ink }}>
        <WordReveal at={4} words={[{ text: "Même" }, { text: "choc," }, { text: "deux" }, { text: "factures.", style: { fontFamily: FONT.serifItalic, fontStyle: "italic", color: BR.ember } }]} />
      </div>
      <svg width={W + 360} height={H + 30} viewBox={`-40 -10 ${W + 360} ${H + 30}`}>
        <line x1={0} x2={W} y1={y(100)} y2={y(100)} stroke={BR.line} strokeDasharray="4 10" />
        {SERIES.map((s) => {
          const path = s.pts.map((p, i) => `${i ? "L" : "M"}${x(i, s.pts.length).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
          const last = s.pts[s.pts.length - 1]!;
          return (
            <g key={s.code}>
              <path d={path} fill="none" stroke={rgba(s.color, 0.2)} strokeWidth={14} pathLength={1} strokeDasharray={`${draw} 1`} />
              <path d={path} fill="none" stroke={s.color} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} />
              <text x={W + 18} y={y(last.v) + 9} fill={s.color} fontFamily={FONT.sans} fontSize={28} opacity={span(f, 76, 90)}>
                {countryName(s.code)}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ ...rise(f, 92, 12, 16), fontFamily: FONT.serifItalic, fontStyle: "italic", fontSize: 34, color: BR.emberPale }}>
        Le bouclier n'a pas supprimé la hausse : il l'a lissée et décalée.
      </div>
      <div style={{ display: "flex", gap: 80 }}>
        {SERIES.map((s, i) => (
          <div key={s.code} style={{ ...rise(f, 70 + i * 10, 14, 18), fontFamily: FONT.sans, fontSize: 28, color: BR.soft, maxWidth: 680 }}>
            <span style={{ color: s.color, fontWeight: 600 }}>{countryName(s.code)}</span> : {caption(s.code)}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
