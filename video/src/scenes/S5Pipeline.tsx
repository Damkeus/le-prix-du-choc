import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BR, FONT } from "../brand/prixduchoc";
import { Eyebrow } from "../kit/Eyebrow";
import { EASE, rgba, span } from "../lib/anim";
import { DATA } from "../lib/data";

const NODES = [
  { title: "Sources", sub: `${Object.keys(DATA.meta.sources).length} familles` },
  { title: "Python", sub: "extraction" },
  { title: "dbt · DuckDB", sub: "modèle UML testé" },
  { title: "Contrat JSON", sub: "parité Py ↔ TS" },
  { title: "Dashboard", sub: "+ simulateur" },
];
const NODE_W = 290;
const GAP = 60;

/** 15-18 s : le sérieux du pipeline, des sources publiques au dashboard. */
export const S5Pipeline: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 64 }}>
      <Eyebrow at={0}>Un pipeline versionné et testé</Eyebrow>
      <div style={{ display: "flex", alignItems: "center" }}>
        {NODES.map((n, i) => {
          const t = span(f, 6 + i * 9, 26 + i * 9, EASE.outBack);
          const link = span(f, 14 + i * 9, 26 + i * 9, EASE.outCubic);
          const last = i === NODES.length - 1;
          return (
            <React.Fragment key={n.title}>
              <div style={{
                width: NODE_W, padding: "28px 22px", borderRadius: 22, textAlign: "center", opacity: t,
                transform: `scale(${0.85 + 0.15 * t})`,
                background: last ? `linear-gradient(135deg, ${rgba(BR.ember, 0.16)}, ${rgba(BR.ember, 0.04)})` : rgba("#ffffff", 0.03),
                border: `1px solid ${last ? rgba(BR.ember, 0.5) : rgba("#ffffff", 0.08)}`,
              }}>
                <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: 32, color: last ? BR.emberPale : BR.ink }}>{n.title}</div>
                <div style={{ marginTop: 8, fontFamily: FONT.mono, fontSize: 20, color: BR.dim }}>{n.sub}</div>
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
      <div style={{ opacity: span(f, 50, 66), fontFamily: FONT.mono, fontSize: 22, color: BR.muted }}>
        Eurostat · Banque mondiale · BCE · INSEE · Ember · Bruegel · Kiel Institute
      </div>
    </AbsoluteFill>
  );
};
