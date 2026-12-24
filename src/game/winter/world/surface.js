/**
 * The one material of the villages: walls, windows, streets, ground, leaves — each drawn by the shader from its kind.
 * Screen derivatives are taken once, before the branches: inside them, Direct3D would run every branch for every pixel.
 */
import { extend, surface, world } from '../engine/materials.js';
import { AdditiveBlending, ShaderMaterial } from 'three';

const VARY = 'varying vec2 vK; varying vec3 vW; varying vec3 vWN; varying vec2 vUvM; attribute vec2 aKind;';
export function surfaceMaterial(tier) {
  return surface(tier === 'high' ? tier : 'low', { vertexColors: true, roughness: 0.94 }, {
    key: 'w-surface',
    vary: VARY,
    vertex: 'vK = aKind; vUvM = uv; vW = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);',
    head: /* glsl */ `float gGlow; float gWetR; float gSnow; float gPx; vec3 gLight;
      float aa(float d, float w){ float f = gPx * 1.1 + 1e-4; return 1. - smoothstep(w, w + f, d); }
      float ff(vec2 p){ return n3(vec3(p, 1.7)); }`,
    colour: /* glsl */ `
      float k = vK.x; vec2 m = vUvM; vec3 c = diffuseColor.rgb; gGlow = 0.; gLight = vec3(0.); float keep = 1.;
      float px = length(fwidth(vW)); gPx = px; float fine = 1. - smoothstep(.03, .16, px); float mid = 1. - smoothstep(.2, 1.4, px);
      float dirt = ff(vW.xz * .7 + vW.y * .9);
      if (k < .5) { c *= .9 + .16 * dirt; c *= 1. - .22 * smoothstep(.7, 0., m.y) * (1. - vWN.y); c *= mix(1., .95 + .1 * n3(vW * 23.), fine); }
      else if (k < 1.5) { // laid limestone
        float row = floor(m.y / .31); float bx = m.x / .56 + .5 * mod(row, 2.) + .23 * sin(row * 7.3); vec2 b = vec2(fract(bx), fract(m.y / .31));
        float j = min(min(b.x, 1. - b.x) * .56, min(b.y, 1. - b.y) * .31); float id = h31(vec3(floor(bx), row, 3.));
        c *= mix(1., .82 + .34 * id, mid); c *= mix(1., .92 + .16 * n3(vW * 14.), fine); c *= 1. - .42 * aa(j, .011) * mid * mix(.5, 1., fine); c *= 1. - .16 * smoothstep(.6, 0., m.y) * (1. - vWN.y); }
      else if (k < 2.5) { float row = floor(m.y / .2); vec2 b = vec2(fract(m.x / .4 + .5 * mod(row, 2.)), fract(m.y / .2)); float j = min(min(b.x, 1. - b.x) * .4, min(b.y, 1. - b.y) * .2); c *= .9 + .14 * dirt; c *= 1. - .3 * aa(j, .008) * fine; }
      else if (k < 3.5) { c *= .82 + .24 * n3(vW * 6.); }
      else if (k < 4.5) { float b = fract(m.x * 6.); c *= mix(1., .8 + .3 * n3(vec3(m.x * 40., m.y * 3., 2.)), fine); c *= 1. - .35 * aa(min(b, 1. - b), .05) * fine; }
      else if (k < 5.5) { // a window: frame, two panes, a curtain; some are lit at night
        vec2 e = min(m, 1. - m); float fr = max(aa(e.x, .07), aa(e.y, .055)); fr = max(fr, aa(abs(m.x - .5), .025)); 
        vec3 glass = mix(vec3(.05, .07, .09), vec3(.16, .2, .25), m.y); float cur = smoothstep(.3, .22, abs(m.x - .5) - .14 * sin(m.y * 3. + vK.y * 9.)) ; glass = mix(vec3(.38, .34, .3) * (.75 + .25 * sin(m.x * 60.)), glass, .35 + .65 * cur);
        c = mix(glass, c, fr); float on = step(vK.y, .58); gGlow = on * uNight * uPower * (1. - fr) * (.55 + .45 * m.y);
        gLight = mix(vec3(1., .62, .28), vec3(1., .8, .55), fract(vK.y * 17.)) * gGlow * .95 * (1.1 - .5 * cur); }
      else if (k < 6.5) { c *= .94 + .1 * dirt; }
      else if (k < 10.5) { // asphalt: patched, cracked, worn along the wheels, lines where the road is wide
        float u = m.x, w = vK.y; c *= .84 + .2 * ff(vW.xz * 1.3) + .1 * ff(vW.xz * .23); c *= mix(1., .82 + .36 * n3(vW * 55.), fine);
        float cr = abs(ff(vW.xz * .55 + 3. * ff(vW.xz * 1.7)) - .5); c *= 1. - .22 * aa(cr, .004) * fine * smoothstep(.55, .7, ff(vW.xz * .11));
        c *= 1. + .16 * smoothstep(.55, .2, abs(abs(u) - .85 - (w > 3.5 ? .9 : .2)));
        float edge = smoothstep(w, w - .55, abs(u) + .5 * (ff(vW.xz * 1.1) - .3)); c = mix(vec3(.3, .25, .19) * (.8 + .4 * dirt), c, edge);
        if (w > 3.5) { float ln = aa(abs(u), .065) * step(fract(m.y / 7.), .45); ln = max(ln, aa(abs(abs(u) - w + .45), .06)); c = mix(c, vec3(.72, .7, .64), ln * .62 * (.5 + .5 * ff(vW.xz * 3.)) * mid); }
      }
      else if (k < 11.5) { c *= .74 + .5 * ff(vW.xz * .8); c *= mix(1., .8 + .4 * n3(vW * 20.), fine); }
      else if (k < 12.5) { vec2 b = fract(vW.xz / .4); float j = min(min(b.x, 1. - b.x), min(b.y, 1. - b.y)) * .4; c *= .86 + .2 * h31(vec3(floor(vW.xz / .4), 1.)); c *= 1. - .3 * aa(j, .008) * fine; }
      else if (k < 13.5) { c *= .9 + .15 * dirt; }
      else if (k < 14.5) { // ground: dry winter grass, soil, stones; rock where it is steep
        float g = ff(vW.xz * .045) * .6 + ff(vW.xz * .3) * .4; vec3 grass = mix(vec3(.10, .125, .045), vec3(.23, .2, .1), ff(vW.xz * .6)); vec3 soil = vec3(.27, .205, .14);
        c = mix(soil, grass, smoothstep(.36, .62, g) * (1. - vK.y * .75)); c *= mix(1., (.7 + .6 * n3(vW * vec3(13., 5., 13.))) * (.72 + .56 * n3(vW * vec3(47., 9., 47.))), fine) * (.86 + .26 * ff(vW.xz * 1.9)); float peb = smoothstep(.74, .8, n3(vW * vec3(21., 4., 21.))) * fine; c = mix(c, vec3(.46, .42, .35) * (.7 + .5 * n3(vW * 60.)), peb * .6);
        float st = smoothstep(.9, .78, vWN.y); vec3 rock = vec3(.42, .37, .3) * (.68 + .5 * n3(vec3(vW.xz * .35, vW.y * 1.6)) ) * (.85 + .3 * n3(vW * 2.3)); c = mix(c, rock, st); }
      else if (k < 20.5) { c *= .7 + .6 * n3(vW * 5.) ; c *= mix(1., .6 + .8 * n3(vW * 21.), fine); }
      else if (k < 21.5) { c *= .7 + .5 * n3(vec3(m.x * 20., vW.y * 5., 1.)); }
      else if (k < 22.5) { c *= .66 + .5 * n3(vW * 1.4) + .14 * n3(vW * 11.); }
      else if (k < 30.5) { gLight = vec3(1., .74, .42) * uNight * uPower * 2.6; }
      else if (k < 31.5) { float tw = .55 + .45 * sin(uTime * (1.5 + vK.y * 3.) + vK.y * 40.); gLight = c * (.35 + 2.4 * uNight) * tw * (vK.y > 1. ? 1. : mix(.0, 1., uPower)); keep = 0.; }
      else { c *= .85 + .2 * n3(vW * 9.); }
      // wet, then white
      gWetR = uWet * smoothstep(.6, .95, vWN.y) * step(k, 14.5) * step(9.5, k); c *= 1. - .38 * uWet * (k > 9.5 && k < 14.5 ? 1. : .45);
      float sn = smoothstep(.5, .86, vWN.y + .22 * (ff(vW.xz * 1.4) - .5)); float cover = smoothstep(1. - uSnow * 1.15, 1.25 - uSnow * 1.1, .35 + .65 * ff(vW.xz * .22) + .12 * n3(vW * 6.));
      if (k > 9.5 && k < 10.5) { float tr = smoothstep(.75, .25, abs(abs(m.x) - .85 - (vK.y > 3.5 ? .9 : .2))); cover *= mix(1., .12, tr) * .92; }
      if (k > 19.5 && k < 20.5) sn = smoothstep(.1, .8, vWN.y) * .85;
      gSnow = sn * cover * step(.02, uSnow) * keep * step(k, 29.5);
      c = mix(c, vec3(.8, .84, .92) * (.94 + .08 * n3(vW * 3.)), gSnow);
      diffuseColor.rgb = c;`,
    rough: 'if (vK.x > 4.5 && vK.x < 5.5) roughnessFactor = .22; roughnessFactor = mix(roughnessFactor, .16 + .3 * ff(vW.xz * .9), gWetR * (1. - gSnow)); roughnessFactor = mix(roughnessFactor, .8, gSnow);',
    glow: `totalEmissiveRadiance += gLight * (1. - gSnow);${tier === 'high' ? '' : ' if (gWetR > .01) { float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 4.); totalEmissiveRadiance += fogColor * fr * gWetR * (1. - gSnow) * (.35 + .3 * ff(vW.xz * .9)); }'}`,
  });
}

/** Light lying on the ground under lamps, and the halo round each: added on top, only after dark. */
export function glowMaterial() {
  return new ShaderMaterial({
    uniforms: { uNight: world.uNight, uSnow: world.uSnow, uPower: world.uPower },
    vertexShader: 'attribute vec2 aKind; varying vec2 vU; varying float vD; varying float vR; void main(){ vU = uv; vR = aKind.y; vec4 p = modelViewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uNight, uSnow, uPower; varying vec2 vU; varying float vD, vR; void main(){ float r = length(vU * 2. - 1.); float a = pow(max(0., 1. - r), 1.7) * uNight * uPower * (.34 + .12 * uSnow) * smoothstep(420., 60., vD); if (a < .003) discard; gl_FragColor = vec4(vec3(1., .67, .34) * a, 1.); }',
    transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
}
void extend;
