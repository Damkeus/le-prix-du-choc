// Rend le diagramme entité-association du modèle de données à partir de SA source de vérité :
// le bloc ```mermaid de docs/modele_donnees.md (le même que GitHub affiche).
// Sorties :
//   dashboard/public/uml.svg     SVG autonome aux couleurs du site (lien « UML complet » de la section Méthode)
//   docs/jury/modele_donnees.png capture 2x pour le dossier jury
// Usage : pnpm uml   (Chrome sans interface + mermaid local, aucun appel réseau)
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { sleep, withChrome } from "./_cdp.mjs";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const SOURCE = join(ROOT, "docs/modele_donnees.md");
const SVG_OUT = join(ROOT, "dashboard/public/uml.svg");
const PNG_OUT = join(ROOT, "docs/jury/modele_donnees.png");
const MERMAID = join(ROOT, "node_modules/mermaid/dist/mermaid.min.js");

// Mêmes valeurs que les jetons de dashboard/src/index.css
const C = { night: "#08080f", surface: "#0f0f22", row: "#14142b", line: "#2a2d52", ink: "#ece8f4", dim: "#9d99b6", ember: "#f4a259" };

const blocks = [...readFileSync(SOURCE, "utf-8").matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => m[1]);
if (blocks.length !== 1) throw new Error(`${SOURCE} doit contenir exactement un bloc mermaid (trouvé : ${blocks.length})`);
const diagram = blocks[0];

const config = {
  startOnLoad: false,
  theme: "base",
  htmlLabels: false, // texte SVG pur : le fichier s'ouvre seul, sans foreignObject
  fontFamily: "ui-sans-serif, -apple-system, 'Segoe UI', Roboto, sans-serif",
  er: { layoutDirection: "TB", useMaxWidth: false, curve: "basis" },
  themeVariables: {
    background: C.night,
    primaryColor: C.surface,
    primaryTextColor: C.ink,
    primaryBorderColor: C.ember,
    lineColor: C.dim,
    textColor: C.ink,
    rowOdd: C.row, // mermaid ≥ 11 (nouveau moteur ER)
    rowEven: C.surface,
    attributeBackgroundColorOdd: C.row, // anciens moteurs
    attributeBackgroundColorEven: C.surface,
    fontSize: "14px",
  },
};

const dir = mkdtempSync(join(tmpdir(), "uml-"));
const page = join(dir, "uml.html");
writeFileSync(
  page,
  `<!doctype html><meta charset="utf-8"><body style="margin:0;overflow:hidden;background:${C.night}"><div id="out"></div>
<script src="file://${MERMAID}"></script>`,
);

await withChrome(9335, async (send) => {
  await send("Page.navigate", { url: `file://${page}` });
  await sleep(800);
  const js = `(async () => {
    mermaid.initialize(${JSON.stringify(config)});
    const { svg } = await mermaid.render("uml", ${JSON.stringify(diagram)});
    document.getElementById("out").innerHTML = svg;
    const el = document.querySelector("#out svg");
    const box = el.getBoundingClientRect();
    return { svg, width: Math.ceil(box.width), height: Math.ceil(box.height) };
  })()`;
  const res = await send("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error(`mermaid : ${res.exceptionDetails.exception?.description ?? res.exceptionDetails.text}`);
  const { svg, width, height } = res.result.value;

  // SVG autonome : fond nuit, largeur fluide dans l'onglet, titre accessible
  const standalone = svg
    .replace(/<svg([^>]*?)\s(?:style|height)="[^"]*"/g, "<svg$1")
    .replace(/<svg([^>]*?)\swidth="[^"]*"/, `<svg$1 width="100%" style="background-color:${C.night}"`)
    .replace(/(<svg[^>]*>)/, "$1<title>Le prix du choc · modèle de données (schéma en étoile : 4 dimensions, 9 faits)</title>");
  writeFileSync(SVG_OUT, `<?xml version="1.0" encoding="UTF-8"?>\n${standalone}\n`);
  console.log(`ok  dashboard/public/uml.svg (${(standalone.length / 1024).toFixed(0)} Ko, ${width}×${height})`);

  const pad = 32;
  await send("Emulation.setDeviceMetricsOverride", { width: width + 2 * pad, height: height + 2 * pad, deviceScaleFactor: 2, mobile: false });
  await send("Runtime.evaluate", { expression: `document.getElementById("out").style.padding = "${pad}px"` });
  await sleep(200);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: width + 2 * pad, height: height + 2 * pad, scale: 1 },
  });
  writeFileSync(PNG_OUT, Buffer.from(shot.data, "base64"));
  console.log("ok  docs/jury/modele_donnees.png");
});
