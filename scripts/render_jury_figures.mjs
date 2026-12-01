// Rend les figures du dossier jury avec Chrome sans interface, piloté par le protocole DevTools (aucune dépendance).
// Usage : node scripts/render_jury_figures.mjs
//   docs/jury/src/architecture.html  ->  docs/jury/architecture.png   (1600 × 900)
// Le diagramme du modèle de données est rendu à part : node scripts/render_uml.mjs (pnpm uml).
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { sleep, withChrome } from "./_cdp.mjs";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const FIGURES = [{ src: "docs/jury/src/architecture.html", out: "docs/jury/architecture.png", width: 1600, height: 900 }];

await withChrome(9334, async (send) => {
  for (const fig of FIGURES) {
    await send("Emulation.setDeviceMetricsOverride", { width: fig.width, height: fig.height, deviceScaleFactor: 2, mobile: false });
    await send("Page.navigate", { url: `file://${join(ROOT, fig.src)}` });
    await sleep(2500); // polices Google Fonts
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: fig.width, height: fig.height, scale: 1 } });
    writeFileSync(join(ROOT, fig.out), Buffer.from(shot.data, "base64"));
    console.log(`ok  ${fig.out}`);
  }
});
