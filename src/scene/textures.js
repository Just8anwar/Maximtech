import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace } from "three";
import { rand } from "./geo.js";

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** Tileable noise: R broad patches, G medium clumps, B fine grain, A stray fibres. Drives all dust and all surface wear. */
export function noiseTexture(size = 256) {
  const next = rand(7), out = new Uint8Array(size * size * 4);
  const layer = (cells) => {
    const g = Float32Array.from({ length: cells * cells }, next), s = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = (x / size) * cells, fy = (y / size) * cells, x0 = fx | 0, y0 = fy | 0, tx = s(fx - x0), ty = s(fy - y0);
      const at = (a, b) => g[(b % cells) * cells + (a % cells)];
      return (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
    };
  };
  const a = [layer(4), layer(8), layer(16)], b = [layer(16), layer(32), layer(64)], c = [layer(128), layer(64)];
  const pen = canvas(size, size).getContext("2d");
  pen.fillStyle = "#000"; pen.fillRect(0, 0, size, size);
  pen.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = next() * size, y = next() * size, r = 8 + next() * 22, t = next() * 6.28, bend = 0.5 + next() * 1.4;
    pen.strokeStyle = `rgba(255,255,255,${0.35 + next() * 0.6})`; pen.lineWidth = 0.7 + next() * 0.7;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { pen.beginPath(); pen.arc(x + ox, y + oy, r, t, t + bend); pen.stroke(); }
  }
  const hair = pen.getImageData(0, 0, size, size).data;
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
    out[i] = 255 * (a[0](x, y) * 0.55 + a[1](x, y) * 0.3 + a[2](x, y) * 0.15);
    out[i + 1] = 255 * (b[0](x, y) * 0.5 + b[1](x, y) * 0.3 + b[2](x, y) * 0.2);
    out[i + 2] = 255 * (c[0](x, y) * 0.6 + next() * 0.4);
    out[i + 3] = hair[i];
  }
  const t = new DataTexture(out, size, size, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** Circuit board: copper lanes under solder mask, vias, silkscreen. One texture serves every board. */
export function boardTexture(size = 1024) {
  const c = canvas(size, size), p = c.getContext("2d"), r = rand(21), g = size / 128;
  p.fillStyle = "#15211f"; p.fillRect(0, 0, size, size);
  p.lineCap = p.lineJoin = "round";
  for (let i = 0; i < 26; i++) {
    let x = Math.round(r() * 128) * g, y = Math.round(r() * 128) * g;
    const n = 3 + ((r() * 7) | 0), vertical = r() > 0.5, lengths = [10 + r() * 40, 4 + r() * 10, 10 + r() * 30].map(v => Math.round(v) * g), turn = r() > 0.5 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const o = k * g * 1.5; let px = x + (vertical ? o : 0), py = y + (vertical ? 0 : o);
      p.strokeStyle = "#22352f"; p.lineWidth = g * 0.62; p.beginPath(); p.moveTo(px, py);
      if (vertical) { py += lengths[0]; p.lineTo(px, py); px += lengths[1] * turn; py += lengths[1]; p.lineTo(px, py); py += lengths[2]; p.lineTo(px, py); }
      else { px += lengths[0]; p.lineTo(px, py); px += lengths[1]; py += lengths[1] * turn; p.lineTo(px, py); px += lengths[2]; p.lineTo(px, py); }
      p.stroke(); p.fillStyle = "#8d7a4c"; p.beginPath(); p.arc(px, py, g * 0.62, 0, 7); p.fill();
      p.fillStyle = "#0b100f"; p.beginPath(); p.arc(px, py, g * 0.26, 0, 7); p.fill();
    }
  }
  for (let i = 0; i < 260; i++) { p.fillStyle = r() > 0.5 ? "#75683f" : "#263a34"; p.beginPath(); p.arc(r() * size, r() * size, g * (0.22 + r() * 0.25), 0, 7); p.fill(); }
  p.strokeStyle = p.fillStyle = "rgba(214,222,214,.62)"; p.lineWidth = g * 0.28; p.font = `600 ${g * 2.3}px Archivo, sans-serif`;
  for (let i = 0; i < 46; i++) {
    const x = r() * size, y = r() * size, w = (2 + r() * 6) * g, h = (2 + r() * 4) * g;
    if (r() > 0.45) p.strokeRect(x, y, w, h);
    p.fillText("CRLQUD"[(r() * 6) | 0] + ((r() * 400) | 0), x, y - g * 0.8);
  }
  return finish(c, true);
}

function finish(c, repeat = false) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Small printed or etched label. `draw` gets a 2D pen already scaled to the given units. */
export function label(w, h, draw) { const c = canvas(w, h), p = c.getContext("2d"); draw(p, w, h); return finish(c); }

/** Soft round dot for dust. */
export function dot() {
  const c = canvas(64, 64), p = c.getContext("2d"), g = p.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
  p.fillStyle = g; p.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
}
