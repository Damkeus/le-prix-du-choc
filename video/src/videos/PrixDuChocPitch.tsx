import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "../kit/Captions";
import { EmberNight } from "../kit/EmberNight";
import { EASE, span } from "../lib/anim";
import { DURATION_FRAMES, FPS, TIMELINE, VOICE_FILE } from "../lib/voice";
import { S1Question } from "../scenes/S1Question";
import { S2Dependence } from "../scenes/S2Dependence";
import { S3Shock } from "../scenes/S3Shock";
import { S4Inflation } from "../scenes/S4Inflation";
import { S5TwoBills } from "../scenes/S5TwoBills";
import { S6Pipeline } from "../scenes/S6Pipeline";
import { S7Final } from "../scenes/S7Final";

export const PRIX_DU_CHOC_PITCH = { fps: FPS, durationInFrames: DURATION_FRAMES, width: 1920, height: 1080 } as const;

const FADE = 12;
/** Une scène par passage de la voix off ; bornes tirées du minutage des mots (lib/voice.ts). */
const SCENES = [
  { t: TIMELINE.question, C: S1Question },
  { t: TIMELINE.dependance, C: S2Dependence },
  { t: TIMELINE.choc, C: S3Shock },
  { t: TIMELINE.inflation, C: S4Inflation },
  { t: TIMELINE.factures, C: S5TwoBills },
  { t: TIMELINE.pipeline, C: S6Pipeline },
  { t: TIMELINE.final, C: S7Final },
];

const SceneShell: React.FC<{ length: number; first: boolean; last: boolean; children: React.ReactNode }> = ({ length, first, last, children }) => {
  const f = useCurrentFrame();
  const fadeIn = first ? 1 : span(f, 0, FADE, EASE.outCubic);
  const fadeOut = last ? 1 : 1 - span(f, length - FADE, length, EASE.inOutCubic);
  const zoom = 1.03 - 0.03 * span(f, 0, length, EASE.outCubic);
  return <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut), transform: `scale(${zoom})` }}>{children}</AbsoluteFill>;
};

/** Vidéo de présentation avec voix off (≈ 53 s) : chaque scène suit la phrase que la voix prononce. */
export const PrixDuChocPitch: React.FC = () => (
  <AbsoluteFill>
    <EmberNight />
    <Audio src={staticFile(VOICE_FILE)} />
    {SCENES.map(({ t, C }, i) => {
      // Chaque scène démarre FADE/2 images avant sa phrase et finit FADE/2 après : fondu enchaîné centré sur la respiration
      const from = Math.max(0, Math.round(t.start * FPS) - (i === 0 ? 0 : FADE / 2));
      const to = Math.min(DURATION_FRAMES, Math.round(t.end * FPS) + (i === SCENES.length - 1 ? 0 : FADE / 2));
      return (
        <Sequence key={i} from={from} durationInFrames={to - from}>
          <SceneShell length={to - from} first={i === 0} last={i === SCENES.length - 1}>
            <C />
          </SceneShell>
        </Sequence>
      );
    })}
    <Captions />
  </AbsoluteFill>
);
