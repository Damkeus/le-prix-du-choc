import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, lerp, pop, rgba, rise, span } from "../lib/anim";
import { DATA, KEY, fmtMonth, fmtNum } from "../lib/data";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.choc.start);
const W = 1500;
const H = 440;
const TTF = DATA.marche_energie.filter((m) => m.periode >= "2019-01");
const MAX = Math.max(...TTF.map((m) => m.prix_ttf_eur_mwh));
const PTS = TTF.map((m, i) => [(i / (TTF.length - 1)) * W, H - (m.prix_ttf_eur_mwh / MAX) * H] as const);
const PATH = PTS.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const PEAK = PTS[TTF.findIndex((m) => m.prix_ttf_eur_mwh === MAX)] ?? PTS[0]!;
const YEARS = ["2019", "2020", "2021", "2022", "2023", "2024"];

/** 19-26 s : le gaz européen s'envole, 236 €/MWh, près de vingt fois son prix d'avant la crise. */
export const S3Shock: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = span(f, at(cue("Entre-temps")), at(cue("envolé")) + 18, EASE.inOutCubic);
  const count = span(f, at(cue("Deux", 21)), at(cue("mégawattheure")) + 10, EASE.outCubic);
  const times = pop(f, at(cue("vingt", 23.5)), fps, { damping: 12 });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 26 }}>
      <Eyebrow at={at(cue("Entre-temps"))}>Le choc · prix du gaz européen (TTF), 2019 → 2024</Eyebrow>
      <svg width={W + 40} height={H + 60} viewBox={`-20 -20 ${W + 40} ${H + 60}`}>
        <line x1={0} x2={W} y1={H} y2={H} stroke={BR.line} />
        {YEARS.map((y, i) => (
          <text key={y} x={(i / YEARS.length) * W} y={H + 34} fill={BR.muted} fontFamily={FONT.mono} fontSize={20}>{y}</text>
        ))}
        <path d={PATH} fill="none" stroke={rgba(BR.ember, 0.2)} strokeWidth={18} pathLength={1} strokeDasharray={`${draw} 1`} />
        <path d={PATH} fill="none" stroke={BR.ember} strokeWidth={5} pathLength={1} strokeDasharray={`${draw} 1`} />
        <circle cx={PEAK[0]} cy={PEAK[1]} r={14 * span(f, at(cue("Deux", 21)), at(cue("Deux", 21)) + 10, EASE.outBack)} fill={BR.emberPale} />
        <circle cx={PEAK[0]} cy={PEAK[1]} r={40 * count} fill="none" stroke={rgba(BR.ember, 0.4 * (1 - count))} strokeWidth={3} />
      </svg>
      <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
        <span style={{ fontFamily: FONT.serif, fontSize: 150, lineHeight: 1, color: BR.emberBright, fontVariantNumeric: "tabular-nums" }}>
          {fmtNum(lerp(KEY.ttf_reference_eur_mwh, KEY.pic_ttf_eur_mwh, count), 0)}
        </span>
        <span style={{ fontFamily: FONT.sans, fontSize: 42, color: BR.dim }}>€/MWh</span>
        <span style={{ fontFamily: FONT.serif, fontSize: 92, color: BR.ink, opacity: times, transform: `scale(${0.6 + 0.4 * times})`, display: "inline-block" }}>
          ×{fmtNum(KEY.multiplicateur_ttf, 1)}
        </span>
      </div>
      <div style={{ ...rise(f, at(cue("vingt", 23.5)) + 8, 12, 24), fontFamily: FONT.mono, fontSize: 26, color: BR.muted }}>
        pic : {fmtMonth(KEY.pic_ttf_periode)} · comparé à la moyenne 2019-2020 ({fmtNum(KEY.ttf_reference_eur_mwh, 1)} €/MWh)
      </div>
    </AbsoluteFill>
  );
};
