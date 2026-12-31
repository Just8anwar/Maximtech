// behaves like a visitor: wheel, tap, drag, keyboard, slider, no WebGL
import { chromium } from "playwright-core";
const url = process.argv[2], args = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], exe = "/usr/bin/google-chrome";
let b = await chromium.launch({ executablePath: exe, args });
const errors = [], watch = p => { p.on("pageerror", e => errors.push(e.message)); p.on("console", m => m.type() === "error" && errors.push(m.text())); };
const ready = p => p.waitForFunction(() => document.documentElement.classList.contains("ready"), null, { timeout: 120000 });
const T = p => p.evaluate(() => +__stage.state.want.toFixed(2));
{ const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); watch(p); await p.goto(url);
  console.log("buttons before 3D:", await p.locator(".open .btn").count(), "ready yet:", await p.evaluate(() => !!window.__stage)); await ready(p);
  await p.mouse.move(700, 400); for (let i = 0; i < 6; i++) await p.mouse.wheel(0, 300); await p.waitForTimeout(500); console.log("wheel ->", await T(p));
  await p.mouse.wheel(0, -5000); await p.waitForFunction(() => scrollY < 5 && __stage.state.T < 0.05, null, { timeout: 60000 }); console.log("back ->", await T(p));
  await p.waitForTimeout(2500);
  const at = await p.evaluate(() => { for (let y = 150; y < 560; y += 12) for (let x = 480; x < 940; x += 12) { const q = __stage.pick(x, y); if (q?.chapter === "gpu") return [x + 6, y + 4]; } });
  await p.mouse.move(...at); await p.waitForTimeout(300); console.log("hover tip:", await p.locator(".tip").textContent(), at);
  await p.mouse.click(...at); await p.waitForTimeout(2500); console.log("tap GPU ->", await T(p), "nav:", await p.locator(".partnav [aria-current]").textContent());
  await p.waitForFunction(() => Math.abs(__stage.state.T - __stage.state.want) < .001 && __stage.parts.gpu.show > .9, null, { timeout: 60000 }); console.log('settled nav:', await p.locator('.partnav [aria-current]').textContent()); await p.mouse.move(700, 400); await p.mouse.down(); await p.mouse.move(820, 400, { steps: 6 }); console.log("drag spin:", await p.evaluate(() => +__stage.parts.gpu.spin.toFixed(2))); await p.mouse.up();
  await p.evaluate(() => document.querySelector('a[href="#ssd"]').click()); await p.waitForTimeout(500); console.log("nav SSD ->", await T(p));
  await p.locator("#gpu .source").nth(2).focus(); await p.keyboard.press("Tab"); await p.waitForTimeout(500); console.log("Tab into RAM ->", await T(p), await p.evaluate(() => document.activeElement.textContent));
  await p.locator(".sound").click(); await p.waitForTimeout(300); console.log("sound:", await p.locator(".sound").textContent());
  await p.evaluate(() => { scrollTo({ top: document.querySelector(".sheet").offsetTop - innerHeight - 40, behavior: "instant" }); }); await p.waitForTimeout(6000);
  await p.locator(".wipe input").focus(); await p.keyboard.press("Home"); for (let i = 0; i < 5; i++) await p.keyboard.press("PageUp"); await p.waitForTimeout(500);
  console.log("slider:", await p.locator(".wipe input").inputValue(), "line at", await p.evaluate(() => document.querySelector(".wipe").style.getPropertyValue("--x")), "T", await T(p));
  await p.evaluate(() => document.querySelector("#prices").scrollIntoView()); await p.waitForTimeout(400); console.log("header over sheet:", await p.evaluate(() => document.querySelector(".bar").className));
  await p.close(); }
await b.close();
b = await chromium.launch({ executablePath: exe, args: ["--no-sandbox", "--disable-gpu", "--disable-3d-apis"] });
{ const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); await p.goto(url); await p.waitForTimeout(3000); console.log("no WebGL:", await p.evaluate(() => document.documentElement.className), "pictures:", await p.locator(".compare:visible").count()); }
await b.close(); console.log("errors:", errors);
