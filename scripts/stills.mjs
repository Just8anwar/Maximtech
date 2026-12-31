// Draws the still pictures from the 3D scene itself: the opening (shown while 3D loads), and before/after pairs for the simple version.
// npm run stills   (needs `npm run dev -- --port 5199` running and Chrome; CHROME=/path/to/chrome)
import { chromium } from "playwright-core"; import sharp from "sharp"; import fs from "node:fs";
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
fs.mkdirSync("public/stills", { recursive: true });
const only = process.argv.slice(2);
async function take(w, h, dpr, q, jobs) {
  jobs = jobs.filter(j => !only.length || only.some(o => j.name.startsWith(o))); if (!jobs.length) return;
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await p.goto("http://localhost:5199/scripts/lab.html" + q); await p.waitForFunction(() => window.ready === 1, null, { timeout: 240000 });
  for (const j of jobs) {
    const data = await p.evaluate(j => {
      if (j.tint) stage.tint(...j.tint);
      stage.view(j.view ?? null); stage.split(j.half ? j.half : j.before ? 1e5 : null); stage.jump(j.t);
      return stage.renderer.domElement.toDataURL("image/png");
    }, j);
    const img = sharp(Buffer.from(data.split(",")[1], "base64")).resize(j.w ?? w * dpr);
    j.jpg ? await img.jpeg({ quality: 84 }).toFile(`public/stills/${j.name}.jpg`) : await img.webp({ quality: j.q ?? 74 }).toFile(`public/stills/${j.name}.webp`);
    console.log(j.name);
  }
  await p.close();
}
await take(1600, 900, 1, "?", [{ name: "open-wide", t: 0, q: 70 }]);
await take(430, 860, 2, "?low", [{ name: "open-tall", t: 0, q: 66, w: 780 }]);
const soft = [0.95, 0.88, 0.78], pair = (name, t) => [{ name: name + "-after", t }, { name: name + "-before", t, before: 1, tint: soft }];
await take(960, 720, 1, "?centered", [...pair("fans", 1.68), ...pair("gpu", 2.62), ...pair("ram", 3.5), ...pair("cpu", 4.46), ...pair("ssd", 5.6), { name: "windows-after", t: 6.8, view: 6.6 }, { name: "windows-before", t: 6.28, view: 6.6, before: 1, tint: soft }]);
await take(1280, 800, 1, "?centered", [{ name: "pc-after", t: 8.8 }, { name: "pc-before", t: 8.8, before: 1 }]);
await take(1200, 630, 1, "?centered", [{ name: "share", t: 8.8, half: 560, jpg: 1 }]);
await b.close();
