import { MathUtils, Vector3 } from "three";

export const clamp01 = v => Math.min(1, Math.max(0, v));
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const io = t => t * t * t * (t * (t * 6 - 15) + 10);
export const out = t => 1 - Math.pow(1 - t, 3);
export const inn = t => t * t * t;
export const lerp = MathUtils.lerp;
export const bump = (t, a, b, c, d) => io(seg(t, a, b)) * (1 - io(seg(t, c, d)));

/** Where the subject may sit on the screen. The rest belongs to the text. */
export function layout(aspect) {
  const tall = aspect < 0.9, mid = !tall && aspect < 1.25;
  return {
    tall,
    intro: tall ? { w: 0.98, h: 0.5, x: 0, y: -0.045 } : { w: mid ? 0.55 : 0.6, h: 0.9, x: 0.19, y: 0.0 },
    side: tall ? { w: 0.94, h: 0.4, x: 0, y: 0.235 } : { w: mid ? 0.48 : 0.52, h: 0.8, x: mid ? 0.24 : 0.2, y: 0 },
    end: tall ? { w: 0.96, h: 0.56, x: 0, y: -0.02 } : { w: 0.8, h: 0.74, x: 0, y: -0.06 },
    full: tall ? { w: 0.98, h: 0.6, x: 0, y: 0.03 } : { w: 0.9, h: 0.84, x: 0, y: 0 },
  };
}

const D = Math.PI / 180;
/** Turns a list of shots into one smooth camera path. A shot either frames a subject (`fit`) or names a place to stand (`from`). */
export function cameraPath(shots) {
  const p = new Vector3(), q = new Vector3();
  let solved = [], key = "";
  const solve = (aspect, centered) => {
    const lay = layout(aspect); if (centered) { lay.side = { w: 0.8, h: 0.84, x: 0, y: 0 }; lay.end = { w: 0.86, h: 0.9, x: 0, y: 0 }; }
    solved = shots.map(s => {
      const fov = s.fov ?? 30, place = lay[s.lay ?? "side"], tan = Math.tan((fov / 2) * D);
      const look = new Vector3(...s.look), from = new Vector3();
      if (s.from) from.set(...s.from);
      else {
        const away = Math.max(s.fit[1] / (tan * place.h), s.fit[0] / (tan * aspect * place.w));
        const yaw = s.yaw * D, pitch = s.pitch * D;
        from.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(away).add(look);
      }
      const wide = s.from && aspect < 1 ? Math.min(82, fov * 1.35) : fov;
      return [s.t, from.x, from.y, from.z, look.x, look.y, look.z, wide, place.x, place.y];
    });
  };
  const v = new Array(9);
  return (t, aspect, centered = false) => {
    const k = aspect.toFixed(3) + centered; if (k !== key) { solve(aspect, centered); key = k; }
    let i = 0; while (i < solved.length - 2 && t > solved[i + 1][0]) i++;
    const a = solved[i], b = solved[i + 1], z = solved[Math.max(0, i - 1)], c = solved[Math.min(solved.length - 1, i + 2)];
    const h = b[0] - a[0], u = clamp01((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
    for (let n = 1; n < 10; n++) {
      // cubic Hermite with slopes that never overshoot
      const d = (b[n] - a[n]) / h, d0 = i > 0 ? (a[n] - z[n]) / (a[0] - z[0]) : 0, d1 = i < solved.length - 2 ? (c[n] - b[n]) / (c[0] - b[0]) : 0;
      const m0 = d0 * d <= 0 ? 0 : (2 * d0 * d) / (d0 + d), m1 = d1 * d <= 0 ? 0 : (2 * d1 * d) / (d1 + d);
      v[n - 1] = (2 * u3 - 3 * u2 + 1) * a[n] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[n] + (u3 - u2) * h * m1;
    }
    p.set(v[0], v[1], v[2]); q.set(v[3], v[4], v[5]);
    return { pos: p, look: q, fov: v[6], x: v[7], y: v[8] };
  };
}
