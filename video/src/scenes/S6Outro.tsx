import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BR, FONT, SITE_URL } from "../brand/prixduchoc";
import { WordReveal } from "../kit/WordReveal";
import { pop, rgba, rise } from "../lib/anim";

/** 18-20 s : titre, adresse, appel à l'action. */
export const S6Outro: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dot = pop(f, 0, fps);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24, transform: `scale(${0.9 + 0.1 * dot})`, opacity: dot }}>
        <div style={{ width: 22, height: 22, borderRadius: 99, background: BR.ember, boxShadow: `0 0 36px 8px ${rgba(BR.ember, 0.6)}` }} />
        <span style={{ fontFamily: FONT.serif, fontSize: 116, color: BR.ink }}>Le prix du choc</span>
      </div>
      <div style={{ marginTop: 28, fontFamily: FONT.serifItalic, fontStyle: "italic", fontSize: 60, color: BR.emberBright }}>
        <WordReveal at={8} words={[{ text: "Et" }, { text: "votre" }, { text: "panier ?" }]} />
      </div>
      <div style={{ ...rise(f, 24, 14, 18), marginTop: 42, fontFamily: FONT.mono, fontSize: 26, color: BR.dim }}>{SITE_URL}</div>
      <div style={{ ...rise(f, 32, 14, 18), marginTop: 14, fontFamily: FONT.sans, fontSize: 22, color: BR.muted }}>
        Projet de fin de bootcamp data · Le Wagon · Dylan Prochette
      </div>
    </AbsoluteFill>
  );
};
