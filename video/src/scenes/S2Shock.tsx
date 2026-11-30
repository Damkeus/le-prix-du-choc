import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, rgba, rise, span } from "../lib/anim";
import { DATA, KEY, fmtMonth, fmtNum, russianShare } from "../lib/data";

const W = 820;
const H = 360;
const TTF = DATA.marche_energie.filter((m) => m.periode >= "2019-01");
const MAX = Math.max(...TTF.map((m) => m.prix_ttf_eur_mwh));
const PTS = TTF.map((m, i) => [(i / (TTF.length - 1)) * W, H - (m.prix_ttf_eur_mwh / MAX) * H] as const);
const PATH = PTS.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const PEAK_IDX = TTF.findIndex((m) => m.prix_ttf_eur_mwh === MAX);
const SHARE_2021 = russianShare(2021);
const SHARE_2023 = russianShare(2023);

/** 3-7 s : la dépendance (part russe 2021 → 2023) et le choc (TTF ×19,5). */
export const S2Shock: React.FC = () => {
  const f = useCurrentFrame();
  const draw = span(f, 8, 70, EASE.inOutCubic);
  const count = span(f, 30, 84, EASE.outCubic);
  const shrink = span(f, 52, 96, EASE.inOutCubic);
  const share = SHARE_2021 + (SHARE_2023 - SHARE_2021) * shrink;
  const peak = PTS[PEAK_IDX] ?? PTS[0]!;
  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 120, padding: "0 120px" }}>
      <div style={{ width: 560 }}>
        <Eyebrow at={0} color={BR.gasGlow}>La dépendance</Eyebrow>
        <div style={{ ...rise(f, 6), marginTop: 26, fontFamily: FONT.sans, fontSize: 34, color: BR.soft, lineHeight: 1.3 }}>
          Part de la Russie dans le gaz importé par l'UE
        </div>
        <div style={{ marginTop: 22, fontFamily: FONT.serif, fontSize: 150, color: BR.ink, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {fmtNum(share, 1)}<span style={{ fontSize: 70, color: BR.dim }}> %</span>
        </div>
        <div style={{ marginTop: 24, height: 16, borderRadius: 99, background: BR.line, opacity: span(f, 6, 20) }}>
          <div style={{ width: `${share}%`, height: "100%", borderRadius: 99, background: BR.gas, boxShadow: `0 0 24px ${rgba(BR.gasGlow, 0.6)}` }} />
        </div>
        <div style={{ marginTop: 16, fontFamily: FONT.mono, fontSize: 24, color: BR.muted }}>
          {shrink < 0.5 ? "2021" : "2023"} · Eurostat, par pays d'origine
        </div>
        <div style={{ ...rise(f, 92, 10, 14), marginTop: 10, fontFamily: FONT.sans, fontSize: 28, color: BR.soft }}>
          2021 : {fmtNum(SHARE_2021, 1)} % → 2023 : {fmtNum(SHARE_2023, 1)} %
        </div>
      </div>
      <div>
        <Eyebrow at={10}>Le choc · gaz européen (TTF)</Eyebrow>
        <svg width={W} height={H + 40} viewBox={`0 -20 ${W} ${H + 40}`} style={{ marginTop: 26 }}>
          <line x1={0} x2={W} y1={H} y2={H} stroke={BR.line} />
          <path d={PATH} fill="none" stroke={rgba(BR.ember, 0.22)} strokeWidth={14} pathLength={1} strokeDasharray={`${draw} 1`} />
          <path d={PATH} fill="none" stroke={BR.ember} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} />
          <circle cx={peak[0]} cy={peak[1]} r={12 * span(f, 62, 72, EASE.outBack)} fill={BR.emberPale} />
        </svg>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, marginTop: 6 }}>
          <span style={{ fontFamily: FONT.serif, fontSize: 120, color: BR.emberBright, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
            {fmtNum(KEY.ttf_reference_eur_mwh + (KEY.pic_ttf_eur_mwh - KEY.ttf_reference_eur_mwh) * count, 0)}
          </span>
          <span style={{ fontFamily: FONT.sans, fontSize: 36, color: BR.dim }}>€/MWh</span>
          <span style={{ ...rise(f, 70, 14, 16), fontFamily: FONT.serif, fontSize: 64, color: BR.ink }}>×{fmtNum(KEY.multiplicateur_ttf, 1)}</span>
        </div>
        <div style={{ ...rise(f, 74, 12, 16), marginTop: 10, fontFamily: FONT.mono, fontSize: 24, color: BR.muted }}>
          pic : {fmtMonth(KEY.pic_ttf_periode)} · vs moyenne 2019-2020
        </div>
      </div>
    </AbsoluteFill>
  );
};
