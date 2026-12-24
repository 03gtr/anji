/** The dogs' skeleton (rest pose: standing, facing +z, metres). Shared by the sculpting script and the game. */
export const DOG_BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR', 'tail1', 'tail2', 'tail3', 'upFL', 'loFL', 'pawFL', 'upFR', 'loFR', 'pawFR', 'upBL', 'loBL', 'pawBL', 'upBR', 'loBR', 'pawBR'];
export const D = Object.fromEntries(DOG_BONES.map((n, i) => [n, i]));
export const DOG_PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', earL: 'head', earR: 'head', tail1: 'hips', tail2: 'tail1', tail3: 'tail2', upFL: 'chest', loFL: 'upFL', pawFL: 'loFL', upFR: 'chest', loFR: 'upFR', pawFR: 'loFR', upBL: 'hips', loBL: 'upBL', pawBL: 'loBL', upBR: 'hips', loBR: 'upBR', pawBR: 'loBR' };
export const DOG_JOINTS = {
  hips: [0, 0.5, -0.24], spine: [0, 0.505, -0.06], chest: [0, 0.5, 0.12], neck: [0, 0.57, 0.24], head: [0, 0.72, 0.33], jaw: [0, 0.695, 0.375], earL: [0.05, 0.815, 0.33], earR: [-0.05, 0.815, 0.33],
  tail1: [0, 0.55, -0.34], tail2: [0, 0.69, -0.41], tail3: [0, 0.77, -0.31],
  upFL: [0.082, 0.44, 0.2], loFL: [0.085, 0.25, 0.165], pawFL: [0.085, 0.055, 0.185], upFR: [-0.082, 0.44, 0.2], loFR: [-0.085, 0.25, 0.165], pawFR: [-0.085, 0.055, 0.185],
  upBL: [0.08, 0.46, -0.25], loBL: [0.09, 0.27, -0.2], pawBL: [0.088, 0.055, -0.29], upBR: [-0.08, 0.46, -0.25], loBR: [-0.09, 0.27, -0.2], pawBR: [-0.088, 0.055, -0.29],
};
