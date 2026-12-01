// Pilote un Chrome sans interface par le protocole DevTools (aucune dépendance npm).
// Utilisé par render_jury_figures.mjs et render_uml.mjs.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pageSocket(port) {
  for (let i = 0; i < 50; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      await sleep(200);
    }
  }
  throw new Error("Chrome ne répond pas sur le port de débogage");
}

/**
 * Lance Chrome, ouvre une session CDP et passe `send(method, params)` au callback ; ferme tout à la fin.
 * @param {number} port
 * @param {(send: (method: string, params?: object) => Promise<any>) => Promise<void>} run
 */
export async function withChrome(port, run) {
  const chrome = spawn(
    CHROME,
    ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, "about:blank"],
    { stdio: "ignore" },
  );
  try {
    const ws = new WebSocket(await pageSocket(port));
    await new Promise((r) => ws.addEventListener("open", r));
    let id = 0;
    const pending = new Map();
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) {
        pending.get(m.id)(m);
        pending.delete(m.id);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        pending.set(++id, (m) => (m.error ? reject(new Error(`${method} : ${m.error.message}`)) : resolve(m.result)));
        ws.send(JSON.stringify({ id, method, params }));
      });
    await send("Page.enable");
    await run(send);
    ws.close();
  } finally {
    chrome.kill();
  }
}
