// Records the README animation from the real page. Needs the dev server on port 5199, Chrome and ffmpeg.
import { chromium } from "playwright-core"; import fs from "node:fs"; import { execSync } from "node:child_process";
const dir = process.argv[2] ?? "/tmp/maximtech-gif"; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const p = await b.newPage({ viewport: { width: 1120, height: 700 } });
await p.goto("http://localhost:5199/?high"); await p.waitForFunction(() => document.documentElement.classList.contains("ready"), null, { timeout: 180000 });
await p.evaluate(() => { const go = __stage.start; __stage.stop(); __stage.start = () => {}; });
const ACTS = [170, 290, 290, 290, 290, 290, 290, 150, 200];
// time stops at the moments worth seeing and runs quickly in between
const path = [[0, 5], [0.95, 13], [1.3, 5], [1.62, 9], [2.35, 9], [2.76, 9], [3.4, 6], [4.4, 9], [4.75, 5], [5.66, 7], [6.3, 6], [6.75, 9], [7.2, 6], [7.95, 10], [8.3, 6], [8.76, 14], [8.9, 8]];
let n = 0, at = 0;
for (const [t, k] of path) { for (let i = 1; i <= k; i++) {
  const T = at + (t - at) * (i / k);
  await p.evaluate(([T, ACTS]) => { const vh = document.querySelector(".pin").offsetHeight; let y = 0; ACTS.forEach((a, i) => { y += a * Math.min(1, Math.max(0, T - i)); }); scrollTo({ top: y / 100 * vh, behavior: "instant" }); __stage.jump(T); __stage.onframe && 0; }, [T, ACTS]);
  await p.evaluate(T => { __stage.state.T = T; window.__paint(T); __stage.jump(T); }, T);
  await p.screenshot({ path: `${dir}/${String(n++).padStart(3, "0")}.png` });
} at = t; }
await b.close();
fs.mkdirSync("docs", { recursive: true });
execSync(`ffmpeg -y -loglevel error -framerate 11 -i ${dir}/%03d.png -vf "fps=6,scale=600:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle" docs/maximtech.gif`);
console.log(n, "frames", (fs.statSync("docs/maximtech.gif").size / 1e6).toFixed(1), "MB");
