import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { EmberNight } from "../kit/EmberNight";
import { EASE, span } from "../lib/anim";
import { S1Question } from "../scenes/S1Question";
import { S2Shock } from "../scenes/S2Shock";
import { S3Inflation } from "../scenes/S3Inflation";
import { S4TwoBills } from "../scenes/S4TwoBills";
import { S5Pipeline } from "../scenes/S5Pipeline";
import { S6Outro } from "../scenes/S6Outro";

export const PRIX_DU_CHOC_PITCH = { fps: 30, durationInFrames: 600, width: 1920, height: 1080 } as const;

const FADE = 10;
/** Découpage du storyboard (chaque scène chevauche la suivante de FADE images). */
const SCENES = [
  { from: 0, to: 96, C: S1Question },
  { from: 86, to: 216, C: S2Shock },
  { from: 206, to: 336, C: S3Inflation },
  { from: 326, to: 456, C: S4TwoBills },
  { from: 446, to: 546, C: S5Pipeline },
  { from: 536, to: 600, C: S6Outro },
];

const SceneShell: React.FC<{ length: number; last: boolean; children: React.ReactNode }> = ({ length, last, children }) => {
  const f = useCurrentFrame();
  const fadeIn = span(f, 0, FADE, EASE.outCubic);
  const fadeOut = last ? 1 : 1 - span(f, length - FADE, length, EASE.inOutCubic);
  const zoom = 1.035 - 0.035 * span(f, 0, length, EASE.outCubic);
  return <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut), transform: `scale(${zoom})` }}>{children}</AbsoluteFill>;
};

/** Vidéo 20 s (16:9) : question -> dépendance et choc -> inflation -> deux factures -> pipeline -> signature. */
export const PrixDuChocPitch: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill>
      <EmberNight />
      {SCENES.map(({ from, to, C }, i) => (
        <Sequence key={i} from={from} durationInFrames={Math.min(to, durationInFrames) - from}>
          <SceneShell length={to - from} last={i === SCENES.length - 1}>
            <C />
          </SceneShell>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
