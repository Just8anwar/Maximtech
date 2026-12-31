// Everything around the PC: backdrop, floor, soft boxes for reflections, floating dust.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending,
  PlaneGeometry, PMREMGenerator, Points, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3,
} from "three";
import { rand } from "./geo.js";
import { dot } from "./textures.js";
import { shared } from "./materials.js";

/** A photo studio made of soft boxes. Only its reflection is ever seen. */
export function studioLight(renderer) {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(20, 24, 12), new MeshBasicMaterial({ color: 0x0d0e0f, side: BackSide })));
  const soft = (w, h, x, y, z, power, tint = 0xffffff) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) }));
    m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m);
  };
  soft(9, 5, -2, 11, 5, 5.5);                    // big box above
  soft(2.2, 9, -11, 4, 6, 6, 0xfff1df);          // tall strip, left
  soft(1.4, 9, 11, 4, 1, 5, 0xe6f0ff);           // tall strip, right
  soft(7, 1.2, 3, 2.5, 13, 2.2);                 // low band in front
  soft(13, 7, 5, 6, 15, 1.15);                    // wide and gentle, behind the camera
  soft(6, 3, 6, 7, -11, 3, 0xe6f0ff);            // from behind
  const floor = new Mesh(new BoxGeometry(30, 0.1, 30), new MeshBasicMaterial({ color: 0x1b1a19 })); floor.position.y = -4; s.add(floor);
  const gen = new PMREMGenerator(renderer), map = gen.fromScene(s, 0.02).texture;
  gen.dispose(); return map;
}

/** Full-screen gradient. Left of the split line it is the old room, right of it the studio. */
export function backdrop() {
  const uniforms = {
    uSplit: shared.uSplit, uRoom: { value: 0 }, uSize: { value: new Vector2(1, 1) }, uSpot: { value: new Vector2(0.6, 0.5) }, uDim: { value: 1 }, uOldDim: { value: 1 },
    uD0: { value: new Color("#5b5043") }, uD1: { value: new Color("#100e0c") }, uL0: { value: new Color("#fbfcfc") }, uL1: { value: new Color("#c3cbcf") },
  };
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: /* glsl */ `uniform vec2 uSize, uSpot; uniform float uSplit, uRoom, uDim, uOldDim; uniform vec3 uD0, uD1, uL0, uL1;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 p = gl_FragCoord.xy / uSize - uSpot; p.x *= min(uSize.x / uSize.y, 1.7);
        float r = smoothstep(.0, 1.05, length(p * vec2(.95, 1.15)));
        float old = step(gl_FragCoord.x, uSplit);
        vec3 dark = mix(uD0, uD1, r) * mix(uDim, uOldDim, old), light = mix(uL0, uL1, r);
        float k = uRoom * (1. - old);
        gl_FragColor = vec4(mix(dark, light, k), 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 160.;
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.uniforms = uniforms;
  return m;
}

/** The floor fades into the backdrop, so there is no horizon and no edge. */
export function buildFloor() {
  const u = { uRoom: { value: 0 }, uFloorClean: { value: 0 } };
  const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, transparent: true });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = "varying vec3 vW; uniform sampler2D uNoise; uniform float uSplit, uRoom, uFloorClean; uniform vec3 uBeforeTint, uDust;\n" + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float before = step(gl_FragCoord.x, uSplit), room = uRoom * (1. - before);
        vec4 a = texture2D(uNoise, vW.xz * .07), b = texture2D(uNoise, vW.xz * .43), c = texture2D(uNoise, vW.xz * 1.7);
        float foot = smoothstep(.0, .5, max(abs(vW.x) - 2.05, abs(vW.z) - 1.0));
        float dusty = clamp(.3 + a.r * .55 + (b.r - .5) * .35 + (c.g - .5) * .16, 0., 1.) * foot * (1. - uFloorClean * (1. - before));
        dusty = max(dusty, b.a * .5 * foot * (1. - uFloorClean * (1. - before)));
        vec3 old = mix(vec3(.030, .027, .024), uDust * .42, dusty * .62);
        diffuseColor.rgb = mix(old, vec3(.80, .83, .85), room);
        diffuseColor.a = 1. - smoothstep(3.4, 9.5, length(vW.xz * vec2(.82, 1.) - vec2(0., .6)));`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(.46, 1., dusty), .5, room);")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * uBeforeTint * 1.3, before);");
  };
  const floor = new Mesh(new PlaneGeometry(26, 22), mat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = -5; floor.userData.uniforms = u;
  return floor;
}

/** Dust hanging in the air, lit where the beam passes. */
export function motes(count) {
  const r = rand(11), pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos.set([(r() - 0.5) * 11, r() * 6.5, -2 + r() * 10], i * 3); seed[i] = r(); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("aSeed", new BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uPx: { value: 1 }, uAmount: { value: 1 }, uMap: { value: dot() } };
  const p = new Points(g, new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `attribute float aSeed; uniform float uTime, uPx; varying float vA;
      void main(){ vec3 p = position; float t = uTime * (.05 + aSeed * .07) + aSeed * 40.;
        p += vec3(sin(t * 1.3 + aSeed * 9.) * .5, sin(t + aSeed * 20.) * .4, cos(t * .9 + aSeed * 5.) * .5);
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        float beam = exp(-pow((p.x + p.y * .62 - 2.4) * .55, 2.));
        vA = (.12 + beam) * (.35 + .65 * sin(t * 6. + aSeed * 50.) * .5 + .3) * smoothstep(.6, 2.2, -mv.z);
        gl_PointSize = min(uPx * (.012 + aSeed * aSeed * .03) / max(.4, -mv.z), 14.); }`,
    fragmentShader: "uniform sampler2D uMap; uniform float uAmount; varying float vA; void main(){ gl_FragColor = vec4(vec3(1., .87, .7), texture2D(uMap, gl_PointCoord).a * vA * uAmount * .5); }",
  }));
  p.frustumCulled = false; p.userData.uniforms = uniforms; return p;
}

/** The puff that leaves a part while it is cleaned. A pure function of progress, so it also runs backwards. */
export function puff(count) {
  const r = rand(31), pos = new Float32Array(count * 3), dir = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos.set([(r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2], i * 3);
    dir.set([r() - 0.5, r() - 0.5, r() - 0.5], i * 3); seed[i] = r();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("aDir", new BufferAttribute(dir, 3)); g.setAttribute("aSeed", new BufferAttribute(seed, 1));
  const uniforms = { uP: { value: 0 }, uPx: { value: 1 }, uBox: { value: new Vector3(1, 1, 1) }, uWind: { value: new Vector3(1, 0.2, 0) }, uMap: { value: dot() } };
  const p = new Points(g, new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: NormalBlending,
    vertexShader: /* glsl */ `attribute vec3 aDir; attribute float aSeed; uniform float uP, uPx; uniform vec3 uBox, uWind; varying float vA; varying float vC;
      void main(){
        float start = (dot(position * uBox, normalize(uWind)) / length(uBox) * .5 + .5) * .5 + aSeed * .12;
        float t = clamp((uP - start) / .42, 0., 1.), e = 1. - pow(1. - t, 2.4);
        vec3 p = position * uBox + (uWind * (.5 + aSeed) + aDir * 1.5) * e;
        p += vec3(sin(t * 5. + aSeed * 30.), cos(t * 4. + aSeed * 17.), sin(t * 3.3 + aSeed * 11.)) * .16 * t; p.y -= t * t * .35;
        vec4 mv = viewMatrix * (vec4(modelMatrix[3].xyz + p, 1.)); gl_Position = projectionMatrix * mv;
        bool soft = aSeed > .86;
        vA = sin(3.1416 * min(1., t * 1.02)) * (soft ? .10 : .75); if (t <= 0. || t >= 1.) vA = 0.;
        vC = fract(aSeed * 31.);
        gl_PointSize = min(uPx * (soft ? .3 + t * .5 : .006 + vC * .018) / max(.3, -mv.z), 220.); }`,
    fragmentShader: "uniform sampler2D uMap; varying float vA; varying float vC; void main(){ gl_FragColor = vec4(mix(vec3(.62,.55,.46), vec3(.86,.8,.7), vC), texture2D(uMap, gl_PointCoord).a * vA); if (gl_FragColor.a < .004) discard; }",
  }));
  p.frustumCulled = false; p.renderOrder = 8; p.userData.uniforms = uniforms; return p;
}

/** A shaft of light, only there to show how much dust is in the room. */
export function beam() {
  const uniforms = { uAmount: { value: 1 }, uTime: { value: 0 }, uNoise: shared.uNoise };
  const m = new Mesh(new PlaneGeometry(9, 15), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vUv; uniform float uAmount, uTime; uniform sampler2D uNoise;
      void main(){
        float x = (vUv.x - .5) * 2. / mix(1., .34, vUv.y);
        float core = pow(max(0., 1. - x * x), 1.6), slats = .72 + .28 * smoothstep(-.2, .5, sin(x * 13.));
        float haze = .55 + .9 * texture2D(uNoise, vec2(vUv.x * .5, vUv.y * .35 - uTime * .004) + uTime * .003).r;
        float a = core * slats * haze * smoothstep(.02, .55, vUv.y) * smoothstep(1., .8, vUv.y);
        gl_FragColor = vec4(vec3(1., .83, .62) * a * uAmount * .3, 1.);
      }`,
  }));
  m.position.set(-2.6, 4.6, -1.7); m.rotation.set(-0.1, 0.35, -0.62); m.renderOrder = -4; m.userData.uniforms = uniforms;
  return m;
}
