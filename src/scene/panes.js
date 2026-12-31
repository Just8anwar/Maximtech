// The software chapter: a cluttered desktop as real sheets of glass that can be moved out of the way.
import { Group, Mesh, MeshStandardMaterial } from "three";
import { Builder, plate, rectShape } from "./geo.js";
import { label } from "./textures.js";
import { dress, newDirt } from "./materials.js";

const F = "Archivo, sans-serif";
const round = (p, x, y, w, h, r) => { p.beginPath(); p.roundRect(x, y, w, h, r); };
const text = (p, s, x, y, size, color, weight = 500) => { p.font = `${weight} ${size}px ${F}`; p.fillStyle = color; p.fillText(s, x, y); };
const toggle = (p, x, y, on) => { round(p, x, y, 78, 40, 20); p.fillStyle = on ? "#f2ab27" : "#59646a"; p.fill(); p.beginPath(); p.arc(x + (on ? 57 : 21), y + 20, 14, 0, 7); p.fillStyle = on ? "#15191b" : "#c9d1d5"; p.fill(); };

function desk(clean) {
  return label(1280, 800, p => {
    const g = p.createLinearGradient(0, 0, 1280, 800);
    clean ? (g.addColorStop(0, "#5d6b72"), g.addColorStop(1, "#29333a")) : (g.addColorStop(0, "#5a5146"), g.addColorStop(1, "#2a251f"));
    p.fillStyle = g; p.fillRect(0, 0, 1280, 800);
    p.fillStyle = clean ? "#161c20" : "#171411"; p.fillRect(0, 736, 1280, 64);
    const tints = clean ? ["#c9d1d5"] : ["#b8a78c", "#8d7a5f", "#a35d41", "#6d7a6c", "#8a8f94", "#c49a4a"];
    const icon = (x, y, i) => { round(p, x, y, 46, 46, 9); p.fillStyle = tints[i % tints.length]; p.fill(); p.fillStyle = "rgba(255,255,255,.4)"; p.fillRect(x - 6, y + 56, 58, 5); };
    if (clean) {
      for (let i = 0; i < 3; i++) icon(44, 40 + i * 96, i);
      for (let i = 0; i < 4; i++) { round(p, 530 + i * 58, 748, 40, 40, 8); p.fillStyle = i ? "#4a565d" : "#f2ab27"; p.fill(); }
      round(p, 300, 96, 680, 540, 14); p.fillStyle = "#1d2529"; p.fill();
      text(p, "Startup apps", 344, 170, 44, "#f1f4f5", 700);
      [["Mouse software", true], ["Voice chat", true], ["Game launcher", false], ["Updater", false], ["PC booster", false]].forEach(([n, on], i) => {
        const y = 206 + i * 82; p.fillStyle = "#2b353a"; p.fillRect(344, y, 592, 2); text(p, n, 344, y + 52, 31, on ? "#f1f4f5" : "#93a0a6"); toggle(p, 858, y + 21, on);
      });
      text(p, "21:07", 1180, 778, 27, "#dfe5e7");
    } else {
      for (let i = 0; i < 11; i++) for (let k = 0; k < 6; k++) if ((i * 5 + k * 3) % 7) icon(36 + i * 112 + ((k * 7) % 5), 28 + k * 116 + ((i * 11) % 9), i * 3 + k);
      for (let i = 0; i < 17; i++) { round(p, 40 + i * 62, 750, 38, 38, 8); p.fillStyle = tints[(i * 5) % tints.length]; p.fill(); }
      text(p, "21:07", 1180, 778, 27, "#dfd6c8");
    }
  });
}
const pop = (title, line, buttons, tone = "#e9e3d8", bar = "#4a4136") => label(640, 400, (p, w, h) => {
  p.fillStyle = tone; p.fillRect(0, 0, w, h); p.fillStyle = bar; p.fillRect(0, 0, w, 66);
  text(p, title, 26, 45, 29, "#f4efe6", 650); p.strokeStyle = "#f4efe6"; p.lineWidth = 4; p.beginPath(); p.moveTo(588, 22); p.lineTo(610, 44); p.moveTo(610, 22); p.lineTo(588, 44); p.stroke();
  line.forEach((s, i) => text(p, s, 34, 142 + i * 50, i ? 31 : 39, i ? "#5c5347" : "#201c17", i ? 500 : 700));
  buttons.forEach((b, i) => { round(p, 34 + i * 250, 304, 226, 62, 8); p.fillStyle = i ? "#cfc6b7" : bar; p.fill(); text(p, b, 58 + i * 250, 346, 28, i ? "#201c17" : "#f4efe6", 600); });
});
const rate = hz => label(640, 400, (p, w, h) => {
  p.fillStyle = "#1d2529"; p.fillRect(0, 0, w, h); text(p, "Refresh rate", 44, 86, 36, "#a9b5ba", 600);
  text(p, String(hz), 36, 292, 218, hz > 60 ? "#f2ab27" : "#8b8478", 750); text(p, "Hz", hz > 60 ? 452 : 322, 292, 74, "#f1f4f5", 650);
  p.fillStyle = "#39454b"; p.fillRect(44, 336, 552, 10); p.fillStyle = "#f2ab27"; p.fillRect(44, 336, hz > 60 ? 552 : 200, 10);
});

export function buildPanes(mats, dirt) {
  const g = new Group();
  const pane = (w, h, faces, z = 0) => {
    const o = new Group(), b = new Builder();
    b.add(plate(rectShape(w + 0.03, h + 0.03, 0.045), 0.03, 0.008, 6, 2), "dark"); o.add(b.build(mats, "pane"));
    const list = faces.map((map, i) => {
      const s = plate(rectShape(w, h, 0.036), 0.001, 0, 8), uv = s.attributes.uv, pos = s.attributes.position;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / w + 0.5, pos.getY(k) / h + 0.5);
      const m = dress(new MeshStandardMaterial({ map, roughness: 0.28, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, transparent: true }), dirt);
      const f = new Mesh(s, m); f.position.z = 0.017 + i * 0.002; o.add(f); return m;
    });
    o.userData.faces = list; o.position.z = z; g.add(o); return o;
  };
  const main = pane(2.5, 1.5625, [desk(false), desk(true)]);
  const junk = [
    [pop("Update", ["Restart now?", "14 updates are waiting"], ["Restart", "Later"]), -0.82, 0.42, 0.24, 0.05, [-3.2, 1.2, 1]],
    [pop("PC Booster", ["1,482 problems!", "Pay to fix them all"], ["Fix now", "Close"], "#f0d9b0", "#8c3f27"), 0.62, 0.36, 0.4, -0.06, [3.4, 0.9, 1.4]],
    [pop("Launcher", ["Starting up", "Checking 63 games"], ["Hide"]), -0.5, -0.36, 0.52, 0.04, [-3, -1.6, 1.2]],
    [pop("RAM Cleaner", ["Cleaned 312 MB", "Again. And again."], ["Clean", "Close"], "#e3e6dc", "#4d6a55"), 0.86, -0.3, 0.66, 0.07, [3.3, -1.3, 0.9]],
    [pop("Voice chat", ["Loading", "Please wait"], ["Cancel"]), 0.05, 0.08, 0.8, -0.03, [0.4, 2.6, 1.6]],
    [pop("Trial over", ["Trial ends today", "Keep your toolbar?"], ["Keep", "Remove"], "#ece4d6", "#6b5236"), -1.1, -0.02, 0.94, 0.09, [-3.6, 0.1, 1.6]],
  ].map(([map, x, y, z, r, off]) => { const o = pane(0.98, 0.6125, [map], z); o.position.set(x, y, z); o.rotation.z = r; o.userData.home = [x, y, z, r]; o.userData.off = off; return o; });
  const hz = pane(0.8, 0.5, [rate(60), rate(144)], 0.3); hz.position.set(0.86, -0.62, 0.34);
  g.userData = { main, junk, hz };
  return g;
}
export { newDirt };
