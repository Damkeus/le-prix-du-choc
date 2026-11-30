import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BR, FONT, SITE_URL } from "../brand/prixduchoc";
import { WordReveal } from "../kit/WordReveal";
import { pop, rgba, rise } from "../lib/anim";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.final.start);

/** 48-53 s : le titre et l'appel, au rythme de la voix, puis l'adresse et la signature. */
export const S7Final: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dot = pop(f, at(cue("Le", 47)) - 6, fps);
  const title = [
    { text: "Le", at: at(cue("Le", 47)) },
    { text: "prix", at: at(cue("prix", 47)) },
    { text: "du", at: at(cue("du", 47)) },
    { text: "choc", at: at(cue("choc", 47)) },
  ];
  const call = [
    { text: "Et", at: at(cue("Et", 49)) },
    { text: "votre", at: at(cue("votre", 49)) },
    { text: "panier ?", at: at(cue("panier", 49)) },
  ];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div style={{ width: 24, height: 24, borderRadius: 99, background: BR.ember, opacity: dot, transform: `scale(${dot})`, boxShadow: `0 0 40px 10px ${rgba(BR.ember, 0.6)}` }} />
        <span style={{ fontFamily: FONT.serif, fontSize: 132, color: BR.ink }}><WordReveal at={0} words={title} /></span>
      </div>
      <div style={{ marginTop: 30, fontFamily: FONT.serifItalic, fontStyle: "italic", fontSize: 68, color: BR.emberBright }}>
        <WordReveal at={0} words={call} />
      </div>
      <div style={{ ...rise(f, at(cue("panier", 49)) + 24, 14, 26), marginTop: 46, fontFamily: FONT.mono, fontSize: 28, color: BR.dim }}>{SITE_URL}</div>
      <div style={{ ...rise(f, at(cue("panier", 49)) + 36, 14, 26), marginTop: 14, fontFamily: FONT.sans, fontSize: 24, color: BR.muted }}>
        Projet de fin de bootcamp data · Le Wagon · Dylan Prochette
      </div>
    </AbsoluteFill>
  );
};
