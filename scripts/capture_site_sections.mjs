// Capture chaque chapitre du site, et chaque carte d'algorithme de « Sous le capot », en PNG pour le guide de présentation.
// Le site est servi en local depuis le build (vite preview), avec prefers-reduced-motion : chaque chapitre
// s'affiche alors dans son état final, sans scrollytelling épinglé : des captures stables d'une exécution à l'autre.
// Usage : pnpm --dir dashboard build && pnpm captures   (ou CAPTURE_URL=https://… pnpm captures)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { sleep, withChrome } from "./_cdp.mjs";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const OUT = join(ROOT, "docs/jury/guide");
const PORT = 4317;
const WIDTH = 1440;
const MAX_HEIGHT = 1700; // au-delà, la capture est coupée (sections très longues)

// Mêmes ids que dashboard/src/lib/story.ts (CHAPTERS)
const SECTIONS = [
  "intro", "dependance", "choc", "transmission", "contributions", "nuage", "aides",
  "profils", "contexte", "simulateur", "methode", "coulisses",
];

const server = process.env.CAPTURE_URL
  ? null
  : spawn("pnpm", ["--dir", join(ROOT, "dashboard"), "exec", "vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore" });
const BASE = process.env.CAPTURE_URL ?? `http://localhost:${PORT}/`;

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      /* pas encore prêt */
    }
    await sleep(200);
  }
  throw new Error(`Le site ne répond pas sur ${BASE}`);
}

mkdirSync(OUT, { recursive: true });
try {
  await waitForServer();
  await withChrome(9336, async (send) => {
    const evaluate = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    /** Capture le rectangle (coordonnées de page) d'un élément trouvé par une expression JS. */
    const shoot = async (selectorExpr, file, pad = 0) => {
      const box = await evaluate(`(async () => {
        const el = ${selectorExpr};
        if (!el) return null;
        el.scrollIntoView({ block: "start" });
        await new Promise((r) => setTimeout(r, 1600));
        const r = el.getBoundingClientRect();
        return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
      })()`);
      if (!box) throw new Error(`Élément introuvable pour ${file}`);
      const clip = {
        x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad),
        width: Math.min(WIDTH, box.w + 2 * pad), height: Math.min(MAX_HEIGHT, box.h + 2 * pad), scale: 1,
      };
      const shot = await send("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: true });
      writeFileSync(join(OUT, file), Buffer.from(shot.data, "base64"));
      console.log(`ok  docs/jury/guide/${file} (${Math.round(clip.width)}×${Math.round(clip.height)})`);
    };

    await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await send("Page.navigate", { url: BASE });
    await sleep(3000); // export JSON + polices
    await evaluate(`new Promise((r) => { const t = setInterval(() => { if (document.getElementById("methode")) { clearInterval(t); r(true); } }, 100); })`);

    for (const id of SECTIONS) {
      await shoot(`document.getElementById(${JSON.stringify(id)})`, `site-${id}.png`, 24);
    }
    // « Sous le capot » est chargé à la demande : on attend ses cartes, puis on les prend une par une
    await evaluate(`new Promise((r) => { const t = setInterval(() => { if (document.querySelectorAll("#coulisses ul > li h4").length >= 11) { clearInterval(t); r(true); } }, 100); })`);
    const count = await evaluate(`document.querySelectorAll("#coulisses ul > li h4").length`);
    for (let i = 0; i < count; i++) {
      await shoot(`document.querySelectorAll("#coulisses ul > li h4")[${i}].closest("li")`, `algo-${String(i + 1).padStart(2, "0")}.png`, 8);
    }
    await shoot(`[...document.querySelectorAll("#coulisses h4")].find((h) => h.textContent.includes("Écartés")).parentElement`, "algo-ecartes.png", 8);
  });
} finally {
  server?.kill();
}
