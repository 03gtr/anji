/**
 * Materials of the winter world. One small set of uniforms (snow, night, wet, time) is shared by every material, so the
 * weather changes the whole village without touching a mesh. Detail — cloth weave, stubble, brows, lips — is computed in
 * the shader from the model's rest position: no photograph and no texture file is involved.
 */
import { Color, DataTexture, DoubleSide, LinearFilter, MeshLambertMaterial, MeshStandardMaterial, RGFormat, RepeatWrapping, Vector3, Vector4 } from 'three';

/** 256 × 256 random values; the second channel is the first one shifted, which is what makes one read enough for 3D. */
function noiseTexture() {
  const N = 256, r = new Uint8Array(N * N), d = new Uint8Array(N * N * 2);
  let s = 20261224;
  for (let i = 0; i < r.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; r[i] = (Math.imul(s ^ (s >>> 13), 3266489917) >>> 24) & 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { d[(y * N + x) * 2] = r[y * N + x]; d[(y * N + x) * 2 + 1] = r[((y - 239 + N * 2) % N) * N + ((x - 37 + N) % N)]; }
  const t = new DataTexture(d, N, N, RGFormat);
  t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true;
  return t;
}
export const world = { uNoise: { value: noiseTexture() }, uSnow: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uPower: { value: 1 } };

const NOISE = /* glsl */ `
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
uniform sampler2D uNoise;
// smooth 3D noise for the price of one texture read: neighbouring layers sit side by side in the two channels
float n3(vec3 p){ vec3 i = mod(floor(p), 256.), f = fract(p); f = f*f*(3.-2.*f); vec2 t = textureLod(uNoise, (i.xy + vec2(37., 239.) * i.z + f.xy + .5) / 256., 0.).yx; return mix(t.x, t.y, f.z); }`;

/** Adds shader code at fixed places: `vary` declarations, `vertex` body, `colour` (edits diffuseColor), `rough`, `glow`. */
export function extend(material, { vary = '', vertex = '', head = '', colour = '', rough = '', glow = '', normal = '', uniforms = {}, key }) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, world, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${vary}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nuniform float uSnow, uNight, uWet, uTime, uPower;\n${vary.replace(/attribute[^;]*;/g, '')}\n${NOISE}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${colour}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

/** Standard on Balanced and High, Lambert on Low (roughness code is dropped there). */
export function surface(tier, params, ext) {
  const { roughness = 0.9, metalness = 0, envMapIntensity = 1, ...rest } = params;
  if (tier === 'low') return extend(new MeshLambertMaterial(rest), { ...ext, rough: '', key: `${ext.key}-low` });
  return extend(new MeshStandardMaterial({ ...rest, roughness, metalness, envMapIntensity }), ext);
}

const REST = { vary: 'varying vec3 vRest; varying float vPart; attribute float aPart;', vertex: 'vRest = position; vPart = aPart;' };
/** Bump from a height function of the rest position, using screen derivatives. */
const BUMP = /* glsl */ `
vec3 bump(vec3 n, float h, float k){ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - k * g); }`;

/** Cloth, leather and hands in one material; aPart says which: 0 coat, 1 knit, 2 denim, 3 leather, 4 skin. */
export const clothMaterial = (tier) =>
  surface(tier, { vertexColors: true, roughness: 0.86 }, {
    key: 'w-cloth',
    ...REST,
    head: BUMP + 'float gH;',
    colour: `
      diffuseColor.rgb *= mix(.45, 1., vColor.a); diffuseColor.a = 1.;
      float px = length(fwidth(vRest)); float fine = 1. - smoothstep(.0008, .003, px); gH = 0.;
      if (vPart < .5) { gH = n3(vRest * 900.) * .4 + n3(vRest * vec3(260.,120.,260.)) * .6; diffuseColor.rgb *= .86 + .28 * n3(vRest * 420.); float fold = n3(vec3(vRest.x * 13., vRest.y * 5. + vRest.x * 4., vRest.z * 13.)); diffuseColor.rgb = diffuseColor.rgb * 1.35 + vec3(.013, .0135, .016); diffuseColor.rgb *= .72 + .56 * fold; }
      else if (vPart < 1.5) { float a = atan(vRest.x, vRest.z) * 34.; float r = vRest.y * 240.; gH = .5 + .5 * sin(a * 3.1416) * (.6 + .4 * sin(r + abs(sin(a * 3.1416)) * 2.)); diffuseColor.rgb *= mix(1., .74 + .36 * gH, fine); }
      else if (vPart < 2.5) { float t = sin((vRest.x + vRest.y + vRest.z) * 2400.); diffuseColor.rgb *= mix(1., .88 + .16 * t, fine) * (.88 + .24 * n3(vRest * 60.)); gH = t * .3; }
      else if (vPart < 3.5) { diffuseColor.rgb *= .8 + .4 * n3(vRest * 70.); }
      else { diffuseColor.rgb *= .95 + .1 * n3(vRest * 160.); diffuseColor.r *= 1.02; }`,
    rough: 'if (vPart > 3.5) roughnessFactor = .55; else if (vPart > 2.5) roughnessFactor = .48;',
    normal: 'if (vPart < 2.5) normal = bump(normal, gH, .00045 * fine);',
  });

export const hairMaterial = (tier) =>
  surface(tier, { vertexColors: true, roughness: 0.62 }, {
    key: 'w-hair',
    ...REST,
    head: BUMP + 'float gSt;',
    colour: `diffuseColor.rgb *= mix(.3, 1.1, vColor.a); diffuseColor.a = 1.;
      float an = atan(vRest.x, vRest.z + .02); float wv = sin(vRest.y * 38. + sign(vRest.x) * 1.3) * .05;
      float fine = 1. - smoothstep(.0006, .003, length(fwidth(vRest)));
      gSt = n3(vec3((an + wv) * 60., vRest.y * 9., 2.)) * .6 + n3(vec3((an + wv) * 190., vRest.y * 16., 5.)) * .4; diffuseColor.rgb *= mix(1., .55 + .9 * gSt, .35 + .65 * fine);`,
    rough: 'roughnessFactor = .42 + .3 * gSt;',
    normal: 'normal = bump(normal, n3(vec3((an + wv) * 60., vRest.y * 9., 2.)), .0007 * fine);',
  });

/**
 * The face. `look`: skin, lip, brow and hair colours, hairline, stubble, brow shape — drawn in head space (origin between
 * the eyes, metres), so it stays crisp in a close-up and moves with every expression.
 */
export function faceMaterial(tier, eye, look) {
  const c = (h) => ({ value: new Color(h) });
  return surface(tier, { vertexColors: false, color: look.skin, roughness: 0.56 }, {
    key: `w-face-${look.id}`,
    vary: 'varying vec3 vRest; attribute vec4 aCol; varying float vAo;',
    vertex: 'vRest = position; vAo = aCol.a;',
    uniforms: { uEye: { value: new Vector3(...eye) }, cLip: c(look.lip), cBrow: c(look.brow), cHair: c(look.hair), cBlush: c(look.blush) },
    head: /* glsl */ `uniform vec3 uEye, cLip, cBrow, cHair, cBlush; ${BUMP} float gLip, gHair, gPore;
      float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }`,
    colour: /* glsl */ `
      vec3 q = vRest - uEye; float ax = abs(q.x); vec2 f = vec2(ax, q.y); float front = smoothstep(.02, .05, q.z);
      float px = length(fwidth(vRest)); float fine = 1. - smoothstep(.0004, .0014, px);
      // skin: slow variation, warmth on cheeks, nose and ears, a little shade under the eyes
      gPore = n3(vRest * 1500.); 
      diffuseColor.rgb *= .955 + .09 * n3(vRest * 75.) ;
      float blush = smoothstep(.034, .004, length((f - vec2(.045, -.03)) * vec2(1., 1.15))) * ${look.blushAmount.toFixed(2)} + smoothstep(.016, .002, length(q - vec3(0., -.035, .108))) * .3 + smoothstep(.07, .078, ax) * .3;
      diffuseColor.rgb = mix(diffuseColor.rgb, cBlush, clamp(blush, 0., .8) * .55);
      diffuseColor.rgb *= 1. - .13 * smoothstep(.013, .003, length((f - vec2(.031, -.0135)) * vec2(.62, 1.))) * front;
      // brows: short strokes along the arch
      float t = clamp((ax - .0125) / ${look.browLen.toFixed(4)}, 0., 1.);
      float by = ${look.browY.toFixed(4)} + ${look.browArch.toFixed(4)} * sin(min(t * 1.25, 1.) * 2.35) - .0052 * smoothstep(.62, 1., t);
      float bw = ${look.browW.toFixed(4)} * (1. - .72 * smoothstep(.45, 1., t)) * (.72 + .28 * smoothstep(0., .14, t));
      float bd = abs(q.y - by) / bw; float hairs = n3(vec3(ax * 1500. - q.y * 700., q.y * 420. + ax * 260., 3.));
      float brow = (1. - smoothstep(.55, 1.12, bd + (hairs - .5) * .75 * fine)) * step(.0118, ax) * step(ax, .0125 + ${look.browLen.toFixed(4)} + .001) * front;
      diffuseColor.rgb = mix(diffuseColor.rgb, cBrow, brow * ${look.browOpacity.toFixed(2)});
      // lips
      float mx = ax / ${look.mouthW.toFixed(4)}; float my = q.y - ${look.mouthY.toFixed(4)};
      float upl = ${look.lipU.toFixed(4)} * (1. - mx * mx) * (1. + .22 * smoothstep(.0, .22, mx) - .3 * smoothstep(.35, 1., mx)); float lol = ${look.lipL.toFixed(4)} * pow(max(0., 1. - mx * mx), .72);
      gLip = smoothstep(.0011, -.0007, my > 0. ? my - upl : -my - lol) * step(mx, 1.) * front;
      diffuseColor.rgb = mix(diffuseColor.rgb, cLip * (.86 + .2 * n3(vec3(ax * 900., q.y * 160., 1.))), gLip * ${look.lipOpacity.toFixed(2)});
      diffuseColor.rgb *= 1. - .82 * smoothstep(.0013, .0003, abs(my + .0004 + .0011 * mx * mx)) * step(mx, .97) * front;
      // lash line and the fold above it
      float ex = (ax - ${look.eyeX.toFixed(4)}) / ${look.eyeW.toFixed(4)}; float op = max(0., 1. - ex * ex);
      float uy = ${look.eyeUp.toFixed(4)} * pow(op, .62) + ex * ${look.eyeTilt.toFixed(4)}, ly = -${look.eyeLo.toFixed(4)} * pow(op, .75) + ex * ${look.eyeTilt.toFixed(4)};
      float lash = smoothstep(${look.lash.toFixed(4)}, .0002, abs(q.y - uy - .0003)) * step(abs(ex), 1.06) + ${look.wing.toFixed(2)} * smoothstep(.0013, .0002, seg(f, vec2(${look.eyeX.toFixed(4)} + ${look.eyeW.toFixed(4)}, .0008), vec2(${look.eyeX.toFixed(4)} + ${look.eyeW.toFixed(4)} + .0042, .0032)));
      lash += .38 * smoothstep(.0011, .0002, abs(q.y - ly + .0002)) * step(abs(ex), 1.);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .03, .028), clamp(lash, 0., 1.) * front * .92);
      // scalp and stubble
      gHair = 0.;
      ${look.scalp}
      diffuseColor.rgb *= mix(.4, 1., vAo) * mix(vec3(1.), vec3(1.06, .93, .88), (1. - vAo) * .7);`,
    rough: 'roughnessFactor = mix(roughnessFactor, .34, gLip); roughnessFactor = mix(roughnessFactor, .85, gHair) + (gPore - .5) * .12;',
    normal: 'normal = bump(normal, gPore + gHair * n3(vRest * 2600.) * 2., .00012 * fine);',
  });
}

/** Eyeball: iris and pupil placed by the gaze, a soft shadow from the upper lid. */
export function eyeMaterial(tier, iris) {
  const gaze = { value: new Vector3(0, 0, 1) };
  const m = surface(tier, { color: 0xffffff, roughness: 0.08, envMapIntensity: 1.2 }, {
    key: 'w-eye',
    vary: 'varying vec3 vRest;',
    vertex: 'vRest = normalize(position);',
    uniforms: { uGaze: gaze, cIris: { value: new Color(iris) } },
    head: 'uniform vec3 uGaze, cIris;',
    colour: /* glsl */ `
      float r = acos(clamp(dot(normalize(vRest), normalize(uGaze)), -1., 1.)); float ang = atan(vRest.y - uGaze.y, vRest.x - uGaze.x);
      vec3 white = vec3(.86, .83, .81) - vec3(.02, .09, .1) * smoothstep(.55, 1.1, r);
      vec3 ir = cIris * (.62 + .75 * n3(vec3(ang * 7., r * 5., 1.))) * mix(1.55, .55, smoothstep(.2, .5, r));
      vec3 col = mix(ir, white, smoothstep(.52, .57, r)); col = mix(vec3(.012), col, smoothstep(.17, .21, r)); col *= 1. - .55 * smoothstep(.09, 0., abs(r - .53));
      diffuseColor.rgb = col * mix(1., .42, smoothstep(.1, .52, vRest.y));`,
  });
  m.userData.gaze = gaze.value;
  return m;
}

export const glassMaterial = () => new MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, roughness: 0.03, metalness: 0, side: DoubleSide, depthWrite: false });

/** Car paint with its panel gaps drawn from the rest position; the baked colour is white where it is painted. */
export function paintMaterial(tier, colour, lines) {
  const c = { value: new Color(colour) }, L = lines, v = (...n) => ({ value: new Vector4(...n) });
  const m = surface(tier, { vertexColors: true, roughness: 0.3, metalness: 0.42, envMapIntensity: 1.25 }, {
    key: 'w-paint',
    ...REST,
    // the same program for every car (seven would each have to be compiled): where its lines run is only numbers
    uniforms: { uPaint: c, uSide: v(L.sideX, L.sill, L.belt, L.deck), uDoor: v(L.door[0], L.door[1], L.door[2] ?? -99, 0), uHood: v(L.cowl, L.nose, L.hood, L.hoodY) },
    head: /* glsl */ `uniform vec3 uPaint; uniform vec4 uSide, uDoor, uHood; float gPaint;
      float ln(float d, float w){ float a = fwidth(d) + 1e-5; return 1. - smoothstep(w, w + a * 1.5, abs(d)); }`,
    colour: /* glsl */ `
      gPaint = smoothstep(.3, .7, vColor.g); vec3 r = vRest; float ax = abs(r.x);
      diffuseColor.rgb = mix(min(vColor.rgb, vec3(.014)), uPaint, gPaint) * mix(.35, 1., vColor.a); diffuseColor.a = 1.;
      float out1 = step(uSide.x, ax), side = out1 * step(uSide.y - .005, r.y) * step(r.y, uSide.z);
      float g = side * max(max(ln(r.z - uDoor.x + (r.y - .6) * .12, .0028), ln(r.z - uDoor.y - (r.y - .6) * .1, .0028)), ln(r.z - uDoor.z, .0028));
      g = max(g, step(uDoor.y, r.z) * step(r.z, uDoor.x) * out1 * ln(r.y - uSide.y, .0028));
      float up = step(uHood.w, r.y);
      g = max(g, up * step(uHood.x, r.z) * step(r.z, uHood.y) * ln(ax - uHood.z + (r.z - uHood.x) * .05, .0032) * step(uHood.w + .1, r.y + (r.z > 1.6 ? .1 : 0.)));
      g = max(g, step(ax, uHood.z - .02) * up * ln(r.z - uHood.y, .0032));
      g = max(g, step(ax, .7) * step(.9, r.y) * ln(r.z - uSide.w, .003) * step(r.y, 1.06));
      // a door handle's shadow
      g = max(g, .7 * out1 * step(abs(r.y - uSide.z + .09), .012) * step(abs(r.z - uDoor.y - .2), .085));
      diffuseColor.rgb *= 1. - .86 * g * gPaint;`,
    rough: 'roughnessFactor = mix(.85, roughnessFactor + .4 * g + .35 * uSnow * n3(vRest * 9.), gPaint);',
  });
  m.userData.paint = c.value;
  return m;
}

export const trimMaterial = (tier, metal = false) =>
  surface(tier, { vertexColors: true, roughness: metal ? 0.34 : 0.72, metalness: metal ? 0.75 : 0.05 }, {
    key: metal ? 'w-metal' : 'w-trim',
    ...REST,
    colour: 'diffuseColor.rgb *= mix(.35, 1., vColor.a); diffuseColor.a = 1.;',
  });

/** A lamp: a cold lens in daylight, bright when lit (`userData.lit` 0…1+). */
export function lampMaterial(tier, off, on) {
  const lit = { value: 0 };
  const m = surface(tier, { color: off, roughness: 0.12, envMapIntensity: 1.3 }, {
    key: 'w-lamp',
    ...REST,
    uniforms: { uLit: lit, cOn: { value: new Color(on) } },
    head: 'uniform float uLit; uniform vec3 cOn;',
    colour: 'diffuseColor.rgb *= .82 + .3 * smoothstep(.3, .7, abs(fract(vRest.x * 23.) - .5) * 2.);',
    glow: 'totalEmissiveRadiance += cOn * uLit;',
  });
  Object.defineProperty(m.userData, 'lit', { get: () => lit.value, set: (v) => (lit.value = v), enumerable: false });
  return m;
}

export const windowMaterial = () => {
  const m = new MeshStandardMaterial({ color: '#0d1216', transparent: true, opacity: 0.36, roughness: 0.04, metalness: 0, envMapIntensity: 1.6, side: DoubleSide, depthWrite: false });
  return m;
};

/** White fur: soft streaks along the coat, a pale rim against the light. `tint` colours the collar and the tag. */
export const furMaterial = (tier) =>
  surface(tier, { vertexColors: true, roughness: 0.92 }, {
    key: 'w-fur',
    ...REST,
    head: BUMP + 'float gF;',
    colour: `diffuseColor.rgb *= mix(.5, 1.04, vColor.a); diffuseColor.a = 1.;
      float fine = 1. - smoothstep(.0012, .005, length(fwidth(vRest)));
      gF = n3(vec3(vRest.x * 260., vRest.y * 130., vRest.z * 70.)) * .6 + n3(vRest * vec3(420., 300., 160.)) * .4;
      diffuseColor.rgb *= mix(1., .8 + .36 * gF, fine);`,
    normal: 'normal = bump(normal, gF, .0022 * fine);',
    glow: 'float rimF = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.); totalEmissiveRadiance += diffuseColor.rgb * rimF * .06 * (1. - uNight * .7);',
  });

/** One plain colour over the baked occlusion (collars, tags, small props). */
export const tintMaterial = (tier, colour, { roughness = 0.6, metalness = 0 } = {}) =>
  surface(tier, { vertexColors: true, color: colour, roughness, metalness }, { key: 'w-tint', ...REST, colour: 'diffuseColor.rgb *= mix(.4, 1., vColor.a); diffuseColor.a = 1.;' });
