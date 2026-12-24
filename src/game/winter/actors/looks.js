/** What makes each face theirs, for the shader (actors/human.js). */
const RYAN_SCALP = /* glsl */ `
  { // a very short crop: hairline across the forehead, square temples, faded at the sides
    float line = mix(.0685, .058, smoothstep(.0, .04, ax)) - .066 * smoothstep(.052, .064, ax) + (n3(vRest * 500.) - .5) * .004;
    float behind = smoothstep(.0, -.012, q.z - .022 + .0) ;
    float s = smoothstep(line - .003, line + .005, q.y) * smoothstep(-.012, .012, q.y + .012 - (ax > .05 ? 0. : 0.));
    s = max(s, behind * smoothstep(-.058, -.02, q.y)); s *= 1. - smoothstep(.0755, .079, ax) * smoothstep(.03, .02, q.y);
    float fade = mix(.62, .97, smoothstep(.0, .07, q.y)); gHair = s * fade * (.86 + .2 * n3(vRest * 1700.));
    diffuseColor.rgb = mix(diffuseColor.rgb, cHair, clamp(gHair, 0., .95));
    // beard shadow under the beard itself
    float cheek = mix(-.047, -.012, smoothstep(.02, .062, ax)); float b = smoothstep(cheek + .003, cheek - .009, q.y) * smoothstep(-.142, -.122, q.y) * smoothstep(-.03, 0., q.z) * (1. - gLip);
    b *= .75 + .4 * n3(vRest * 1500.); diffuseColor.rgb = mix(diffuseColor.rgb, cHair * 1.15, clamp(b, 0., .93)); gHair = max(gHair, b);
  }`;
export const LOOKS = {
  ryan: { id: 'ryan', skin: '#d3a07e', lip: '#a8695c', brow: '#1d1510', hair: '#1c1512', blush: '#c4705a', blushAmount: 0.22, browY: 0.0205, browArch: 0.0026, browLen: 0.0425, browW: 0.0044, browOpacity: 0.95, mouthW: 0.0255, mouthY: -0.0695, lipU: 0.0052, lipL: 0.0082, lipOpacity: 0.75, eyeX: 0.0325, eyeW: 0.0143, eyeUp: 0.0042, eyeLo: 0.0039, eyeTilt: 0.0004, lash: 0.0008, wing: 0, scalp: RYAN_SCALP, iris: '#4a2c17' },
  jojo: { id: 'jojo', skin: '#c1906c', lip: '#a0665a', brow: '#c9c4ba', hair: '#d6d2c8', blush: '#c46a52', blushAmount: 0.42, browY: 0.0205, browArch: 0.0016, browLen: 0.041, browW: 0.0056, browOpacity: 0.95, mouthW: 0.0245, mouthY: -0.0695, lipU: 0.003, lipL: 0.0062, lipOpacity: 0.5, eyeX: 0.0322, eyeW: 0.0138, eyeUp: 0.0036, eyeLo: 0.0036, eyeTilt: -0.0012, lash: 0.0003, wing: 0, scalp: '', iris: '#5b4a34' },
  anji: { id: 'anji', skin: '#eabfa5', lip: '#bd4f58', brow: '#5a3d2a', hair: '#3b2618', blush: '#e58a80', blushAmount: 0.46, browY: 0.0205, browArch: 0.0036, browLen: 0.0345, browW: 0.0031, browOpacity: 0.82, mouthW: 0.0222, mouthY: -0.0635, lipU: 0.0064, lipL: 0.0092, lipOpacity: 0.8, eyeX: 0.0308, eyeW: 0.0156, eyeUp: 0.0054, eyeLo: 0.0043, eyeTilt: 0.0013, lash: 0.0013, wing: 0.4, scalp: 'diffuseColor.rgb = mix(diffuseColor.rgb, cHair, smoothstep(.07, .078, q.y + max(0., .05 - q.z) * 2.));', iris: '#7d8f86' },
};
