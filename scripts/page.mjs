// full-length pictures of the lower half and of the simple version
import { chromium } from "playwright-core";
const [dir, base] = process.argv.slice(2), b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [n, w, h] of [["d", 1440, 900], ["m", 390, 844]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600, reducedMotion: "reduce" }), p = await c.newPage(); p.on("pageerror", e => console.log(e.message));
  p.on("response", r => r.status() > 399 && console.log(r.status(), r.url()));
  await p.goto(base); await p.waitForTimeout(500);
  console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), "class", await p.evaluate(() => document.documentElement.className));
  await p.locator(".sheet").screenshot({ path: `${dir}/sheet-${n}.png` });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
  await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/simple-${n}.png`, fullPage: true });
}
await b.close();
