// node scripts/lab.mjs out 1280x800 0 0.3 ...   draws the bare scene at the given times
import { chromium } from "playwright-core";
const [out, size, ...times] = process.argv.slice(2), [width, height] = size.split("x").map(Number);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
p.on("console", m => { const t = m.text(); if (!/GPU stall|vite/.test(t)) console.log(t.slice(0, 900)); }); p.on("pageerror", e => console.log(e.message));
await p.goto("http://localhost:5199/scripts/lab.html" + (width < 600 ? "?low" : "")); await p.waitForFunction(() => window.ready, null, { timeout: 180000 });
console.log("build ms", await p.evaluate(() => window.took), await p.evaluate(() => { stage.jump(0); return JSON.stringify(stage.renderer.info.render); }));
for (const t of times) {
  const data = await p.evaluate(t => { stage.jump(+t); return stage.renderer.domElement.toDataURL("image/jpeg", 0.92); }, t);
  (await import("node:fs")).writeFileSync(`${out}-${t}.jpg`, Buffer.from(data.split(",")[1], "base64"));
}
await b.close();
