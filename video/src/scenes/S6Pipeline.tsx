import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, rgba, span } from "../lib/anim";
import { DATA } from "../lib/data";
import { TIMELINE, cue, frameIn } from "../lib/voice";

const at = frameIn(TIMELINE.pipeline.start);
/** Chaque bloc apparaît quand la voix le nomme (données publiques → modèle testé → simulateur). */
const NODES = [
  { title: "Sources", sub: `${Object.keys(DATA.meta.sources).length} familles publiques`, when: () => cue("données") },
  { title: "Python", sub: "extraction", when: () => cue("publiques") },
  { title: "dbt · DuckDB", sub: "modèle UML testé", when: () => cue("modèle") },
  { title: "Contrat JSON", sub: "parité Py ↔ TS", when: () => cue("testé") },
  { title: "Dashboard", sub: "+ simulateur", when: () => cue("simulateur") },
];
const NODE_W = 290;
const GAP = 60;

/** 43-48 s : derrière ces courbes, des données publiques, un modèle testé, un simulateur. */
export const S6Pipeline: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 64 }}>
      <Eyebrow at={at(cue("Derrière"))}>Derrière ces courbes</Eyebrow>
      <div style={{ display: "flex", alignItems: "center" }}>
        {NODES.map((n, i) => {
          const start = at(n.when());
          const t = span(f, start, start + 18, EASE.outBack);
          const link = span(f, start + 8, start + 20, EASE.outCubic);
          const last = i === NODES.length - 1;
          return (
            <React.Fragment key={n.title}>
              <div style={{
                width: NODE_W, padding: "30px 22px", borderRadius: 22, textAlign: "center", opacity: t,
                transform: `scale(${0.8 + 0.2 * t})`,
                background: last ? `linear-gradient(135deg, ${rgba(BR.ember, 0.16)}, ${rgba(BR.ember, 0.04)})` : rgba("#ffffff", 0.03),
                border: `1px solid ${last ? rgba(BR.ember, 0.5) : rgba("#ffffff", 0.08)}`,
              }}>
                <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: 34, color: last ? BR.emberPale : BR.ink }}>{n.title}</div>
                <div style={{ marginTop: 8, fontFamily: FONT.mono, fontSize: 21, color: BR.dim }}>{n.sub}</div>
              </div>
              {!last && (
                <div style={{ width: GAP, height: 2, background: BR.line, position: "relative" }}>
                  <div style={{ position: "absolute", inset: 0, width: `${link * 100}%`, background: BR.ember }} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div style={{ opacity: span(f, at(cue("données")), at(cue("données")) + 24), fontFamily: FONT.mono, fontSize: 24, color: BR.muted }}>
        Eurostat · Banque mondiale · BCE · INSEE · Ember · Bruegel · Kiel Institute
      </div>
    </AbsoluteFill>
  );
};
