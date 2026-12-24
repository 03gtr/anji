/**
 * The cars that can be owned, chosen and dressed: names, words, colours and what the driver's seat looks like.
 * How they drive is in drive.js, how they are sculpted in scripts/winter/sculpt-cars.mjs. Pure data (no three.js).
 *
 * The figures shown in the garage are measured from this game's own driving model (see `measure`), never quoted from a
 * real car: these are characters in a game, not claims about anybody's machine.
 */
import { CARS, createDrive, gripOf } from './drive.js';

/** The collection, in the order they stand in the garage. `hers` is her own car in the story and is not part of it. */
export const FLEET = ['zefiro', 'gtr', 'lambo', 'rav4', 'hilux', 'navara'];
export const VEHICLES = [...FLEET, 'hers'];

const P = {
  blue: ['#1f4fd1', 'أزرق'], black: ['#1b1d22', 'أسود'], red: ['#a51f24', 'أحمر'], silver: ['#c7ccd1', 'فضي'], yellow: ['#d9a01c', 'أصفر'], white: ['#eceae4', 'أبيض'],
  grey: ['#6c7178', 'رصاصي'], orange: ['#d4601c', 'برتقالي'], green: ['#5c8a1f', 'أخضر'], olive: ['#5a6048', 'زيتوني'], sand: ['#b39b72', 'رملي'], bronze: ['#7d5a3c', 'برونزي'], navy: ['#22365c', 'كحلي'],
};
export const RIMS = { dark: ['#4a4d54', 'غامج'], silver: ['#c3c7cc', 'فضي'], bronze: ['#9a7446', 'برونزي'] };
export const SEAMS = { red: ['#c23a2e', 'أحمر'], gold: ['#c9a063', 'ذهبي'], blue: ['#4d7dff', 'أزرق'], white: ['#e4e0d6', 'أبيض'] };

export const INFO = {
  zefiro: { type: 'كامارو SS', line: 'ثمن سلندرات وصوت يعرفه الشارع كله.', drive: 'دفع خلفي: الذيل يطلع إذا دست قوي باللفة.', paint: [P.blue, P.black, P.red, P.silver, P.yellow, P.white], rim: 'dark', seam: 'red' },
  gtr: { type: 'نيسان GT-R', line: 'أربع أضوية مدوّرة، وجناح، وأعصاب باردة.', drive: 'دفع رباعي: يمسك الشارع وياخذ اللفة مثل المسطرة.', paint: [P.silver, P.white, P.navy, P.black, P.red, P.grey], rim: 'dark', seam: 'red' },
  lambo: { type: 'لامبورگيني', line: 'واطية وحادّة، وبابها يفتح لفوگ.', drive: 'الأسرع والأدق على الزفت، وأضعفهن على الثلج والتراب.', paint: [P.yellow, P.orange, P.green, P.white, P.black, P.grey], rim: 'dark', seam: 'gold' },
  rav4: { type: 'تويوتا RAV4', line: 'سيارة كل يوم: مكان للكل، وللكلاب.', drive: 'ناعمة وهادئة، وما يهمها الجو.', paint: [P.white, P.silver, P.navy, P.red, P.grey, P.black], rim: 'silver', seam: 'white' },
  hilux: { type: 'تويوتا هايلوكس', line: 'پيكب شغل. ما يتعب ولا يشتكي.', drive: 'ثقيلة بالزفت، وبالتراب والثلج تمشي وغيرها يوگف.', paint: [P.white, P.silver, P.sand, P.olive, P.red, P.black], rim: 'silver', seam: 'gold' },
  navara: { type: 'نيسان ناڤارا', line: 'پيكب بوجه حاد وقوس على الحوض.', drive: 'أخف من الهايلوكس وأنعم، وعزمها من أول الدوسة.', paint: [P.bronze, P.black, P.white, P.grey, P.navy, P.red], rim: 'dark', seam: 'gold' },
  hers: { type: 'سيارة أنجي', line: 'صغيرة ومدوّرة، وتوگف بأي مكان.', drive: 'خفيفة وسهلة.', paint: [['#b8433f', 'طوبي'], ['#e6e2d8', 'أبيض'], ['#5d7f9c', 'أزرق رمادي'], ['#4f6b52', 'أخضر'], ['#c9a063', 'رملي']], rim: 'silver', seam: 'gold' },
};
export const colourOf = (id) => INFO[id].paint[0][0];

/** The driver's seat of each: { w: width of the dash, bulge, bonnet: how high the bonnet stands in view, dial … }. */
export const COCKPIT = {
  zefiro: { w: 1.62, bulge: 0.032, y: -0.262, stripes: true, dial: '#7fc4ff', needle: '#ff5a3c', dash: '#3b3f47', low: '#2b2e35', most: 280 },
  gtr: { w: 1.64, bulge: 0.018, y: -0.255, dial: '#ffffff', needle: '#ff4a32', dash: '#34363b', low: '#26282d', most: 320 },
  lambo: { w: 1.6, bulge: -0.03, y: -0.33, fall: 0.3, dial: '#ffd257', needle: '#ff7a1f', dash: '#303033', low: '#232326', most: 340 },
  rav4: { w: 1.62, bulge: 0.012, y: -0.2, dial: '#cfe4ff', needle: '#ff7a4a', dash: '#45464a', low: '#333438', most: 200 },
  hilux: { w: 1.64, bulge: 0.02, y: -0.17, dial: '#cfe4d8', needle: '#ff8a3c', dash: '#4a4742', low: '#37342f', most: 200 },
  navara: { w: 1.62, bulge: 0.028, y: -0.18, ridge: true, dial: '#ffe0b0', needle: '#ff6a3c', dash: '#3d3c3e', low: '#2c2b2d', most: 200 },
  hers: { w: 1.5, bulge: 0.012, y: -0.29, dial: '#ffd9a0', needle: '#ff7a4a', dash: '#4d463f', low: '#38322c', most: 200 },
};

const cache = new Map();
/** What a car really does here: driven on a flat test road by the same code the player drives. Pure, and remembered. */
export function measure(id) {
  if (cache.has(id)) return cache.get(id);
  const C = CARS[id], NONE = { gas: 0, brake: 0, steer: 0, hand: false }, dt = 1 / 60;
  const run = (d, input, env, until, most) => { let t = 0; while (t < most && !until(d)) (d.step(dt, { ...NONE, ...input }, env), (t += dt)); return t; };
  const fresh = () => Object.assign(createDrive(id), { on: true });
  const env = { grip: gripOf({ trail: C.trail }) };
  let d = fresh();
  const to60 = run(d, { gas: 1 }, env, (s) => s.v >= 16.67, 30), to100 = to60 + run(d, { gas: 1 }, env, (s) => s.v >= 27.78, 40);
  run(d, { gas: 1 }, env, () => false, 45);
  const top = d.v * 3.6;
  d = fresh(); d.v = 27.78;
  const z = d.z; run(d, { brake: 1 }, env, (s) => s.v < 0.3, 12);
  const stop = d.z - z;
  // how hard it can go round: the sideways pull it keeps at 60 km/h
  const corner = (g) => { const s = fresh(); s.v = 16.67; let m = 0; for (let t = 0; t < 1.6; t += dt) { s.step(dt, { ...NONE, gas: 0.35, steer: 1 }, g); m = Math.max(m, Math.abs(s.rate * s.v)); } return m; };
  const hold = corner(env), off = { grip: gripOf({ road: false, snow: 0.5, trail: C.trail }), rough: 1 };
  d = fresh(); run(d, { gas: 1 }, off, () => false, 8);
  const r = { to60, to100, top, stop, hold, trail: d.v * 3.6 };
  cache.set(id, r);
  return r;
}
/** Bars for the comparison, 0…1 against the best of the collection. */
export function bars(id) {
  const all = FLEET.map(measure), m = measure(id), hi = (k) => m[k] / Math.max(...all.map((a) => a[k])), lo = (k) => Math.min(...all.map((a) => a[k])) / m[k];
  return { pull: lo('to60'), top: hi('top'), stop: lo('stop'), hold: hi('hold'), trail: hi('trail') };
}
export const BARS = { pull: 'التسارع', top: 'السرعة', stop: 'البريك', hold: 'الثبات باللفة', trail: 'الوعر والثلج' };
