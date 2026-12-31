import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3 } from "three";
import { boardTexture, noiseTexture } from "./textures.js";

/**
 * Every surface carries its own dust. Dust settles on faces that point up, gathers in clumps, holds fibres,
 * dulls metal, and is wiped off along one direction as `uClean` goes from 0 to 1. Nothing is stored, so scrolling back brings it all back.
 *
 * `uSplit` is a vertical line on the screen: left of it the scene is shown as it was before, right of it as it is now.
 */
export const shared = {
  uNoise: { value: null }, uSplit: { value: -1 }, uDust: { value: new Color("#a1978b") }, uBeforeDirt: { value: 1 },
  uBeforeTint: { value: new Color(0.2, 0.165, 0.125) }, uGlow: { value: 0 }, uFinal: { value: 0 },
};

export const newDirt = (film = 0.4, dir = [1, 0, 0], from = -1, to = 1) => ({
  uClean: { value: 0 }, uFilm: { value: film }, uWipe: { value: new Vector3(...dir).normalize() }, uRange: { value: new Vector2(from, to) }, uFocus: { value: 1 },
});

const VERT_HEAD = "varying vec3 vP0; varying vec3 vN0;\n";
const FRAG_HEAD = /* glsl */ `
varying vec3 vP0; varying vec3 vN0;
uniform sampler2D uNoise; uniform float uSplit, uClean, uFilm, uGlow, uBeforeDirt, uFocus, uFinal; uniform vec3 uDust, uWipe, uBeforeTint; uniform vec2 uRange;
float gBefore, gDirt, gGrit; vec4 gN;
void findDust() {
  gBefore = step(gl_FragCoord.x, uSplit);
  vec3 a = abs(vN0);
  vec2 p = a.y > .62 ? vP0.xz : (a.x > a.z ? vP0.zy : vP0.xy);
  vec4 wide = texture2D(uNoise, p * .31 + .13), tight = texture2D(uNoise, p * 1.37);
  gN = tight;
  float up = smoothstep(.0, .8, normalize(vN0).y);
  // a thin even film on upright faces, a thick soft blanket on top of things
  float film = uFilm * (.2 + .5 * wide.r * wide.r + .3 * (wide.g - .5) + .14 * (tight.r - .5));
  float heap = up * (.80 + .22 * (tight.g - .5) + .18 * (wide.g - .5));
  float d = clamp(max(film, heap) + film * up * .2, 0., .96);
  d = max(d, tight.a * .55 * smoothstep(.1, .5, film + up));
  float w = (dot(vP0, uWipe) - uRange.x) / (uRange.y - uRange.x);
  float cleaned = max(uClean, uFinal * (1. - gBefore)), edge = cleaned * 1.5 - .25;
  float keep = smoothstep(edge - .14, edge + .08, w + (tight.g - .5) * .3 + (wide.g - .5) * .2);
  keep *= 1. - smoothstep(.95, 1., cleaned);
  gDirt = d * mix(keep, 1., gBefore * uBeforeDirt);
  gGrit = tight.b;
}
`;

function dress(material, dirt) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, shared, dirt);
    shader.vertexShader = VERT_HEAD + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP0 = position; vN0 = normal;");
    shader.fragmentShader = FRAG_HEAD + shader.fragmentShader
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        findDust();
        diffuseColor.rgb = mix(diffuseColor.rgb, uDust * (.72 + .3 * gGrit), gDirt);
        #ifdef PANE
          diffuseColor.a = mix(diffuseColor.a, .5, gDirt * .8);
        #endif`)
      .replace("#include <roughnessmap_fragment>", /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = mix(clamp(roughnessFactor + (gN.g - .5) * .14, .03, 1.), 1., clamp(gDirt * 1.4, 0., 1.));`)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - clamp(gDirt * 1.3, 0., 1.);")
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        normal = normalize(normal + (vec3(gN.g, gN.b, gN.r) - .5) * .34 * gDirt);`)
      .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
        #ifdef LIT
          totalEmissiveRadiance *= uGlow * (1. - gBefore * uBeforeDirt);
        #endif`)
      .replace("#include <opaque_fragment>", /* glsl */ `#include <opaque_fragment>
        
        #ifdef LIT
          gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * uBeforeTint, gBefore * uBeforeDirt);
        #else
          gl_FragColor.rgb *= uFocus; gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * uBeforeTint, gBefore);
        #endif`);
  };
  material.customProgramCacheKey = () => "dust" + Object.keys(material.defines ?? {}).join();
  return material;
}

/** Materials of the PC. One set per part, because each part is cleaned at its own time. */
export function createLibrary({ boardSize = 1024 } = {}) {
  shared.uNoise.value = noiseTexture();
  const board = boardTexture(boardSize);
  board.repeat.set(0.4, 0.4);
  const recipes = {
    paint: { color: 0x3b4045, roughness: 0.46, metalness: 0.35 },
    plastic: { color: 0x25282b, roughness: 0.38, metalness: 0 },
    rubber: { color: 0x202224, roughness: 0.92, metalness: 0 },
    alu: { color: 0xc9ced2, roughness: 0.33, metalness: 1 },
    dark: { color: 0x575e63, roughness: 0.38, metalness: 0.9 },
    satin: { color: 0x9da4a8, roughness: 0.42, metalness: 0.55 },
    steel: { color: 0xa9afb3, roughness: 0.42, metalness: 1 },
    copper: { color: 0xd98a5f, roughness: 0.24, metalness: 1 },
    gold: { color: 0xe6bd62, roughness: 0.26, metalness: 1 },
    pcb: { color: 0xffffff, roughness: 0.5, metalness: 0.1, map: board },
    sub: { color: 0x1d4030, roughness: 0.42, metalness: 0.05 },
    chip: { color: 0x16181a, roughness: 0.55, metalness: 0 },
    sleeve: { color: 0x1d1f21, roughness: 0.78, metalness: 0 },
  };
  return dirt => {
    const made = new Map();
    return key => {
      if (made.has(key)) return made.get(key);
      let m;
      if (key === "glass") {
        m = new MeshPhysicalMaterial({ color: 0x0c1012, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.13, side: DoubleSide, depthWrite: false, specularIntensity: 1, envMapIntensity: 1.3 });
        m.defines = { ...m.defines, PANE: "" };
      } else if (key === "light") {
        m = new MeshStandardMaterial({ color: 0x555350, roughness: 0.5, emissive: 0xffe3b8, emissiveIntensity: 5 });
        m.defines = { ...m.defines, LIT: "" };
      } else {
        m = new MeshStandardMaterial({ ...recipes[key], vertexColors: true });
        if (key === "sleeve" || key === "copper") m.side = DoubleSide;
      }
      dress(m, dirt); made.set(key, m); return m;
    };
  };
}
export { dress };
