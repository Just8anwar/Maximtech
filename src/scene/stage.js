import {
  ACESFilmicToneMapping, Box3, BoxGeometry, Color, DirectionalLight, Euler, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap,
  PerspectiveCamera, PointLight, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from "three";
import { createLibrary, newDirt, shared } from "./materials.js";
import { FAN_Y, buildBoard, buildCPU, buildCables, buildCase, buildCooler, buildDoor, buildFan, buildGPU, buildRAM, buildSSD, pasteNoise } from "./parts.js";
import { backdrop, beam, buildFloor, motes, puff, studioLight } from "./room.js";
import { bump, cameraPath, clamp01, inn, io, lerp, out, seg } from "./timeline.js";

const HERO = [0.1, 2.5, 4.3];
const pause = () => new Promise(r => setTimeout(r));

export async function createStage(canvas, { low = false, centered = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  let ratio = Math.min(devicePixelRatio, low ? 1.5 : 2);
  const detail = low ? { high: false, curve: 20, round: 40, blade: 5 } : { high: true, curve: 32, round: 64, blade: 9 };

  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 60);
  scene.environment = studioLight(renderer);
  const back = backdrop(), floor = buildFloor(), air = motes(low ? 140 : 340), burst = puff(low ? 420 : 1100), shaft = beam();
  scene.add(back, floor, air, burst, shaft);

  const sun = new DirectionalLight(0xffffff, 2.4); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.normalBias = 0.022; sun.shadow.bias = -0.0002; sun.shadow.radius = low ? 2.5 : 4;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5.5, bottom: -4, near: 1, far: 26 });
  const rim = new DirectionalLight(0xdfeaff, 1), fill = new HemisphereLight(0xfff4e6, 0x3a332b, 0.3), lamp = new PointLight(0xffe2ba, 0, 6, 1.6);
  lamp.position.set(-0.4, 4.2, 0.5);
  scene.add(sun, sun.target, rim, rim.target, fill, lamp);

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
  const gpu = part("gpu", newDirt(0.55, [1, 0, 0], -1.6, 1.6), m => buildGPU(m, detail), [-0.65, 2.29, -0.18], { chapter: "gpu" }); await pause();
  const rams = [-0.28, 0].map((x, i) => part("ram" + i, newDirt(0.5, [0, 1, 0], -0.75, 0.75), m => buildRAM(m), [x, 3.4, -0.62], { chapter: "ram" }));
  const cooler = part("cooler", newDirt(0.6, [0, 1, 0], -0.7, 0.7), m => buildCooler(m, detail), [-1.1, 3.35, 0.07], { chapter: "cpu" }); await pause();
  const cpuDirt = newDirt(0.12, [1, 0, 0], -0.3, 0.3), cpu = part("cpu", cpuDirt, m => buildCPU(m, cpuDirt), [-1.1, 3.35, -0.835], { chapter: "cpu" });
  const ssdDirt = newDirt(0.5, [1, 0, 0], -0.5, 0.5), ssd = part("ssd", ssdDirt, m => buildSSD(m, ssdDirt), [-1.02, 2.64, -0.81], { chapter: "ssd" }); await pause();

  /* ---- invisible boxes to point at ---- */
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
    { t: 2.0, look: [0, 2.4, 2.4], yaw: 20, pitch: 8, fit: [2.2, 2.2] },
  ]);

  const list = Object.values(parts);
  /* ---- choreography: position of everything at time T ---- */
  const e = new Euler(), q0 = new Quaternion(), q1 = new Quaternion(), v = new Vector3(), w = new Vector3();
  const pointer = new Vector2(), soft = new Vector2();
  function fly(p, T, { from, to, hero, rot, scale = 1, park, back: [b0, b1] = [7.2, 7.8] }) {
    const k = io(seg(T, from, from + 0.28)), away = io(seg(T, to, to + 0.24)), home = io(seg(T, b0, b1));
    const kz = out(seg(T, from, from + 0.24)), kxy = io(seg(T, from + 0.05, from + 0.28));
    v.set(lerp(p.rest.x, hero[0], kxy), lerp(p.rest.y, hero[1], kxy), lerp(p.rest.z, hero[2], kz));
    w.set(p.rest.x + park[0], p.rest.y + park[1], p.rest.z + park[2]);
    v.lerp(w, away).lerp(p.rest, home);
    const show = k * (1 - away);
    p.show = show;
    v.y += Math.sin(clock * 0.9 + p.rest.y * 3) * 0.018 * show;
    p.holder.position.copy(v);
    e.set(rot[0] - soft.y * 0.16, rot[1] + p.spin + soft.x * 0.3, rot[2]); q1.setFromEuler(e);
    p.holder.quaternion.copy(q0.identity()).slerp(q1, show);
    p.holder.scale.setScalar(lerp(1, scale, show) * (1 + p.hover * 0.025));
  }
  let clock = 0;
  const state = { T: 0, want: 0, part: null, clean: 0, speed: 0 };
  const room = ['#5b5043', '#100e0c', '#7d878c', '#1c2124'].map(c => new Color(c));
  const angle = { front: 0, gpu: 0, cpu: 0 };

  function pose(T) {
    // the opening: the panel swings on its rear hinge, then slides out of the way
    door.holder.rotation.y = -io(seg(T, 0.12, 0.62)) * 1.95 * (1 - io(seg(T, 7.75, 8.0)));
    door.holder.visible = T < 1.02 || T > 7.6;

    // fans
    const f = io(seg(T, 1.4, 1.62));
    fans.forEach((p, i) => {
      const lead = i === 1 ? 0 : 0.05 + i * 0.02, side = i - 1;
      fly(p, T, {
        from: 1.0 + lead, to: 1.92, scale: i === 1 ? 1.1 : 1,
        hero: i === 1 ? H : [H[0] + 1.2 + 0.35 * i, H[1] + 0.95 * side + 0.05, H[2] - 1.5 - i * 0.3],
        rot: [0, -Math.PI / 2 + 0.42 - io(seg(T, 1.2, 1.9)) * 0.9, side * 0.2 + 0.04],
        park: [1.7, 0.1 * side, 0.5],
      });
      p.dirt.uClean.value = i === 1 ? f : io(seg(T, 1.5 + i * 0.04, 1.75 + i * 0.04));
    });
    rear.dirt.uClean.value = io(seg(T, 1.6, 1.85));

    // room
    const wake = seg(T, 0.05, 0.9);
    const better = seg(T, 1.3, 7.2), bu = back.userData.uniforms;   // the room itself gets cleaner as we go
    bu.uDim.value = lerp(1, 0.92, wake); bu.uD0.value.copy(room[0]).lerp(room[2], better); bu.uD1.value.copy(room[1]).lerp(room[3], better);
    sun.intensity = lerp(3.1, 3.4, wake); sun.color.setRGB(1, lerp(0.84, 0.93, wake), lerp(0.64, 0.84, wake));
    scene.environmentIntensity = lerp(0.34, 0.55, wake); fill.intensity = 0.12; rim.intensity = lerp(2.2, 2.6, wake);
    air.userData.uniforms.uAmount.value = lerp(1, 0.6, wake);

    // the puff follows whichever part is being cleaned
    const puffs = [[1.36, 1.66, fans[1], [0.72, 0.72, 0.2], [0.7, 0.75, 0.9]]];
    state.clean = 0; burst.visible = false;
    for (const [a, b, p, size, wind] of puffs) if (T > a && T < b) {
      const u = burst.userData.uniforms; burst.visible = true; state.clean = seg(T, a, b);
      u.uP.value = state.clean; burst.position.copy(p.holder.position); u.uBox.value.set(...size); u.uWind.value.set(...wind);
    }
    shaft.userData.uniforms.uAmount.value = (1 - io(seg(T, 0.55, 1.0)));
    // the part in hand stays bright, everything behind it steps back
    let lead = 0; for (const p of list) lead = Math.max(lead, p.show || 0);
    for (const p of list) p.dirt.uFocus.value = lerp(1, 0.3, lead * (1 - (p.show || 0))) * (1 + 0.45 * (p.show || 0) * p.dirt.uClean.value);
    angle.front = lerp(0.12, 2.2, io(seg(T, 1.55, 1.8)));
  }

  /* ---- drawing ---- */
  let W = 0, Hh = 0, aspect = 1, need = 2, last = 0, slow = 0, running = false;
  function size() {
    const w0 = canvas.clientWidth, h0 = canvas.clientHeight; if (!w0 || !h0) return;
    W = w0; Hh = h0; aspect = W / Hh; renderer.setPixelRatio(ratio); renderer.setSize(W, Hh, false);
    const px = Hh * ratio; air.userData.uniforms.uPx.value = burst.userData.uniforms.uPx.value = px;
    back.userData.uniforms.uSize.value.set(W * ratio, Hh * ratio); need = 2;
  }
  const flat = new Vector3();
  function draw(T) {
    pose(T);
    const c = path(T, aspect, centered);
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
    clock += dt;
    const before = state.T; state.T += (state.want - state.T) * (1 - Math.exp(-7 * dt)); if (Math.abs(state.want - state.T) < 0.0002) state.T = state.want;
    state.speed = (state.T - before) / dt;
    soft.lerp(pointer, 1 - Math.exp(-5 * dt));
    for (const p of Object.values(parts)) { if (!p.grab) { p.spinV *= Math.exp(-2.2 * dt); p.spin += p.spinV * dt; p.spin *= Math.exp(-0.7 * dt); } p.hover += ((p.over ? 1 : 0) - p.hover) * (1 - Math.exp(-10 * dt)); }
    for (const f of fans) f.obj.userData.rotor.rotation.x += angle.front * dt * 6;
    rear.obj.userData.rotor.rotation.x += angle.front * dt * 6;
    air.userData.uniforms.uTime.value = shaft.userData.uniforms.uTime.value = clock;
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
    seek(T) { state.want = T; },
    jump(T) { state.want = state.T = T; draw(T); },
    split(px) { shared.uSplit.value = px === null ? -1 : px * ratio; },
    start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); },
    stop() { running = false; },
    point(x, y) { pointer.set((x / W) * 2 - 1, 1 - (y / Hh) * 2); },
    hover(p) { for (const o of Object.values(parts)) o.over = p && o.chapter && o.chapter === p.chapter; },
    dispose() { running = false; watch.disconnect(); renderer.dispose(); },
    renderer, scene, camera, shared,
  };
}
