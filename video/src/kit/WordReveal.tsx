import React from "react";
import { useCurrentFrame } from "remotion";
import { EASE, span } from "../lib/anim";

interface Word {
  text: string;
  style?: React.CSSProperties;
  /** Image d'apparition propre au mot (calée sur la voix off) ; sinon at + i * step. */
  at?: number;
}

/** Mots révélés de bas en haut avec un flou qui se dissipe (signature de la landing Orium). */
export const WordReveal: React.FC<{ words: Word[]; at: number; step?: number; style?: React.CSSProperties }> = ({
  words,
  at,
  step = 4,
  style,
}) => {
  const f = useCurrentFrame();
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "center", gap: "0 0.28em", ...style }}>
      {words.map((w, i) => {
        const start = w.at ?? at + i * step;
        const t = span(f, start, start + 22, EASE.outExpo);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.12em" }}>
            <span
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - t) * 110}%)`,
                filter: `blur(${(1 - t) * 8}px)`,
                ...w.style,
              }}
            >
              {w.text}
            </span>
          </span>
        );
      })}
    </span>
  );
};
