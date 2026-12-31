import { CircleGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3 } from "three";
import { Builder, TAU, blade, box, cyl, hole, lathe, plate, polyShape, rand, rbox, rectShape, slot, tube, v3 } from "./geo.js";
import { label } from "./textures.js";
import { dress, newDirt } from "./materials.js";

const basis = (x, y, z) => new Matrix4().makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z));
const AXIS_X = basis([0, 0, -1], [0, 1, 0], [1, 0, 0]);          // built along Z, points along X
const CARD_FLAT = basis([1, 0, 0], [0, 0, 1], [0, -1, 0]);       // graphics card: fans look down
const CARD_EDGE = basis([0, 1, 0], [0, 0, 1], [1, 0, 0]);        // memory stick: stands on its edge

/* ---------------------------------------------------------------- fan --- */
export function buildFan(mats, detail, tilt = AXIS_X) {
  const g = new Group(), f = new Builder(tilt), R = 0.565;
  const flange = () => {
    const s = rectShape(1.2, 1.2, 0.1); hole(s, 0, 0, R);
    for (const x of [-1, 1]) for (const y of [-1, 1]) hole(s, x * 0.525, y * 0.525, 0.022);
    return plate(s, 0.045, 0.007, detail.curve, 1);
  };
  f.add(flange(), "plastic", { at: [0, 0, 0.1025] }).add(flange(), "plastic", { at: [0, 0, -0.1025] });
  f.add(lathe([[R, -0.1], [R + 0.022, -0.1], [R + 0.022, 0.1], [R, 0.1], [R - 0.004, 0], [R, -0.1]], detail.round), "plastic", { rot: [Math.PI / 2, 0, 0] });
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    f.add(plate(hole(rectShape(0.17, 0.17, 0.05), 0, 0, 0.03), 0.018, 0.005, 8), "rubber", { at: [x * 0.512, y * 0.512, z * 0.128], c: 0xffffff });
    if (z > 0) f.add(cyl(0.032, 0.16, 10), "plastic", { at: [x * 0.525, y * 0.525, 0], rot: [Math.PI / 2, 0, 0] });
  }
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + 0.42;
    f.add(rbox(0.4, 0.045, 0.03, 0.01, 1), "plastic", { at: [Math.cos(a) * 0.38, Math.sin(a) * 0.38, -0.105], rot: [0, 0, a + 0.22] });
  }
  f.add(cyl(0.2, 0.03, 32), "plastic", { at: [0, 0, -0.105], rot: [Math.PI / 2, 0, 0] });
  g.add(f.build(mats, "frame"));

  const r = new Builder(tilt);
  r.add(lathe([[0, 0.092], [0.15, 0.092], [0.186, 0.08], [0.2, 0.052], [0.2, -0.075], [0, -0.075]], detail.round), "plastic", { rot: [Math.PI / 2, 0, 0] });
  r.add(lathe([[0.118, 0.093], [0.132, 0.0965], [0.146, 0.093]], detail.round), "copper", { rot: [Math.PI / 2, 0, 0] });
  const b = blade({ r0: 0.19, r1: 0.548, chord0: 0.62, chord1: 0.5, sweep: -0.5, pitch0: 0.15, pitch1: 0.1, thick: 0.013, rows: detail.blade, cols: 6 });
  for (let i = 0; i < 9; i++) r.add(b, "plastic", { rot: [0, 0, (i / 9) * TAU] });
  const rotor = r.build(mats, "rotor");
  g.add(rotor);
  g.userData.rotor = rotor;
  return g;
}

/* --------------------------------------------------------------- case --- */
export function buildCase(mats, detail) {
  const g = new Group(), b = new Builder();
  const tray = rectShape(4.2, 4.4, 0.05, -0.1, 2.4);
  for (const y of [1.75, 2.55, 3.35, 4.05]) slot(tray, 0.78, y, 0.24, 0.56, 0.1);
  for (const x of [-1.6, -0.9, -0.2]) slot(tray, x, 4.44, 0.42, 0.13, 0.06);
  slot(tray, -1.1, 3.35, 0.95, 0.95, 0.1);
  b.add(plate(tray, 0.03, 0.006), "paint", { at: [0, 0, -0.985] });
  b.add(plate(rectShape(4.4, 4.46, 0.05, 0, 2.4), 0.03, 0.006), "paint", { at: [0, 0, -1.1] });
  for (const y of [1.75, 2.55, 3.35, 4.05]) b.add(plate(slot(rectShape(0.3, 0.62, 0.12), 0, 0, 0.17, 0.48, 0.08), 0.05, 0.012), "rubber", { at: [0.78, y, -0.975] });
  // stand-offs
  for (const x of [-2.02, -0.95, 0.16]) for (const y of [1.35, 2.7, 4.2]) b.add(cyl(0.035, 0.1, 8), "gold", { at: [x, y, -0.92], rot: [Math.PI / 2, 0, 0] });

  const flat = [-Math.PI / 2, 0, 0];
  const roof = rectShape(4.42, 2.2, 0.06);
  for (let i = 0; i < 17; i++) slot(roof, -1.5 + i * 0.17, 0, 0.07, 1.36);
  b.add(plate(roof, 0.05, 0.012), "paint", { at: [0, 4.66, 0], rot: flat });
  b.add(plate(rectShape(4.42, 2.2, 0.06), 0.05, 0.012), "paint", { at: [0, 0.17, 0], rot: flat });

  // rear wall (x is depth of the case here)
  const rear = rectShape(2.16, 4.44, 0.03, 0, 2.41);
  hole(rear, 0.1, 3.55, 0.56); slot(rear, -0.72, 3.55, 0.42, 1.5, 0.02);
  for (let i = 0; i < 6; i++) slot(rear, -0.18, 2.32 - i * 0.2, 1.05, 0.13, 0.02);
  b.add(plate(rear, 0.03, 0.005), "paint", { at: [-2.19, 0, 0], rot: [0, -Math.PI / 2, 0] });
  for (let i = 1; i < 6; i++) b.add(rbox(0.02, 0.15, 1.12, 0.005, 1), "steel", { at: [-2.17, 2.32 - i * 0.2, -0.18] });
  // finger grill of the rear fan
  for (const r of [0.2, 0.32, 0.44]) b.add(lathe([[r, -0.008], [r + 0.02, -0.008], [r + 0.02, 0.008], [r, 0.008], [r, -0.008]], 40), "steel", { at: [-2.2, 3.55, 0.1], rot: [0, 0, Math.PI / 2] });
  for (const a of [0.785, 2.356]) b.add(box(0.016, 1.14, 0.022), "steel", { at: [-2.2, 3.55, 0.1], rot: [a, 0, 0] });

  // front: fan wall inside, louvres outside
  const wall = rectShape(2.1, 4.4, 0.03, 0, 2.41);
  for (const y of FAN_Y) hole(wall, 0, y, 0.565);
  b.add(plate(wall, 0.03, 0.005), "paint", { at: [1.74, 0, 0], rot: [0, -Math.PI / 2, 0] });
  const louvre = detail.high ? 34 : 22, step = 4.0 / louvre;
  for (let i = 0; i <= louvre; i++) b.add(rbox(0.16, 0.035, 1.98, 0.012, 1), "dark", { at: [2.17, 0.42 + i * step, 0], rot: [0, 0, 0.42], c: 0xb9bcbe });
  for (const z of [-1, 1]) b.add(rbox(0.46, 4.52, 0.11, 0.045, 3), "dark", { at: [2.04, 2.42, z * 1.045] });
  for (const y of [0.2, 4.63]) b.add(rbox(0.46, 0.11, 2.2, 0.045, 3), "dark", { at: [2.04, y, 0] });
  // roof ports and power button
  b.add(cyl(0.085, 0.03, 32), "alu", { at: [2.02, 4.695, 0.72] });
  for (const z of [0.42, 0.22]) b.add(rbox(0.05, 0.012, 0.13, 0.004, 1), "chip", { at: [2.02, 4.69, z] });
  b.add(cyl(0.024, 0.012, 16), "chip", { at: [2.02, 4.69, 0.05] });
  // rails around the opening
  b.add(rbox(4.4, 0.07, 0.07, 0.02), "paint", { at: [0, 4.6, 1.045] }).add(rbox(4.4, 0.07, 0.07, 0.02), "paint", { at: [0, 0.23, 1.045] });
  b.add(rbox(0.07, 4.4, 0.07, 0.02), "paint", { at: [-2.16, 2.4, 1.045] });
  // feet
  for (const x of [-1.75, 1.75]) for (const z of [-0.8, 0.8]) b.add(rbox(0.5, 0.15, 0.3, 0.05), "rubber", { at: [x, 0.075, z] });

  // power supply shroud
  const front = rectShape(3.5, 0.92, 0.02);
  for (let i = 0; i < 9; i++) slot(front, -1.3 + i * 0.13, -0.02, 0.055, 0.5);
  b.add(plate(front, 0.03, 0.008), "paint", { at: [-0.42, 0.68, 0.98] });
  const top = rectShape(3.5, 1.94, 0.02);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) slot(top, -1.2 + i * 0.28, -0.45 + k * 0.3, 0.2, 0.07);
  slot(top, 1.05, 0.55, 0.5, 0.2, 0.08);
  b.add(plate(top, 0.03, 0.008), "paint", { at: [-0.42, 1.14, 0], rot: flat });
  b.add(rbox(3.48, 0.03, 0.03, 0.012), "paint", { at: [-0.42, 1.14, 0.975] });
  g.add(b.build(mats, "case"));

  // the light that comes on at the end: a warm line along the roof, one in the front edge, a ring at the button
  const l = new Builder();
  l.add(rbox(3.7, 0.03, 0.05, 0.01, 1), "light", { at: [-0.25, 4.6, 0.93] });
  l.add(rbox(0.02, 3.9, 0.02, 0.008, 1), "light", { at: [1.79, 2.42, 1.085] });
  l.add(lathe([[0.095, 0], [0.108, 0.004], [0.108, -0.01], [0.095, -0.01]], 32), "light", { at: [2.02, 4.694, 0.72] });
  g.add(l.build(mats, "lights"));
  return g;
}
export const FAN_Y = [0.98, 2.22, 3.46];

export function buildDoor(mats) {
  const g = new Group(), b = new Builder(), w = 4.0, h = 4.4;
  b.add(plate(rectShape(w, h, 0.05, w / 2, 0), 0.045, 0.01, 6, 2), "glass");
  const ring = rectShape(w - 0.02, h - 0.02, 0.05, w / 2, 0); slot(ring, w / 2, 0, w - 0.3, h - 0.3, 0.05);
  b.add(plate(ring, 0.006, 0.001, 6), "paint", { at: [0, 0, -0.027], c: 0x8a8a8a });
  b.add(rbox(0.05, 0.7, 0.09, 0.015), "dark", { at: [w - 0.05, 0, 0.035] });
  for (const y of [-1.7, 1.7]) b.add(cyl(0.05, 0.3, 16), "dark", { at: [0, y, -0.02] });
  g.add(b.build(mats, "door"));
  return g;
}

/* -------------------------------------------------------- motherboard --- */
export function buildBoard(mats, detail) {
  const b = new Builder(), r = rand(5), z = -0.872;
  const pcb = rectShape(2.44, 3.05, 0.03, -0.95, 2.78);
  for (const x of [-2.02, -0.95, 0.16]) for (const y of [1.35, 2.7, 4.2]) hole(pcb, x, y, 0.03);
  b.add(plate(pcb, 0.024, 0.003), "pcb", { at: [0, 0, z - 0.012] });
  const on = (geo, m, x, y, h = 0, o = {}) => b.add(geo, m, { at: [x, y, z + h], ...o });
  // socket
  on(plate(slot(rectShape(0.68, 0.74, 0.05), 0, 0, 0.47, 0.47, 0.03), 0.05, 0.01), "steel", -1.1, 3.35, 0.03);
  on(plate(rectShape(0.46, 0.46, 0.02), 0.02, 0.003), "chip", -1.1, 3.35, 0.012);
  if (detail.high) for (let i = 0; i < 15; i++) for (let k = 0; k < 15; k++) if (Math.abs(i - 7) > 2 || Math.abs(k - 7) > 2) on(box(0.013, 0.013, 0.006), "gold", -1.1 - 0.196 + i * 0.028, 3.35 - 0.196 + k * 0.028, 0.025);
  b.add(tube([v3(-0.74, 3.68, z + 0.05), v3(-0.72, 3.4, z + 0.06), v3(-0.72, 3.02, z + 0.05), v3(-0.66, 2.99, z + 0.05)], 0.011, 16, 6), "steel");
  // voltage regulators and their heatsinks
  const sink = (x, y, w, h, n, alongX) => {
    on(rbox(w, h, 0.1, 0.02), "dark", x, y, 0.09);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5); on(rbox(alongX ? w / n * 0.62 : w, alongX ? h : h / n * 0.62, 0.22, 0.01, 1), "dark", x + (alongX ? t * w : 0), y + (alongX ? 0 : t * h), 0.24); }
  };
  sink(-1.78, 3.32, 0.24, 1.2, 9, false); sink(-1.08, 4.1, 0.98, 0.22, 8, true);
  on(rbox(0.26, 1.62, 0.44, 0.04), "plastic", -2.03, 3.5, 0.23);
  on(rbox(0.012, 1.2, 0.012, 0.004, 1), "copper", -1.96, 3.5, 0.455);
  for (let i = 0; i < 8; i++) on(rbox(0.11, 0.115, 0.1, 0.02, 1), "chip", -1.57, 2.86 + i * 0.137, 0.05);
  for (let i = 0; i < 6; i++) on(rbox(0.115, 0.11, 0.1, 0.02, 1), "chip", -1.42 + i * 0.137, 3.88, 0.05);
  const cap = (x, y) => { on(cyl(0.036, 0.12, 14), "chip", x, y, 0.06, { rot: [Math.PI / 2, 0, 0] }); on(cyl(0.032, 0.004, 14), "alu", x, y, 0.122, { rot: [Math.PI / 2, 0, 0] }); };
  for (let i = 0; i < 9; i++) cap(-1.45 + i * 0.085, 2.9);
  for (let i = 0; i < 5; i++) cap(-0.62, 2.0 - i * 0.1);
  for (let i = 0; i < 5; i++) cap(-1.98 + i * 0.095, 1.42);
  // memory slots
  for (let i = 0; i < 4; i++) {
    const x = -0.42 + i * 0.14;
    on(rbox(0.068, 1.5, 0.075, 0.012, 1), "chip", x, 3.4, 0.04);
    for (const s of [-1, 1]) on(rbox(0.06, 0.09, 0.16, 0.015, 1), "plastic", x, 3.4 + s * 0.765, 0.075, { c: 0xffffff });
  }
  // expansion slots, drive slot, chipset, battery, plugs
  for (const y of [2.32, 1.62]) { on(rbox(0.95, 0.085, 0.11, 0.014, 1), "chip", -1.3, y, 0.055); on(rbox(1.02, 0.1, 0.05, 0.01, 1), "steel", -1.3, y, 0.02); }
  on(rbox(0.07, 0.26, 0.06, 0.01, 1), "chip", -1.5, 2.64, 0.03);
  const chip = polyShape([[-0.33, -0.26], [0.22, -0.33], [0.33, -0.2], [0.33, 0.33], [-0.2, 0.33], [-0.33, 0.2]]);
  on(plate(chip, 0.11, 0.02), "dark", -0.16, 1.72, 0.06);
  on(rbox(0.4, 0.012, 0.01, 0.004, 1), "copper", -0.16, 1.62, 0.118, { rot: [0, 0, 0.62] });
  on(cyl(0.1, 0.04, 28), "steel", -0.75, 1.42, 0.03, { rot: [Math.PI / 2, 0, 0] });
  on(rbox(0.12, 0.6, 0.13, 0.015, 1), "chip", 0.18, 3.32, 0.065);
  on(rbox(0.3, 0.1, 0.13, 0.015, 1), "chip", -1.7, 4.23, 0.065);
  for (let i = 0; i < 3; i++) on(rbox(0.12, 0.16, 0.1, 0.01, 1), "chip", 0.19, 2.42 - i * 0.19, 0.05);
  for (let i = 0; i < 7; i++) on(rbox(0.2, 0.05, 0.07, 0.006, 1), "chip", -1.85 + i * 0.27, 1.3, 0.035);
  // small parts, scattered but never on top of the big ones
  const busy = [[-1.1, 3.35, 0.5, 0.52], [-1.78, 3.32, 0.2, 0.68], [-2.03, 3.5, 0.2, 0.9], [-0.2, 3.4, 0.36, 0.86], [-1.3, 2.32, 0.58, 0.09], [-1.3, 1.62, 0.58, 0.09], [-0.16, 1.72, 0.38, 0.38], [-1.05, 2.64, 0.5, 0.15]];
  for (let i = 0; i < (detail.high ? 230 : 110); i++) {
    const x = -2.1 + r() * 2.3, y = 1.33 + r() * 2.9;
    if (busy.some(([a, c, w, h]) => Math.abs(x - a) < w && Math.abs(y - c) < h)) continue;
    const big = r() > 0.93, w = big ? 0.1 + r() * 0.06 : 0.016 + r() * 0.02;
    on(big ? rbox(w, w, 0.03, 0.005, 1) : box(w, w * 0.6, 0.016), big ? "chip" : r() > 0.5 ? "steel" : "copper", x, y, big ? 0.015 : 0.008, { rot: [0, 0, r() > 0.5 ? 0 : Math.PI / 2], c: big ? 0xffffff : 0xb8a78c });
  }
  return b.build(mats, "board");
}

/* ------------------------------------------------------ graphics card --- */
export function buildGPU(mats, detail) {
  const g = new Group(), L = 3.0, H = 1.24, t = CARD_FLAT;
  const core = new Builder(t);
  core.add(plate(rectShape(2.7, 1.08, 0.03, -0.1, 0), 0.02, 0.003), "pcb", { at: [0, 0, -0.03] });
  // edge connector
  core.add(plate(slot(rectShape(0.88, 0.1, 0.008, -0.65, -0.58), -0.86, -0.61, 0.03, 0.08, 0.01), 0.016, 0.002), "pcb", { at: [0, 0, -0.03] });
  for (let i = 0; i < 34; i++) if (i !== 8 && i !== 9) core.add(box(0.017, 0.07, 0.019), "gold", { at: [-1.07 + i * 0.0252, -0.592, -0.03] });
  // backplate
  const back = polyShape([[-1.42, -0.52], [1.28, -0.52], [1.48, -0.34], [1.48, 0.6], [-1.42, 0.6]]);
  for (let i = 0; i < 9; i++) slot(back, 0.62 + i * 0.09, 0.05, 0.045, 0.62);
  core.add(plate(back, 0.028, 0.008), "dark", { at: [0, 0, -0.085] });
  core.add(rbox(0.9, 0.014, 0.008, 0.003, 1), "copper", { at: [-0.72, 0.36, -0.101] });
  for (const x of [-1.25, -0.2, 0.5]) for (const y of [-0.4, 0.48]) core.add(cyl(0.03, 0.02, 12), "steel", { at: [x, y, -0.103], rot: [Math.PI / 2, 0, 0] });
  // chip, memory, coil row: seen once the cover is off
  core.add(rbox(0.52, 0.52, 0.03, 0.006, 1), "chip", { at: [-0.35, 0.05, 0] });
  // fins
  const n = detail.high ? 84 : 46;
  const fin = plate(rectShape(0.3, 1.1, 0.02), 0.01, 0.0015, 3);
  for (let i = 0; i < n; i++) core.add(fin, "alu", { at: [-1.36 + i * (2.76 / (n - 1)), 0.02, 0.17], rot: [0, Math.PI / 2, 0] });
  // heat pipes: run through the fins and turn at the ends
  for (const [y, k] of [[-0.36, 1], [-0.12, -1], [0.12, 1], [0.36, -1]])
    core.add(tube([v3(-1.36, y, 0.1), v3(-0.6, y, 0.06), v3(0.6, y, 0.06), v3(1.36, y, 0.1), v3(1.45, y + 0.02 * k, 0.17), v3(1.36, y + 0.04 * k, 0.25), v3(0.5, y + 0.05 * k, 0.325), v3(-0.6, y + 0.05 * k, 0.325), v3(-1.36, y + 0.04 * k, 0.3)], 0.034, 72, 10), "copper");
  // slot bracket with sockets
  const br = rectShape(0.5, 1.3, 0.01, 0.19, 0.04);
  for (const y of [-0.38, -0.14, 0.1]) slot(br, 0.06, y, 0.075, 0.18, 0.01);
  slot(br, 0.06, 0.35, 0.075, 0.2, 0.01);
  for (let i = 0; i < 8; i++) slot(br, 0.28, -0.42 + i * 0.13, 0.17, 0.07, 0.02);
  core.add(plate(br, 0.02, 0.003), "steel", { at: [-1.5, 0, 0], rot: [0, -Math.PI / 2, 0] });
  for (const y of [-0.38, -0.14, 0.1, 0.35]) core.add(box(0.12, 0.19, 0.08), "chip", { at: [-1.43, y, 0.06] });
  // power plug
  core.add(rbox(0.36, 0.12, 0.11, 0.012, 1), "chip", { at: [0.75, 0.57, 0.05] });
  const coreGroup = core.build(mats, "core"); g.add(coreGroup);

  const lid = new Builder(t);
  const out = [[-1.5, -0.44], [-1.37, -0.6], [-0.62, -0.6], [-0.5, -0.55], [0.5, -0.55], [0.62, -0.6], [1.42, -0.6], [1.54, -0.44], [1.54, 0.46], [1.42, 0.62], [0.62, 0.62], [0.5, 0.57], [-0.5, 0.57], [-0.62, 0.62], [-1.37, 0.62], [-1.5, 0.46]];
  const face = polyShape(out); for (const x of [-0.95, 0.01, 0.97]) hole(face, x, 0.01, 0.452);
  lid.add(plate(face, 0.07, 0.02, detail.curve, 2), "plastic", { at: [0, 0, 0.405] });
  const trim = polyShape(out.map(([x, y]) => [x * 0.975, y * 0.94])); for (const x of [-0.95, 0.01, 0.97]) hole(trim, x, 0.01, 0.468);
  lid.add(plate(trim, 0.022, 0.006, detail.curve), "dark", { at: [0, 0, 0.445], c: 0xd8dadc });
  for (const x of [-0.95, 0.01, 0.97]) lid.add(lathe([[0.446, -0.05], [0.452, 0.014], [0.462, 0.021], [0.47, 0.006]], detail.round), "alu", { at: [x, 0.01, 0.45], rot: [Math.PI / 2, 0, 0] });
  // side skirts
  for (const [y, s] of [[0.6, 1], [-0.58, -1]]) for (const x of [-0.98, 1.0]) lid.add(rbox(0.86, 0.035, 0.34, 0.014), "plastic", { at: [x, y - s * 0.005, 0.23] });
  lid.add(rbox(1.05, 0.03, 0.15, 0.012), "dark", { at: [0, 0.565, 0.32] });
  lid.add(rbox(0.62, 0.012, 0.035, 0.005, 1), "light", { at: [0, 0.582, 0.33] });
  for (const x of [-0.95, 0.01, 0.97]) for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; lid.add(rbox(0.3, 0.03, 0.02, 0.006, 1), "plastic", { at: [x + Math.cos(a) * 0.3, 0.01 + Math.sin(a) * 0.3, 0.365], rot: [0, 0, a] }); }
  const lidGroup = lid.build(mats, "lid"); g.add(lidGroup);

  const rotors = [];
  const bl = blade({ r0: 0.12, r1: 0.432, chord0: 0.72, chord1: 0.4, sweep: 0.55, pitch0: 0.07, pitch1: 0.055, thick: 0.009, rows: detail.blade, cols: 5 });
  for (const x of [-0.95, 0.01, 0.97]) {
    const r = new Builder(t);
    r.add(lathe([[0, 0.05], [0.09, 0.05], [0.128, 0.034], [0.135, -0.03], [0, -0.03]], 36), "plastic", { rot: [Math.PI / 2, 0, 0] });
    r.add(lathe([[0.07, 0.0505], [0.08, 0.054], [0.09, 0.0505]], 36), "copper", { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 11; i++) r.add(bl, "plastic", { rot: [0, 0, (i / 11) * TAU] });
    r.add(lathe([[0.428, -0.02], [0.438, -0.02], [0.438, 0.02], [0.428, 0.02], [0.428, -0.02]], detail.round), "plastic", { rot: [Math.PI / 2, 0, 0] });
    const rotor = r.build(mats, "rotor"), p = v3(x, 0.01, 0.41).applyMatrix4(t);
    rotor.position.copy(p); lidGroup.add(rotor); rotors.push(rotor);
  }
  g.userData = { lid: lidGroup, core: coreGroup, rotors };
  return g;
}

/* ------------------------------------------------------------- memory --- */
export function buildRAM(mats) {
  const g = new Group(), t = CARD_EDGE, core = new Builder(t);
  core.add(plate(slot(rectShape(1.33, 0.31, 0.012), 0.06, -0.15, 0.03, 0.06, 0.012), 0.014, 0.002), "pcb");
  for (let i = 0; i < 52; i++) if (Math.abs(i * 0.0245 - 0.625 - 0.06) > 0.03) for (const s of [-1, 1]) core.add(box(0.017, 0.042, 0.002), "gold", { at: [-0.625 + i * 0.0245, -0.128, s * 0.0075] });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) core.add(rbox(0.11, 0.15, 0.012, 0.004, 1), "chip", { at: [-0.57 + i * 0.148 + (i > 3 ? 0.1 : 0), 0.03, s * 0.012] });
  core.add(rbox(0.07, 0.07, 0.014, 0.004, 1), "chip", { at: [0.02, 0.05, 0.012] });
  for (let i = 0; i < 26; i++) core.add(box(0.014, 0.02, 0.008), "copper", { at: [-0.6 + i * 0.048, -0.075, 0.01], c: 0xb8a78c });
  const coreGroup = core.build(mats, "core"); g.add(coreGroup);
  const sides = [];
  for (const s of [1, -1]) {
    const h = new Builder(t);
    const o = polyShape([[-0.675, -0.08], [0.675, -0.08], [0.675, 0.2], [0.6, 0.27], [0.2, 0.27], [0.14, 0.235], [-0.14, 0.235], [-0.2, 0.27], [-0.6, 0.27], [-0.675, 0.2]]);
    h.add(plate(o, 0.022, 0.006, 4, 2), "satin", { at: [0, 0, s * 0.032] });
    for (let i = 0; i < 7; i++) for (const k of [-1, 1]) h.add(rbox(0.02, 0.2 - i * 0.012, 0.014, 0.005, 1), "dark", { c: 0x9aa0a4, at: [k * (0.24 + i * 0.055), 0.1, s * 0.046], rot: [0, 0, k * -0.32] });
    h.add(rbox(0.26, 0.012, 0.008, 0.003, 1), "copper", { at: [0, 0.075, s * 0.046] });
    if (s > 0) h.add(rbox(1.18, 0.03, 0.05, 0.01, 1), "alu", { at: [0, 0.255, 0] });
    const side = h.build(mats, "side"); g.add(side); sides.push(side);
  }
  g.userData = { sides, core: coreGroup };
  return g;
}

/* ------------------------------------------------------------- cooler --- */
export function buildCooler(mats, detail) {
  const g = new Group(), b = new Builder(), n = detail.high ? 38 : 24;
  const s = polyShape([[-0.23, -0.6], [-0.12, -0.6], [-0.09, -0.575], [0.09, -0.575], [0.12, -0.6], [0.23, -0.6], [0.23, -0.3], [0.215, -0.27], [0.215, 0.27], [0.23, 0.3], [0.23, 0.6], [0.12, 0.6], [0.09, 0.575], [-0.09, 0.575], [-0.12, 0.6], [-0.23, 0.6], [-0.23, 0.3], [-0.2, 0.2], [-0.23, 0.1], [-0.2, 0], [-0.23, -0.1], [-0.2, -0.2], [-0.23, -0.3]]);
  const fin = plate(s, 0.009, 0.0015, 2);
  for (let i = 0; i < n; i++) b.add(fin, "alu", { at: [0, 0, -0.34 + i * (1.0 / (n - 1))] });
  b.add(plate(s, 0.035, 0.01, 2, 2), "dark", { at: [0, 0, 0.7] });
  b.add(rbox(0.26, 0.012, 0.01, 0.003, 1), "copper", { at: [0, 0, 0.72] });
  for (let i = -2; i <= 2; i++) for (const x of [-0.11, 0.11]) {
    b.add(tube([v3(x * 0.5, i * 0.07, -0.79), v3(x * 0.8, i * 0.1, -0.76), v3(x, i * 0.18, -0.6), v3(x, i * 0.215, -0.44), v3(x, i * 0.215, 0.3), v3(x, i * 0.215, 0.74)], 0.032, 26, 10), "copper");
    b.add(new SphereGeometry(0.032, 10, 6), "copper", { at: [x, i * 0.215, 0.74] });
  }
  b.add(rbox(0.44, 0.44, 0.09, 0.02), "alu", { at: [0, 0, -0.82] }).add(rbox(0.32, 0.5, 0.05, 0.015), "alu", { at: [0, 0, -0.76] });
  for (const y of [-1, 1]) { b.add(rbox(0.16, 0.3, 0.025, 0.008, 1), "steel", { at: [0, y * 0.32, -0.78] }); b.add(cyl(0.035, 0.1, 14), "steel", { at: [0, y * 0.42, -0.75], rot: [Math.PI / 2, 0, 0] }); }
  g.add(b.build(mats, "cooler"));
  const fan = buildFan(mats, detail); fan.position.set(0.365, 0, 0.16); g.add(fan);
  g.userData = { rotor: fan.userData.rotor, fan };
  return g;
}

/* ---------------------------------------------------------------- cpu --- */
export function buildCPU(mats, dirt) {
  const g = new Group(), b = new Builder();
  b.add(plate(rectShape(0.45, 0.45, 0.012), 0.022, 0.003), "sub");
  b.add(plate(rectShape(0.4, 0.4, 0.03), 0.02, 0.006, 6, 2), "steel", { at: [0, 0, 0.02], c: 0xb4b9bc });
  const s = polyShape([[-0.17, -0.19], [0.17, -0.19], [0.17, -0.12], [0.19, -0.1], [0.19, 0.1], [0.17, 0.12], [0.17, 0.19], [-0.17, 0.19], [-0.17, 0.12], [-0.19, 0.1], [-0.19, -0.1], [-0.17, -0.12]]);
  b.add(plate(s, 0.036, 0.008, 6, 3), "steel", { at: [0, 0, 0.045], c: 0xb9bec1 });
  for (let i = 0; i < 18; i++) for (let k = 0; k < 18; k++) if (Math.abs(i - 8.5) > 3 || Math.abs(k - 8.5) > 3) b.add(box(0.014, 0.014, 0.004), "gold", { at: [-0.196 + i * 0.023, -0.196 + k * 0.023, -0.012] });
  for (let i = 0; i < 10; i++) b.add(box(0.012, 0.02, 0.01), "copper", { at: [-0.18 + i * 0.04, 0.213, 0.014], c: 0xb8a78c });
  g.add(b.build(mats, "cpu"));

  const etched = label(512, 512, (p, w) => {
    p.clearRect(0, 0, w, w); p.fillStyle = "rgba(30,34,36,.85)";
    p.font = "700 64px Archivo, sans-serif"; p.fillText("CPU", 40, 84);
    p.font = "500 27px Archivo, sans-serif"; ["8 CORES", "TUNE 0007", "BATCH 48H"].forEach((t, i) => p.fillText(t, 250, 48 + i * 34));
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if ((x * 7 + y * 5 + x * y) % 3) p.fillRect(392 + x * 9, 392 + y * 9, 9, 9);
  });
  const mark = new Mesh(new PlaneGeometry(0.33, 0.33), dress(new MeshStandardMaterial({ map: etched, transparent: true, roughness: 0.6, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }), dirt));
  mark.position.z = 0.0635; g.add(mark);

  // Thermal paste. The old layer is grey, cracked and uneven; the new one is a small bead.
  const oldPaste = new Mesh(new CircleGeometry(0.19, 48, 0, TAU), pasteMaterial());
  oldPaste.position.z = 0.066; g.add(oldPaste);
  const bead = new Mesh(beadShape(), new MeshStandardMaterial({ color: 0x6c7377, roughness: 0.36, metalness: 0.15 }));
  bead.position.z = 0.064; bead.castShadow = true; g.add(bead);
  g.userData = { oldPaste, bead };
  return g;
}
const beadShape = () => { const g = lathe([[0, 0.062], [0.003, 0.056], [0.008, 0.046], [0.018, 0.037], [0.03, 0.028], [0.039, 0.017], [0.041, 0.008], [0.037, 0], [0, 0]], 40); g.rotateX(Math.PI / 2); return g; };
function pasteMaterial() {
  const m = new MeshStandardMaterial({ color: 0x8f8f8b, roughness: 0.88, metalness: 0.05, transparent: true });
  m.userData.wipe = { value: 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWipeOff: m.userData.wipe, uNoiseP: pasteNoise });
    s.vertexShader = "varying vec3 vP0;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP0 = position;");
    s.fragmentShader = "varying vec3 vP0; uniform float uWipeOff; uniform sampler2D uNoiseP;\n" + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec4 pn = texture2D(uNoiseP, vP0.xy * 3.1); vec4 pf = texture2D(uNoiseP, vP0.xy * 5.);
        float rad = length(vP0.xy * vec2(1., .92)) + (pn.r - .5) * .07 + (pf.r - .5) * .035;
        float body = 1. - smoothstep(.15, .165, rad);
        float crack = smoothstep(.008, .05, abs(pn.g - .52)) ;
        float gone = smoothstep(uWipeOff * 1.5 - .3, uWipeOff * 1.5 - .1, (vP0.x + .2) / .4 + (pf.g - .5) * .25);
        float swirl = texture2D(uNoiseP, vec2(atan(vP0.y, vP0.x) * .5 + length(vP0.xy) * 6., length(vP0.xy) * 9.)).g;
        diffuseColor.rgb *= .5 + .55 * swirl + .2 * pf.b; diffuseColor.rgb *= mix(.72, 1., crack);
        diffuseColor.a = body * gone * smoothstep(.12, .42, swirl + .28 - rad);`);
  };
  return m;
}
export const pasteNoise = { value: null };

/* ---------------------------------------------------------------- ssd --- */
export function buildSSD(mats, dirt) {
  const g = new Group(), b = new Builder();
  const s = rectShape(0.8, 0.22, 0.006); slot(s, -0.39, -0.045, 0.05, 0.02, 0.008); hole(s, 0.4, 0, 0.022);
  b.add(plate(s, 0.012, 0.0015), "pcb");
  for (let i = 0; i < 26; i++) if (i < 6 || i > 8) b.add(box(0.03, 0.0052, 0.0136), "gold", { at: [-0.383, -0.095 + i * 0.0076, 0] });
  for (const [x, w] of [[0.02, 0.16], [0.24, 0.16]]) b.add(rbox(w, 0.18, 0.02, 0.004, 1), "chip", { at: [x, 0, 0.014] });
  b.add(rbox(0.13, 0.13, 0.018, 0.004, 1), "chip", { at: [-0.19, 0.01, 0.014] });
  b.add(rbox(0.05, 0.09, 0.016, 0.004, 1), "chip", { at: [-0.31, 0.03, 0.013] });
  for (let i = 0; i < 22; i++) b.add(box(0.009, 0.006, 0.006), "copper", { at: [-0.33 + (i % 11) * 0.028, i > 10 ? -0.088 : 0.094, 0.009], c: 0xb8a78c });
  g.add(b.build(mats, "ssd"));
  const print = label(512, 256, (p, w, h) => {
    p.fillStyle = "#e8e6df"; p.fillRect(0, 0, w, h); p.fillStyle = "#1a1c1d";
    p.font = "800 84px Archivo, sans-serif"; p.fillText("SSD", 28, 96); p.font = "500 30px Archivo, sans-serif"; p.fillText("Solid state drive", 30, 140);
    for (let i = 0, x = 30; i < 46; i++) { const k = 2 + ((i * 7) % 5) * 1.6; p.fillRect(x, 172, k, 56); x += k + 3 + (i % 3); }
    p.fillRect(390, 28, 90, 90); p.fillStyle = "#e8e6df"; for (let i = 0; i < 40; i++) p.fillRect(396 + ((i * 37) % 7) * 11, 34 + ((i * 23) % 7) * 11, 9, 9);
  });
  const tag = new Mesh(new PlaneGeometry(0.4, 0.17), dress(new MeshStandardMaterial({ map: print, roughness: 0.5 }), dirt));
  tag.position.set(0.13, 0, 0.0252); g.add(tag);

  const c = new Builder();
  c.add(rbox(0.8, 0.235, 0.03, 0.008), "satin", { at: [0, 0, 0.045] });
  for (let i = 0; i < 13; i++) c.add(rbox(0.8, 0.0085, 0.07, 0.003, 1), "satin", { at: [0, -0.108 + i * 0.018, 0.085] });
  for (const x of [-0.34, 0.34]) c.add(rbox(0.022, 0.25, 0.1, 0.006, 1), "copper", { at: [x, 0, 0.07] });
  const sink = c.build(mats, "sink"); g.add(sink);
  g.userData = { sink, tag };
  return g;
}

/* ------------------------------------------------------------- cables --- */
/** Sleeved cables with a messy and a tidy shape. `tidy` blends between them, so the tangle can sort itself out. */
export function buildCables(mats, detail) {
  const g = new Group(), seg = detail.high ? 44 : 28, rad = detail.high ? 7 : 5, r = rand(3);
  const strands = [];
  const strand = (mess, neat, t) => strands.push([tube(mess, t, seg, rad), tube(neat, t, seg, rad)]);
  for (let i = 0; i < 9; i++) {
    const y = 3.06 + i * 0.062, j = () => (r() - 0.5) * 0.2;
    strand([v3(0.18, y, -0.74), v3(0.32, y - 0.1 + j(), -0.3), v3(0.5 + j(), y - 0.75 + j(), 0.15 + j()), v3(0.75 + j(), y - 1.2 + j(), 0.05 + j()), v3(0.98 + j(), y - 0.7 + j(), -0.25 + j()), v3(0.8, y - 0.1, -1.0)],
      [v3(0.18, y, -0.74), v3(0.24, y, -0.52), v3(0.36, y, -0.44), v3(0.55, y, -0.48), v3(0.7, y, -0.66), v3(0.78, y, -1.0)], 0.026);
  }
  for (let i = 0; i < 6; i++) {
    const x = 0.02 + i * 0.055, j = () => (r() - 0.5) * 0.16;
    strand([v3(x, 2.24, 0.42), v3(x + 0.1, 2.05 + j(), 0.78 + j() * 0.3), v3(x + 0.35 + j(), 1.45 + j(), 0.86), v3(x + 0.62 + j(), 1.22, 0.55 + j()), v3(x + 0.75, 1.75 + j(), 0.0 + j()), v3(0.8, 1.7, -1.0)],
      [v3(x, 2.24, 0.42), v3(x + 0.03, 2.2, 0.56), v3(x + 0.18, 2.06, 0.58), v3(x + 0.34, 1.88, 0.34), v3(0.62 + i * 0.03, 1.78, -0.2), v3(0.72 + i * 0.02, 1.76, -1.0)], 0.026);
  }
  const b = new Builder(), b2 = new Builder();
  strands.forEach(([m, n], i) => { const c = i > 8 ? 0xffffff : 0xffffff; b.add(m, "sleeve", { c }); b2.add(n, "sleeve", { c }); });
  const group = b.build(mats, "cables"), tidy = b2.build(mats, "tidy");
  const mesh = group.children[0], neat = tidy.children[0].geometry;
  mesh.geometry.morphAttributes.position = [neat.attributes.position]; mesh.geometry.morphAttributes.normal = [neat.attributes.normal];
  mesh.updateMorphTargets(); g.add(group);
  g.userData.tidy = t => { mesh.morphTargetInfluences[0] = t; };
  return g;
}
