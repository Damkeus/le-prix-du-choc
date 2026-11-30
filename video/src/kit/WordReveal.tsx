import React from "react";
import { useCurrentFrame } from "remotion";
import { EASE, span } from "../lib/anim";

interface Word {
  text: string;
  style?: React.CSSProperties;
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
        const t = span(f, at + i * step, at + i * step + 26, EASE.outExpo);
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
