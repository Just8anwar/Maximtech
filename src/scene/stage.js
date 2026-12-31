import {
  Matrix4, ACESFilmicToneMapping, Box3, BoxGeometry, Color, DirectionalLight, Euler, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap,
  PerspectiveCamera, PointLight, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from "three";
import { createLibrary, newDirt, shared } from "./materials.js";
import { FAN_Y, buildBoard, buildCPU, buildCables, buildCase, buildCooler, buildDoor, buildFan, buildGPU, buildRAM, buildSSD, pasteNoise } from "./parts.js";
import { setFine } from "./geo.js";
import { buildPanes } from "./panes.js";
import { backdrop, beam, buildFloor, motes, puff, studioLight } from "./room.js";
import { bump, cameraPath, clamp01, inn, io, lerp, out, seg } from "./timeline.js";

const pause = () => new Promise(r => setTimeout(r));

export async function createStage(canvas, { low = false, centered = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = !low; renderer.shadowMap.type = PCFShadowMap;
  let ratio = Math.min(devicePixelRatio, low ? 1.5 : 2);
  const detail = low ? { high: false, curve: 32, round: 40, blade: 5 } : { high: true, curve: 32, round: 64, blade: 9 };

  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 60);
  scene.environment = studioLight(renderer);
  const back = backdrop(), floor = buildFloor(), air = motes(low ? 140 : 340), burst = puff(low ? 420 : 1100), shaft = beam();
  scene.add(back, floor, air, burst, shaft);

  const sun = new DirectionalLight(0xffffff, 2.4); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.normalBias = 0.022; sun.shadow.bias = -0.0002; sun.shadow.radius = low ? 2.5 : 4;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5.5, bottom: -4, near: 1, far: 26 });
  const rim = new DirectionalLight(0xdfeaff, 1), fill = new HemisphereLight(0xfff4e6, 0x3a332b, 0.3), lamp = new PointLight(0xffd9a6, 0, 7, 1.25);
  lamp.position.set(-0.3, 4.25, 0.75);
  scene.add(sun, sun.target, rim, rim.target, fill, lamp);

  setFine(!low);
  /* ---- build, in slices so the page never freezes ---- */
  const lib = createLibrary({ boardSize: low ? 512 : 1024 });
  pasteNoise.value = shared.uNoise.value;
  const pc = new Group(); scene.add(pc);
  const parts = {};
  const part = (name, dirt, build, rest, extra = {}) => {
    const mats = lib(dirt), obj = build(mats), holder = new Group();
    holder.add(obj); holder.position.set(...rest); pc.add(holder);
    parts[name] = { name, holder, obj, dirt, rest: new Vector3(...rest), spin: 0, spinV: 0, hover: 0, ...extra };
    return parts[name];
  };
  const caseDirt = newDirt(0.5, [1, 0.2, 0], -2.4, 2.4);
  part("case", caseDirt, m => buildCase(m, detail), [0, 0, 0]); await pause();
  part("board", newDirt(0.3, [1, 0, 0], -2.3, 0.4), m => buildBoard(m, detail), [0, 0, 0]); await pause();
  const door = part("door", newDirt(0.62, [1, 0.3, 0], -0.4, 4.6), m => buildDoor(m), [-2.0, 2.4, 1.13]);
  const cables = part("cables", newDirt(0.45, [0, 1, 0], 1, 4), m => buildCables(m, detail), [0, 0, 0]); await pause();
  const fans = FAN_Y.map((y, i) => part("fan" + i, newDirt(0.72, [0, 1, 0.5], -0.75, 0.75), m => buildFan(m, detail), [1.57, y, 0], { chapter: "fans" }));
  const rear = part("rear", newDirt(0.62, [0, 1, 0], -0.7, 0.7), m => buildFan(m, detail), [-2.02, 3.55, 0.1]); await pause();
  const gpu = part("gpu", newDirt(0.7, [1, 0, 0], -1.6, 1.6), m => buildGPU(m, detail), [-0.65, 2.29, -0.18], { chapter: "gpu" }); await pause();
  const rams = [-0.28, 0].map((x, i) => part("ram" + i, newDirt(0.95, [0, 1, 0], -0.75, 0.75), m => buildRAM(m), [x, 3.4, -0.62], { chapter: "ram" }));
  const cooler = part("cooler", newDirt(0.6, [0, 1, 0], -0.7, 0.7), m => buildCooler(m, detail), [-1.1, 3.35, 0.07], { chapter: "cpu" }); await pause();
  const cpuDirt = newDirt(0.12, [1, 0, 0], -0.3, 0.3), cpu = part("cpu", cpuDirt, m => buildCPU(m, cpuDirt), [-1.1, 3.35, -0.835], { chapter: "cpu" });
  const ssdDirt = newDirt(1.7, [1, 0, 0], -0.5, 0.5), ssd = part("ssd", ssdDirt, m => buildSSD(m, ssdDirt), [-1.02, 2.64, -0.81], { chapter: "ssd" }); await pause();

  const paneDirt = newDirt(0.75, [1, 0.3, 0], -1.4, 1.4), win = part("windows", paneDirt, m => buildPanes(m, paneDirt), [-0.6, 2.4, -0.3]); await pause();

  /* ---- invisible boxes to point at ---- */
  pc.updateMatrixWorld(true);
  const targets = [], hidden = new MeshBasicMaterial({ visible: false });
  for (const p of Object.values(parts)) {
    if (!p.chapter) continue;
    const b = new Box3().setFromObject(p.obj), s = b.getSize(new Vector3()), c = b.getCenter(new Vector3());
    const m = new Mesh(new BoxGeometry(Math.max(s.x, 0.22), Math.max(s.y, 0.22), Math.max(s.z, 0.22)), hidden);
    m.position.copy(p.holder.worldToLocal(c)); m.userData.part = p; p.holder.add(m); targets.push(m); p.size = s;
  }

  const H = [0.1, 2.5, 4.3];
  const path = cameraPath([
    { t: 0, look: [0.05, 2.3, 0], yaw: 31, pitch: 8, fit: [2.75, 2.75], lay: "intro" },
    { t: 0.3, look: [0.0, 2.35, 0], yaw: 20, pitch: 6.5, fit: [2.7, 2.6], lay: "intro" },
    { t: 0.62, look: [0.1, 2.5, 0], yaw: 6, pitch: 5, fit: [1.7, 1.6], lay: "full" },
    { t: 0.9, from: [-0.62, 2.95, 1.5], look: [1.5, 2.25, -0.05], fov: 46, lay: "full" },
    { t: 1.06, from: [-0.25, 2.8, 2.9], look: [1.3, 2.4, 0.9], fov: 42, lay: "full" },
    { t: 1.28, look: H, yaw: -24, pitch: 5, fit: [0.8, 0.8] },
    { t: 1.55, look: H, yaw: 16, pitch: 9, fit: [0.74, 0.74] },
    { t: 1.8, look: H, yaw: 34, pitch: 3, fit: [0.95, 0.9] },
    { t: 2.02, look: [0.1, 2.45, 3.4], yaw: 14, pitch: 13, fit: [1.7, 1.4] },
    { t: 2.3, look: H, yaw: -14, pitch: 14, fit: [1.36, 0.9] },
    { t: 2.58, look: H, yaw: -8, pitch: 6, fit: [1.36, 0.85] },
    { t: 2.82, look: H, yaw: 20, pitch: 5, fit: [1.42, 1.0] },
    { t: 3.02, look: [0.1, 2.6, 3.6], yaw: 18, pitch: 11, fit: [1.5, 1.4] },
    { t: 3.3, look: H, yaw: -22, pitch: 12, fit: [1.12, 0.85] },
    { t: 3.58, look: H, yaw: 8, pitch: 7, fit: [1.12, 0.85] },
    { t: 3.82, look: H, yaw: 26, pitch: 14, fit: [1.2, 0.9] },
    { t: 4.04, look: [0.1, 2.6, 3.5], yaw: 10, pitch: 8, fit: [1.5, 1.4] },
    { t: 4.3, look: H, yaw: -14, pitch: 17, fit: [1.2, 1.12] },
    { t: 4.56, look: H, yaw: 7, pitch: 24, fit: [0.92, 0.9] },
    { t: 4.82, look: H, yaw: 24, pitch: 12, fit: [1.15, 1.05] },
    { t: 5.04, look: [0.1, 2.5, 3.5], yaw: 12, pitch: 9, fit: [1.5, 1.3] },
    { t: 5.3, look: H, yaw: -24, pitch: 18, fit: [1.2, 0.85] },
    { t: 5.58, look: H, yaw: -4, pitch: 24, fit: [1.15, 0.85] },
    { t: 5.82, look: H, yaw: 20, pitch: 12, fit: [1.25, 0.9] },
    { t: 6.04, look: [0.1, 2.5, 3.6], yaw: 12, pitch: 5, fit: [1.7, 1.4] },
    { t: 6.3, look: H, yaw: -17, pitch: 5, fit: [1.62, 1.15] },
    { t: 6.6, look: H, yaw: 6, pitch: 3, fit: [1.6, 1.1] },
    { t: 6.86, look: H, yaw: 14, pitch: 4, fit: [1.7, 1.2] },
    { t: 7.14, look: [0.3, 2.5, 0.9], yaw: 26, pitch: 11, fit: [3.35, 2.7], lay: "full" },
    { t: 7.5, look: [0.15, 2.4, 0.5], yaw: 12, pitch: 8, fit: [3.1, 2.7], lay: "full" },
    { t: 7.95, look: [0.05, 2.35, 0], yaw: 30, pitch: 8, fit: [2.8, 2.65], lay: "end" },
    { t: 8.75, look: [0.05, 2.35, 0], yaw: 33, pitch: 7.5, fit: [2.8, 2.6], lay: "end" },
    { t: 9.0, look: [0.05, 2.35, 0], yaw: 30, pitch: 7, fit: [2.8, 2.6], lay: "end" },
  ]);

  const list = Object.values(parts);
  /* ---- choreography: position of everything at time T ---- */
  const e = new Euler(0, 0, 0, "YXZ"), q0 = new Quaternion(), q1 = new Quaternion(), v = new Vector3(), w = new Vector3();
  const face = {
    none: new Quaternion(), fan: new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0)), card: new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)),
    stick: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0))),
  };
  const pointer = new Vector2(), soft = new Vector2();
  function fly(p, T, { from, to, hero, rot, base = face.none, scale = 1, park, back: [b0, b1] = [7.2, 7.8] }) {
    const k = io(seg(T, from, from + 0.28)), away = io(seg(T, to, to + 0.24)), home = io(seg(T, b0, b1));
    const kz = out(seg(T, from, from + 0.24)), kxy = io(seg(T, from + 0.05, from + 0.28));
    v.set(lerp(p.rest.x, hero[0], kxy), lerp(p.rest.y, hero[1], kxy), lerp(p.rest.z, hero[2], kz));
    w.set(p.rest.x + park[0], p.rest.y + park[1], p.rest.z + park[2]);
    v.lerp(w, away).lerp(p.rest, home);
    const show = k * (1 - away);
    p.show = show;
    v.y += Math.sin(clock * 0.9 + p.rest.y * 3) * 0.018 * show;
    p.holder.position.copy(v);
    e.set(rot[0] - soft.y * 0.16, rot[1] + p.spin + soft.x * 0.3, rot[2]); q1.setFromEuler(e).multiply(base);
    p.holder.quaternion.copy(q0.identity()).slerp(q1, show);
    p.holder.scale.setScalar(lerp(1, scale, show) * (1 + p.hover * 0.025));
  }
  let clock = 0, keepTint = false, viewT = null, active = 0;
  const state = { T: 0, want: 0, part: null, clean: 0, speed: 0 };
  const room = ['#5b5043', '#100e0c', '#7d878c', '#1c2124'].map(c => new Color(c));
  const angle = { front: 0, gpu: 0, cpu: 0 };

  function pose(T) {
    // the opening: the panel swings on its rear hinge, then slides out of the way
    door.holder.rotation.y = -io(seg(T, 0.12, 0.62)) * 1.95 * (1 - io(seg(T, 7.72, 7.98)));
    door.holder.visible = T < 1.02 || T > 7.62;

    // fans
    const f = io(seg(T, 1.4, 1.62));
    fans.forEach((p, i) => {
      const lead = i === 1 ? 0 : 0.05 + i * 0.02, side = i - 1;
      fly(p, T, {
        from: 1.0 + lead, to: 1.92, scale: i === 1 ? 1.1 : 1,
        hero: i === 1 ? H : [H[0] + 1.2 + 0.35 * i, H[1] + 0.95 * side + 0.05, H[2] - 1.5 - i * 0.3],
        rot: [0, 0.42 - io(seg(T, 1.2, 1.9)) * 0.9, side * 0.2 + 0.04], base: face.fan, back: [7.42 + i * 0.03, 7.74 + i * 0.03],
        park: [1.7, 0.1 * side, 0.5],
      });
      p.dirt.uClean.value = i === 1 ? f : io(seg(T, 1.5 + i * 0.04, 1.75 + i * 0.04));
    });
    rear.dirt.uClean.value = io(seg(T, 1.6, 1.85));

    // graphics card: dust lies thick on its back, so that side comes first, then the fans, then the cooler under the cover
    const turn = io(seg(T, 2.34, 2.62));
    fly(gpu, T, { from: 2.0, to: 2.92, hero: [H[0], H[1], H[2]], scale: 0.88, base: face.card, back: [7.34, 7.66],
      rot: [lerp(2.02, 0.06, turn), lerp(0.3, -0.12, turn) + io(seg(T, 2.6, 2.95)) * 0.42, lerp(0.05, -0.04, turn)], park: [0.25, -0.2, 2.35] });
    gpu.dirt.uClean.value = io(seg(T, 2.3, 2.54));
    const lift = bump(T, 2.56, 2.68, 2.8, 2.9); gpu.obj.userData.lid.position.set(0.1 * lift, -0.7 * lift, 0.78 * lift); gpu.obj.userData.lid.rotation.x = -0.3 * lift; if (lift) gpu.holder.position.y -= 0.34 * lift;

    // memory: two different angles become one matched pair, and one shows its chips
    rams.forEach((p, i) => {
      const s = i ? 1 : -1, match = io(seg(T, 3.26, 3.46));
      fly(p, T, { from: 3.0 + i * 0.03, to: 3.92, hero: [H[0] + lerp(s * 0.16, 0, match), H[1] + s * 0.36, H[2] + s * -0.12], scale: 1.5, base: face.stick, back: [7.26 + i * 0.03, 7.54 + i * 0.03],
        rot: [lerp(0.34 + s * 0.2, 0.2, match), lerp(-0.36 * s, 0.1, match) - io(seg(T, 3.6, 3.95)) * 0.5, lerp(s * 0.14, 0, match)], park: [0.15 + i * 0.3, 0.75, 1.7 + i * 0.25] });
      p.dirt.uClean.value = io(seg(T, 3.3 + i * 0.05, 3.5 + i * 0.05));
      p.holder.position.y -= 0.24 * bump(T, 3.52, 3.66, 3.8, 3.9);
      const gap = i ? bump(T, 3.52, 3.66, 3.8, 3.9) : 0; p.obj.userData.sides[0].position.set(0.26 * gap, 0, 0.33 * gap);
    });

    // processor: the cooler comes off first, the old paste goes, a fresh drop goes on
    fly(cooler, T, { from: 3.98, to: 4.93, hero: [H[0] + 1.02, H[1] + 0.62, H[2] - 1.9], scale: 1, back: [7.2, 7.5],
      rot: [0.1, 0.75 - io(seg(T, 4.1, 4.95)) * 0.8, 0], park: [-0.5, 0.3, 1.9] });
    cooler.dirt.uClean.value = io(seg(T, 4.34, 4.58));
    fly(cpu, T, { from: 4.06, to: 4.92, hero: [H[0] - 0.12, H[1] - 0.12, H[2] + 0.25], scale: 3.7, back: [7.14, 7.42],
      rot: [lerp(-0.42, -0.62, io(seg(T, 4.3, 4.6))), 0.5 - io(seg(T, 4.15, 4.9)) * 0.75, 0.12], park: [-0.95, -0.55, 1.75] });
    cpu.dirt.uClean.value = io(seg(T, 4.26, 4.46)); cpu.obj.userData.oldPaste.material.userData.wipe.value = io(seg(T, 4.28, 4.5)); cpu.obj.userData.oldPaste.visible = T < 4.52;
    const drop = io(seg(T, 4.52, 4.66)); cpu.obj.userData.bead.visible = drop > 0.01 && T < 7.6; cpu.obj.userData.bead.scale.set(drop, drop * 0.94, drop);

    // drive: the heat spreader lifts, so you can see what is underneath
    fly(ssd, T, { from: 5.0, to: 5.92, hero: H, scale: 2.5, back: [7.18, 7.46],
      rot: [-0.62 + io(seg(T, 5.6, 5.95)) * 0.3, 0.42 - io(seg(T, 5.15, 5.95)) * 0.7, 0.06], park: [-1.05, -0.2, 1.55] });
    ssd.dirt.uClean.value = io(seg(T, 5.34, 5.56));
    const up = bump(T, 5.52, 5.68, 5.82, 5.92); ssd.holder.position.y -= 0.26 * up; ssd.obj.userData.sink.position.set(-0.05 * up, 0.12 * up, 0.24 * up); ssd.obj.userData.sink.rotation.x = -0.35 * up;

    // Windows: the clutter flies off, one tidy screen stays
    const show = io(seg(T, 5.98, 6.22)) * (1 - io(seg(T, 6.94, 7.12)));
    win.holder.visible = show > 0.001; win.show = show;
    if (show > 0.001) {
      win.holder.position.set(lerp(-0.6, H[0], show), lerp(2.5, H[1], show), lerp(-0.4, H[2] - 0.2, show)); win.holder.scale.setScalar(Math.max(0.001, show));
      win.holder.rotation.set(-soft.y * 0.1, 0.2 - io(seg(viewT ?? T, 6.2, 6.8)) * 0.34 + soft.x * 0.2 + win.spin, 0);
      const { main, junk, hz } = win.obj.userData, tidy = io(seg(T, 6.4, 6.56));
      win.dirt.uClean.value = io(seg(T, 6.32, 6.52)); main.userData.faces[1].opacity = tidy;
      junk.forEach((o, i) => {
        const g = inn(seg(T, 6.29 + (5 - i) * 0.022, 6.47 + (5 - i) * 0.022)), [x, y, z, r] = o.userData.home, [a, b2, c] = o.userData.off;
        o.position.set(x + a * g, y + b2 * g, z + c * g); o.rotation.set(g * b2 * 0.4, g * a * 0.3, r + g * 1.1 * Math.sign(a)); o.visible = g < 0.99; o.userData.faces[0].opacity = 1 - g * 0.6;
      });
      const flip = io(seg(T, 6.62, 6.76)), pop = io(seg(T, 6.5, 6.6)); hz.visible = pop > 0.01; hz.scale.setScalar(Math.max(0.01, pop)); hz.userData.faces[1].opacity = flip; hz.rotation.y = Math.sin(flip * Math.PI) * 0.5;
    }

    // what stays inside is cleaned while everything finds its place again
    parts.board.dirt.uClean.value = io(seg(T, 3.2, 5.6)); cables.dirt.uClean.value = io(seg(T, 7.15, 7.5)); cables.obj.userData.tidy(io(seg(T, 7.2, 7.62)));

    // room
    const wake = seg(T, 0.05, 0.9), done = T >= 8.2, night = io(seg(T, 7.98, 8.1)), boot = seg(T, 8.12, 8.3);
    const better = seg(T, 1.3, 7.2), bu = back.userData.uniforms, fu = floor.userData.uniforms;   // the room itself gets cleaner as we go
    bu.uDim.value = lerp(lerp(1, 0.92, wake), 0.1, night); bu.uOldDim.value = done ? lerp(0.1, 1, io(seg(T, 8.26, 8.4))) : 1;
    bu.uD0.value.copy(room[0]); bu.uD1.value.copy(room[1]); if (!done) { bu.uD0.value.lerp(room[2], better); bu.uD1.value.lerp(room[3], better); }
    shared.uFinal.value = done ? 1 : 0; const past = io(seg(T, 8.26, 8.4)); shared.uBeforeDirt.value = done ? past : 1; bu.uRoom.value = fu.uRoom.value = done ? 1 : 0; fu.uFloorClean.value = done ? 1 : better * 0.6;
    if (!keepTint) shared.uBeforeTint.value.setRGB(lerp(0.022, 0.31, past), lerp(0.024, 0.262, past), lerp(0.028, 0.205, past));
    if (done) {
      sun.intensity = 3.1; sun.color.setRGB(1, 0.985, 0.96); scene.environmentIntensity = 1.25; fill.intensity = 0.55; rim.intensity = 1.6;
    } else {
      sun.intensity = lerp(3.1, 3.4, wake); sun.color.setRGB(1, lerp(lerp(0.84, 0.93, wake), 0.985, better), lerp(lerp(0.64, 0.84, wake), 0.95, better));
      scene.environmentIntensity = lerp(lerp(0.34, 0.55, wake), 0.72, better); fill.intensity = 0.12; rim.intensity = lerp(2.2, 2.6, wake);
    }
    // the first flicker, then steady
    shared.uGlow.value = boot <= 0 ? 0 : boot < 0.45 ? (Math.sin(boot * 95) > 0.2 ? 0.35 : 0.04) : lerp(0.3, 1, io(seg(boot, 0.45, 1)));
    lamp.intensity = shared.uGlow.value * (done ? 15 : 7);
    air.userData.uniforms.uAmount.value = lerp(1, 0.6, wake) * (1 - night); air.visible = T < 8.1;

    // the puff follows whichever part is being cleaned
    const puffs = [
      [1.36, 1.66, fans[1], [0.72, 0.72, 0.2], [0.7, 0.75, 0.9]], [2.26, 2.58, gpu, [1.35, 0.4, 0.4], [1.2, 0.6, 0.6]], [3.26, 3.58, rams[1], [1.0, 0.5, 0.15], [1.1, 0.4, 0.6]],
      [4.24, 4.52, cpu, [0.75, 0.7, 0.15], [1, 0.5, 0.5]], [5.26, 5.56, ssd, [1.0, 0.3, 0.2], [1.1, 0.6, 0.5]], [6.28, 6.56, win, [1.25, 0.78, 0.2], [1.2, 0.5, 0.8]],
    ];
    state.clean = 0; burst.visible = false;
    for (const [a, b, p, size, wind] of puffs) if (T > a && T < b) {
      const u = burst.userData.uniforms; burst.visible = true; state.clean = seg(T, a, b);
      u.uP.value = state.clean; burst.position.copy(p.holder.position); u.uBox.value.set(...size); u.uWind.value.set(...wind);
    }
    shaft.userData.uniforms.uAmount.value = (1 - io(seg(T, 0.55, 1.0)));
    // the part in hand stays bright, everything behind it steps back
    let lead = 0; for (const p of list) lead = Math.max(lead, p.show || 0);
    for (const p of list) p.dirt.uFocus.value = lerp(1, 0.3, lead * (1 - (p.show || 0))) * (1 + 0.45 * (p.show || 0) * p.dirt.uClean.value) * (done ? 1 : lerp(1, 0.03, night));
    const run = seg(T, 8.14, 8.5) * 2.6;
    angle.front = Math.max(lerp(0.12, 2.2, io(seg(T, 1.55, 1.8))) * (1 - seg(T, 7.2, 7.6)), run);
    angle.gpu = Math.max(0.1 + 2.2 * bump(T, 2.66, 2.8, 7.1, 7.3), run); angle.cpu = Math.max(0.1 + 1.8 * bump(T, 4.5, 4.7, 7.1, 7.3), run);
    state.fan = Math.min(1, Math.max(angle.front, angle.gpu, angle.cpu) / 2.4);
  }

  /* ---- drawing ---- */
  let W = 0, Hh = 0, aspect = 1, need = 2, last = 0, drawn = 0, slow = 0, running = false;
  function size() {
    const w0 = canvas.clientWidth, h0 = canvas.clientHeight; if (!w0 || !h0) return;
    W = w0; Hh = h0; aspect = W / Hh; renderer.setPixelRatio(ratio); renderer.setSize(W, Hh, false);
    const px = Hh * ratio; air.userData.uniforms.uPx.value = burst.userData.uniforms.uPx.value = px;
    back.userData.uniforms.uSize.value.set(W * ratio, Hh * ratio); need = 2;
  }
  const flat = new Vector3();
  function draw(T) {
    pose(T);
    const c = path(viewT ?? T, aspect, centered);
    camera.position.copy(c.pos); camera.fov = c.fov;
    flat.copy(c.look).sub(c.pos).normalize(); w.crossVectors(flat, camera.up).normalize();
    camera.position.addScaledVector(w, soft.x * 0.12).y += soft.y * 0.07;
    camera.lookAt(c.look);
    camera.setViewOffset(W, Hh, -c.x * W, c.y * Hh, W, Hh);
    camera.updateProjectionMatrix();
    back.userData.uniforms.uSpot.value.set(0.5 + c.x, 0.52 + c.y);
    sun.target.position.copy(c.look).multiplyScalar(0.6); sun.target.position.y = 2;
    sun.position.set(-3.6, 8.5, 7.5).add(sun.target.position);
    rim.position.set(6, 4.5, -5); rim.target.position.set(0, 2.4, 0);
    renderer.render(scene, camera);
  }
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), raw = now - last; last = now;
    // nobody is touching anything: draw less often, then not at all
    const rest = clock - active; if (rest > 45 || (rest > 8 && now - drawn < 40)) { if (rest <= 45) clock += dt; return; }
    drawn = now; clock += dt;
    const before = state.T; state.T += (state.want - state.T) * (1 - Math.exp(-7 * dt)); if (Math.abs(state.want - state.T) < 0.0002) state.T = state.want;
    state.speed = (state.T - before) / dt;
    soft.lerp(pointer, 1 - Math.exp(-5 * dt));
    for (const p of Object.values(parts)) { if (!p.grab) { p.spinV *= Math.exp(-2.2 * dt); p.spin += p.spinV * dt; p.spin *= Math.exp(-0.7 * dt); } p.hover += ((p.over ? 1 : 0) - p.hover) * (1 - Math.exp(-10 * dt)); }
    for (const f of fans) f.obj.userData.rotor.rotation.x += angle.front * dt * 6;
    rear.obj.userData.rotor.rotation.x += angle.front * dt * 6;
    for (const r of gpu.obj.userData.rotors) r.rotation.y -= angle.gpu * dt * 7;
    cooler.obj.userData.rotor.rotation.x += angle.cpu * dt * 6;
    air.userData.uniforms.uTime.value = shaft.userData.uniforms.uTime.value = clock;
    if (low) renderer.shadowMap.needsUpdate = Math.abs(state.T - before) > 1e-5 || need-- > 0;
    draw(state.T);
    // too slow for this device: draw fewer pixels
    if (raw > 26 && raw < 400) { if (++slow > 24 && ratio > 0.85) { ratio = Math.max(0.85, ratio * 0.85); slow = 0; size(); } } else slow = Math.max(0, slow - 0.5);
    onframe(state);
  }
  let onframe = () => {};
  const watch = new ResizeObserver(size); watch.observe(canvas); size();
  await renderer.compileAsync(scene, camera).catch(() => {});

  const ray = new Raycaster(), at = new Vector2();
  function pick(x, y) {
    at.set((x / W) * 2 - 1, 1 - (y / Hh) * 2); ray.setFromCamera(at, camera);
    const hit = ray.intersectObjects(targets, false)[0]; return hit?.object.userData.part ?? null;
  }
  return {
    state, parts, pick,
    set onframe(f) { onframe = f; },
    seek(T) { if (T !== state.want) active = clock; state.want = T; },
    jump(T) { state.want = state.T = T; active = clock; renderer.shadowMap.needsUpdate = true; draw(T); },
    split(px) { shared.uSplit.value = px === null ? -1 : px * ratio; },
    start() { if (running) return; running = true; active = clock; need = 2; last = performance.now(); requestAnimationFrame(frame); },
    stop() { running = false; },
    wake() { active = clock; need = 2; },
    point(x, y) { active = clock; pointer.set((x / W) * 2 - 1, 1 - (y / Hh) * 2); },
    hover(p) { for (const o of Object.values(parts)) o.over = p && o.chapter && o.chapter === p.chapter; },
    dispose() { running = false; watch.disconnect(); renderer.dispose(); },
    renderer, scene, camera, shared, view(t) { viewT = t; }, tint(...c) { keepTint = true; shared.uBeforeTint.value.setRGB(...c); },
  };
}
