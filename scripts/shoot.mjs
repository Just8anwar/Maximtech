// node scripts/shoot.mjs <folder> <390x844|1440x900> <url> <T,T,...>   real page, real scroll positions
import { chromium } from "playwright-core"; import fs from "node:fs";
const [dir, size, url, list] = process.argv.slice(2), [width, height] = size.split("x").map(Number), phone = width < 600;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone }); const p = await c.newPage();
p.on("console", m => { const t = m.text(); if (!/GPU stall|vite|parallel_shader/.test(t)) console.log(t.slice(0, 600)); }); p.on("pageerror", e => console.log("ERR", e.message));
await p.goto(url); await p.waitForFunction(() => document.documentElement.classList.contains("ready"), null, { timeout: 180000 });
fs.mkdirSync(dir, { recursive: true });
const ACTS = [170, 290, 290, 290, 290, 290, 290, 150, 200];
for (const t of list.split(",")) {
  await p.evaluate(([t, ACTS]) => {
    const vh = document.querySelector(".pin").offsetHeight, top = document.querySelector(".story").offsetTop;
    let y = 0; if (String(t).startsWith("+")) y = document.querySelector(".sheet").offsetTop + parseFloat(t) * innerHeight; else { ACTS.forEach((a, i) => { y += a * Math.min(1, Math.max(0, t - i)); }); y = top + y / 100 * vh; }
    scrollTo({ top: y, behavior: "instant" });
  }, [t, ACTS]);
  await p.waitForTimeout(120);
  if (!t.startsWith("+")) await p.evaluate(t => { __stage.jump(t); __stage.seek(t); }, +t);
  await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${t.replace("+", "z")}.png`, timeout: 120000 });
}
await b.close();
