import React from "react";
import { useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { rise } from "../lib/anim";

export const Eyebrow: React.FC<{ at: number; children: React.ReactNode; color?: string }> = ({ at, children, color = BR.ember }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        ...rise(f, at, 16, 20),
        fontFamily: FONT.mono,
        fontSize: 22,
        letterSpacing: "0.32em",
        textTransform: "uppercase",
        color,
      }}
    >
      {children}
    </div>
  );
};
