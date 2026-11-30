import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { WordReveal } from "../kit/WordReveal";
import { EASE, rgba, rise, span } from "../lib/anim";

/** 0-3 s : 24 février 2022, la question apparaît. */
export const S1Question: React.FC = () => {
  const f = useCurrentFrame();
  const rule = span(f, 4, 30, EASE.outExpo);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 160px" }}>
      <div style={{ ...rise(f, 0, 18, 18), fontFamily: FONT.mono, fontSize: 30, letterSpacing: "0.34em", color: BR.ember }}>
        24 FÉVRIER 2022
      </div>
      <div style={{ width: 520 * rule, height: 2, margin: "26px 0 40px", background: `linear-gradient(90deg, transparent, ${rgba(BR.ember, 0.8)}, transparent)` }} />
      <div style={{ fontFamily: FONT.serif, fontSize: 104, lineHeight: 1.08, color: BR.ink }}>
        <WordReveal
          at={12}
          step={4}
          words={[
            { text: "La" }, { text: "dépendance" }, { text: "au" }, { text: "gaz" }, { text: "russe" },
            { text: "a-t-elle" }, { text: "fait" },
            { text: "nos", style: { fontFamily: FONT.serifItalic, fontStyle: "italic", color: BR.ember } },
            { text: "prix ?", style: { fontFamily: FONT.serifItalic, fontStyle: "italic", color: BR.ember } },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};
