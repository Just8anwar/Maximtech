// All sound is made here, from filtered noise and a few soft tones. No audio files.
export function createSound() {
  const ctx = new AudioContext(), out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = noise.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 2.6 + w * 0.12; }
  const layer = (type, freq, q) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start();
    return { f, g };
  };
  const room = layer("lowpass", 260, 0.4), air = layer("bandpass", 2600, 0.7), fan = layer("bandpass", 420, 1.1);
  const to = (p, v, t = 0.12) => p.setTargetAtTime(v, ctx.currentTime, t);
  const tone = (freq, when, len, gain) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = freq; const t = ctx.currentTime + when;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
  };
  let on = false, last = 0;
  return {
    toggle() { on = !on; ctx.resume(); to(out.gain, on ? 0.55 : 0, 0.2); return on; },
    follow({ T, clean, speed, fan: rpm = 0 }) {
      if (!on) return;
      to(room.g.gain, 0.16); to(fan.g.gain, 0.05 + rpm * 0.2); to(fan.f.frequency, 240 + rpm * 420, 0.3);
      to(air.g.gain, clean > 0 && clean < 1 ? Math.min(0.5, Math.abs(speed) * 1.6) : 0, 0.06); to(air.f.frequency, 1700 + clean * 2400);
      if (last < 8.12 && T >= 8.12) { tone(196, 0, 1.6, 0.16); tone(293.7, 0.1, 1.8, 0.12); tone(392, 0.22, 2.2, 0.1); }
      for (let c = 2; c < 8; c++) if (last < c && T >= c) tone(110, 0, 0.12, 0.2);
      last = T;
    },
  };
}
