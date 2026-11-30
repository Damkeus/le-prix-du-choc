// Rend les figures du dossier jury avec Chrome sans interface, piloté par le protocole DevTools (aucune dépendance).
// Usage : node scripts/render_jury_figures.mjs
//   docs/jury/src/architecture.html  ->  docs/jury/architecture.png   (1600 × 900)
// Le modèle de données (docs/uml.pdf) est rendu à part avec pdftoppm : voir le README.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9334;
const FIGURES = [{ src: "docs/jury/src/architecture.html", out: "docs/jury/architecture.png", width: 1600, height: 900 }];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      await sleep(200);
    }
  }
  throw new Error("Chrome ne répond pas sur le port de débogage");
}

const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "fig-"))}`, "about:blank"], { stdio: "ignore" });
try {
  const ws = new WebSocket(await connect());
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  });
  const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable");
  for (const fig of FIGURES) {
    await send("Emulation.setDeviceMetricsOverride", { width: fig.width, height: fig.height, deviceScaleFactor: 2, mobile: false });
    await send("Page.navigate", { url: `file://${join(ROOT, fig.src)}` });
    await sleep(2500); // polices Google Fonts
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: fig.width, height: fig.height, scale: 1 } });
    writeFileSync(join(ROOT, fig.out), Buffer.from(shot.data, "base64"));
    console.log(`ok  ${fig.out}`);
  }
  ws.close();
} finally {
  chrome.kill();
}
