import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { rgba } from "../lib/anim";
import { FPS, SENTENCES } from "../lib/voice";

const HOLD = 0.35; // la phrase reste affichée un instant après le dernier mot
/** Phrases déjà écrites en grand à l'écran : pas de doublon en sous-titre. */
const ON_SCREEN = ["Vingt-quatre", "La Russie", "notre", "Même", "il l'a", "Le prix", "Et votre"];

/** Sous-titres tirés de la transcription : la vidéo reste lisible sans le son. */
export const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const current = SENTENCES.find((s) => t >= s.start - 0.05 && t <= s.end + HOLD && !ON_SCREEN.some((p) => s.text.startsWith(p)));
  if (!current) return null;
  const fade = Math.min(1, (t - current.start + 0.05) / 0.15, (current.end + HOLD - t) / 0.15);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 54 }}>
      <div style={{
        opacity: fade, maxWidth: 1500, textAlign: "center", padding: "10px 22px", borderRadius: 12,
        background: rgba(BR.nightDeep, 0.72), fontFamily: FONT.sans, fontSize: 30, lineHeight: 1.35, color: BR.soft,
      }}>
        {current.text}
      </div>
    </AbsoluteFill>
  );
};
