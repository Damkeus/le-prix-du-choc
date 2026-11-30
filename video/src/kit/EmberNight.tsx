import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BR } from "../brand/prixduchoc";
import { hash } from "../lib/anim";

const EMBERS = Array.from({ length: 140 }, (_, i) => ({
  x: hash(`x${i}`) * 100,
  y: hash(`y${i}`) * 100,
  r: 0.6 + hash(`r${i}`) * 1.8,
  speed: 0.02 + hash(`s${i}`) * 0.05,
  phase: hash(`p${i}`) * Math.PI * 2,
  warm: hash(`w${i}`) > 0.7,
}));

/** Fond nuit profonde, braises qui montent lentement (écho de la DA du dashboard). */
export const EmberNight: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{ background: `radial-gradient(ellipse 120% 90% at 50% 30%, ${BR.nightGlow} 0%, ${BR.night} 52%, ${BR.nightDeep} 100%)` }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {EMBERS.map((e, i) => {
          const y = (((e.y - f * e.speed) % 100) + 100) % 100;
          const flicker = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(f / 11 + e.phase));
          return (
            <circle key={i} cx={(e.x + Math.sin(f / 40 + e.phase) * 0.6) * (width / 100)} cy={y * (height / 100)} r={e.r}
              fill={e.warm ? BR.ember : BR.dim} opacity={flicker * (e.warm ? 0.55 : 0.25)} />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
