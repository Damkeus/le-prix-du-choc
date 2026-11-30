import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, lerp, rgba, rise, span } from "../lib/anim";
import { fmtNum, russianShare } from "../lib/data";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.dependance.start);
const S21 = russianShare(2021);
const S23 = russianShare(2023);
const FLAMES = 10;

/** Une flamme = un dixième du gaz importé ; part allumée = part venue de Russie. */
const Flame: React.FC<{ lit: number; i: number }> = ({ lit, i }) => (
  <svg width={92} height={130} viewBox="0 0 46 65">
    <defs>
      <clipPath id={`flame-${i}`}><path d="M23 2 C30 16 42 24 42 40 A19 19 0 0 1 4 40 C4 28 14 22 16 10 C20 16 22 20 23 2 Z" /></clipPath>
    </defs>
    <path d="M23 2 C30 16 42 24 42 40 A19 19 0 0 1 4 40 C4 28 14 22 16 10 C20 16 22 20 23 2 Z" fill={BR.line} />
    <rect clipPath={`url(#flame-${i})`} x={0} y={65 * (1 - lit)} width={46} height={65} fill={BR.gas} />
  </svg>
);

/** 11-19 s : près de 41 % du gaz importé venait de Russie en 2021… un peu plus de 9 % deux ans plus tard. */
export const S2Dependence: React.FC = () => {
  const f = useCurrentFrame();
  const fill = span(f, at(cue("près")), at(cue("cent", 13)), EASE.outCubic);
  const drop = span(f, at(cue("Deux", 16)), at(cue("cent", 18)) + 6, EASE.inOutCubic);
  const share = lerp(0, S21, fill) + (S23 - S21) * drop;
  const year = drop < 0.5 ? "2021" : "2023";
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 40 }}>
      <Eyebrow at={at(cue("En", 11))} color={BR.gasGlow}>La dépendance · gaz importé par l'UE</Eyebrow>
      <div style={{ display: "flex", gap: 22 }}>
        {Array.from({ length: FLAMES }, (_, i) => (
          <div key={i} style={rise(f, at(cue("En", 11)) + i * 3, 20, 26)}>
            <Flame i={i} lit={Math.max(0, Math.min(1, share / 10 - i))} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
        <span style={{ fontFamily: FONT.serif, fontSize: 170, lineHeight: 1, color: BR.ink, fontVariantNumeric: "tabular-nums" }}>
          {fmtNum(share, 1)}<span style={{ fontSize: 80, color: BR.dim }}> %</span>
        </span>
        <span style={{ fontFamily: FONT.mono, fontSize: 44, color: drop > 0.5 ? BR.ember : BR.dim }}>{year}</span>
      </div>
      <div style={{ fontFamily: FONT.sans, fontSize: 32, color: BR.soft }}>
        venu de Russie <span style={{ color: BR.muted }}>· Eurostat, par pays d'origine</span>
      </div>
      <div style={{ ...rise(f, at(cue("cent", 18)) + 4, 12, 24), fontFamily: FONT.mono, fontSize: 28, color: rgba(BR.soft, 0.8) }}>
        2021 : {fmtNum(S21, 1)} %  →  2023 : {fmtNum(S23, 1)} %
      </div>
    </AbsoluteFill>
  );
};
