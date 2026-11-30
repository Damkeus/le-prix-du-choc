// Génère dashboard/src/lib/europeMap.ts : contours de l'Europe (Natural Earth 1:50 m, via world-atlas)
// projetés avec la MÊME projection que la scène Three.js du flux du gaz (dashboard/src/lib/geo.ts),
// découpés à la fenêtre visible et simplifiés. Aucun calcul géographique n'est fait dans le navigateur.
// Usage : pnpm map
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf-8"));

// Doit rester identique à dashboard/src/lib/geo.ts
const LAT0 = 50, LON0 = 16, SCALE = 0.026, HALF_H = 0.48, ASPECT = 1.45;
const COS = Math.cos((LAT0 * Math.PI) / 180);
const HALF_W = HALF_H * ASPECT;
const project = ([lon, lat]) => [(lon - LON0) * COS * SCALE, -(lat - LAT0) * SCALE]; // y SVG vers le bas

// Fenêtre de découpe en degrés (un peu plus large que le cadre visible)
const BOX = { lonMin: -28, lonMax: 62, latMin: 27, latMax: 72 };
const EPS = 0.0045; // simplification : on saute les points à moins de EPS (unités de scène)

/** Noms Natural Earth → codes Eurostat des 27 pays de l'UE (Grèce = EL). */
const EU = {
  Austria: "AT", Belgium: "BE", Bulgaria: "BG", Croatia: "HR", Cyprus: "CY", Czechia: "CZ", Denmark: "DK",
  Estonia: "EE", Finland: "FI", France: "FR", Germany: "DE", Greece: "EL", Hungary: "HU", Ireland: "IE",
  Italy: "IT", Latvia: "LV", Lithuania: "LT", Luxembourg: "LU", Malta: "MT", Netherlands: "NL", Poland: "PL",
  Portugal: "PT", Romania: "RO", Slovakia: "SK", Slovenia: "SI", Spain: "ES", Sweden: "SE",
};

/** Découpe Sutherland-Hodgman d'un anneau [lon, lat] par le rectangle BOX. */
function clipRing(ring) {
  const edges = [
    (p) => p[0] >= BOX.lonMin, (p) => p[0] <= BOX.lonMax, (p) => p[1] >= BOX.latMin, (p) => p[1] <= BOX.latMax,
  ];
  const cut = [
    (a, b) => { const t = (BOX.lonMin - a[0]) / (b[0] - a[0]); return [BOX.lonMin, a[1] + t * (b[1] - a[1])]; },
    (a, b) => { const t = (BOX.lonMax - a[0]) / (b[0] - a[0]); return [BOX.lonMax, a[1] + t * (b[1] - a[1])]; },
    (a, b) => { const t = (BOX.latMin - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), BOX.latMin]; },
    (a, b) => { const t = (BOX.latMax - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), BOX.latMax]; },
  ];
  let out = ring;
  for (let e = 0; e < 4 && out.length; e++) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const inCur = edges[e](cur);
      const inPrev = edges[e](prev);
      if (inCur) {
        if (!inPrev) out.push(cut[e](prev, cur));
        out.push(cur);
      } else if (inPrev) out.push(cut[e](prev, cur));
    }
  }
  return out;
}

function ringPath(ring) {
  const pts = [];
  for (const p of clipRing(ring).map(project)) {
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > EPS) pts.push(p);
  }
  if (pts.length < 3) return "";
  return `M${pts.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join("L")}Z`;
}

const countries = feature(topo, topo.objects.countries).features;
const shapes = [];
for (const c of countries) {
  const polys = c.geometry?.type === "Polygon" ? [c.geometry.coordinates] : c.geometry?.type === "MultiPolygon" ? c.geometry.coordinates : [];
  const d = polys.flatMap((poly) => poly.map(ringPath)).filter(Boolean).join("");
  if (d) shapes.push({ code: EU[c.properties.name] ?? null, name: c.properties.name, d });
}
const missing = Object.keys(EU).filter((n) => !shapes.some((s) => s.name === n));
if (missing.length) throw new Error(`Pays de l'UE introuvables dans Natural Earth : ${missing.join(", ")}`);

const body = `// Fichier GÉNÉRÉ par scripts/build_europe_map.mjs (pnpm map) : ne pas modifier à la main.
// Contours Natural Earth 1:50 m (domaine public), projetés comme dashboard/src/lib/geo.ts.
export const EUROPE_VIEWBOX = "${(-HALF_W).toFixed(4)} ${(-HALF_H).toFixed(4)} ${(2 * HALF_W).toFixed(4)} ${(2 * HALF_H).toFixed(4)}";

export interface CountryShape {
  /** Code Eurostat si pays de l'UE-27, sinon null (pays voisin, dessiné en fond). */
  code: string | null;
  name: string;
  d: string;
}

export const EUROPE: CountryShape[] = ${JSON.stringify(shapes)};
`;
writeFileSync(new URL("../dashboard/src/lib/europeMap.ts", import.meta.url), body);
console.log(`ok  ${shapes.length} pays, ${(body.length / 1024).toFixed(0)} Ko`);
