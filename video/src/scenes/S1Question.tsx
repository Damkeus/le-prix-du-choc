import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { WordReveal } from "../kit/WordReveal";
import { EASE, rgba, rise, span } from "../lib/anim";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.question.start);
const QUESTION = ["notre", "dépendance", "au", "gaz", "russe", "a-t-elle", "fait", "nos", "prix"];

/** 0-11 s : la date, l'invasion, puis la question, mot à mot au rythme de la voix. */
export const S1Question: React.FC = () => {
  const f = useCurrentFrame();
  const rule = span(f, at(cue("février")), at(cue("La")), EASE.outExpo);
  const dimTop = 1 - 0.55 * span(f, at(cue("notre")) - 10, at(cue("notre")) + 20, EASE.outCubic);
  let after = cue("notre") - 0.01;
  const words = QUESTION.map((w) => {
    const start = cue(w, after);
    after = start + 0.01;
    const accent = w === "nos" || w === "prix";
    return {
      text: w === "prix" ? "prix ?" : w,
      at: at(start),
      style: accent ? { fontFamily: FONT.serifItalic, fontStyle: "italic", color: BR.ember } : undefined,
    };
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 160px" }}>
      <div style={{ opacity: dimTop }}>
        <div style={{ ...rise(f, at(cue("Vingt-quatre")), 18, 30), fontFamily: FONT.mono, fontSize: 34, letterSpacing: "0.34em", color: BR.ember }}>
          24 FÉVRIER 2022
        </div>
        <div style={{ width: 640 * rule, height: 2, margin: "28px auto 30px", background: `linear-gradient(90deg, transparent, ${rgba(BR.ember, 0.8)}, transparent)` }} />
        <div style={{ ...rise(f, at(cue("La")), 20, 34), fontFamily: FONT.serif, fontSize: 64, color: BR.soft }}>
          La Russie envahit l'Ukraine.
        </div>
      </div>
      <div style={{ marginTop: 70, minHeight: 240, fontFamily: FONT.serif, fontSize: 96, lineHeight: 1.1, color: BR.ink }}>
        <WordReveal at={0} words={words} />
      </div>
    </AbsoluteFill>
  );
};
