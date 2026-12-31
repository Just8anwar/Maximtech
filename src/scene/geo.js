// Small geometry kit. Everything is built in the PC's own axes, so dust knows which way is up.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry,
  Matrix4, Mesh, Path, Shape, TubeGeometry, Vector2, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Phones get the same shapes with fewer corners. */
let fine = true;
export const setFine = v => { fine = v; };
export const TAU = Math.PI * 2;
export const v3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

export function rand(seed = 1) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export const box = (w, h, d) => new BoxGeometry(w, h, d);
export const rbox = (w, h, d, r = 0.02, seg = 2) => new RoundedBoxGeometry(w, h, d, fine ? seg : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (r, h, seg = 24, r2 = r) => new CylinderGeometry(r, r2, h, seg);

/** Extruded outline in XY, centered on z, with a small bevel that catches the light. */
export function plate(shape, depth, bevel = 0.008, curve = 18, bevelSegments = 1) {
  const g = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel,
    bevelSegments: fine ? bevelSegments : 1, curveSegments: fine ? curve : Math.max(2, Math.round(curve * 0.45)), steps: 1,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

export function rectShape(w, h, r = 0, cx = 0, cy = 0) {
  const s = new Shape(), x = cx - w / 2, y = cy - h / 2;
  if (!r) return s.moveTo(x, y).lineTo(x + w, y).lineTo(x + w, y + h).lineTo(x, y + h).closePath() ?? s;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export function polyShape(points) { const s = new Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }
export function hole(shape, x, y, r) { const p = new Path(); p.absarc(x, y, r, 0, TAU, true); shape.holes.push(p); return shape; }
export function slot(shape, x, y, w, h, r = Math.min(w, h) / 2) {
  const p = new Path(), q = rectShape(w, h, r * 0.99, x, y);
  p.setFromPoints(q.getPoints(fine ? 4 : 2).reverse()); shape.holes.push(p); return shape;
}
export const tube = (points, r, seg = 40, radial = 8) => new TubeGeometry(new CatmullRomCurve3(points, false, "centripetal"), fine ? seg : Math.ceil(seg * 0.7), r, fine ? radial : Math.min(radial, 7), false);
export const lathe = (pts, seg = 48) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg);

/** Same, for profiles written from the top of the axis outward. */
export const dome = (pts, seg) => lathe([...pts].reverse(), seg);

/** Collects geometry per material and merges it, so a detailed part costs only a few draw calls. */
export class Builder {
  constructor(tilt = null) { this.bins = new Map(); this.tilt = tilt; }
  add(geo, material, { c = 0xffffff, at = [0, 0, 0], rot = [0, 0, 0], s = 1, m = null } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    const mat = new Matrix4();
    if (m) mat.copy(m);
    else {
      const o = tmp; o.position.set(...at); o.rotation.set(...rot); o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.updateMatrix(); mat.copy(o.matrix);
    }
    g.applyMatrix4(mat);
    if (this.tilt) g.applyMatrix4(this.tilt);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), k = new Color(c);
    for (let i = 0; i < n; i++) k.toArray(col, i * 3);
    g.setAttribute("color", new BufferAttribute(col, 3));
    if (!g.attributes.uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(n * 2), 2));
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(name)) g.deleteAttribute(name);
    g.morphAttributes = {};
    (this.bins.get(material) ?? this.bins.set(material, []).get(material)).push(g);
    return this;
  }
  build(materials, name = "") {
    const group = new Group(); group.name = name;
    for (const [key, list] of this.bins) {
      const g = mergeGeometries(list, false);
      list.forEach(x => x.dispose());
      const mesh = new Mesh(g, materials(key));
      mesh.name = key; mesh.castShadow = key !== "glass"; mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}
const tmp = new Group();

/** One curved, twisted, tapered fan blade as a closed sheet. Axis of the fan is Z. */
export function blade({ r0, r1, chord0, chord1, sweep, pitch0, pitch1, thick, rows = 9, cols = 7 }) {
  const pos = [], idx = [], uv = [];
  const at = (i, j, side) => {
    const u = i / rows, v = j / cols, r = r0 + (r1 - r0) * u;
    const chord = chord0 + (chord1 - chord0) * u, pitch = pitch0 + (pitch1 - pitch0) * u;
    const lead = sweep * u * u, a = lead + (v - 0.5) * chord;
    const camber = Math.sin(v * Math.PI) * 0.035 * (0.6 + 0.4 * u);
    const t = thick * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.95)) * (1 - 0.35 * u) * side;
    return [Math.cos(a) * r, Math.sin(a) * r, (v - 0.5) * pitch + camber + t];
  };
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { pos.push(...at(i, j, side)); uv.push(i / rows, j / cols); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = base + i * (cols + 1) + j, b = a + cols + 1;
      side > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  // close the tip
  const n = (rows + 1) * (cols + 1);
  for (let j = 0; j < cols; j++) { const a = rows * (cols + 1) + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
