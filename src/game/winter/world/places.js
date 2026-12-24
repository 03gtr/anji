/**
 * Where things happen. Public landmarks stand near their real place; the two homes and the workplace DO NOT: each is an
 * invented house on an invented plot. scripts/winter/check-privacy.mjs guards that before every release.
 */
import { PLACES, PUBLIC_SPOTS, nearestRoad } from './map.js';

/** A plot beside a road: { x, z, yaw } with the front (local +z) facing the road. */
function beside(x, z, back, minClass = 1) {
  const r = nearestRoad(x, z, minClass);
  let nx = x - r.x, nz = z - r.z;
  const l = Math.hypot(nx, nz);
  if (l < 0.5) (nx = -r.s.uz), (nz = r.s.ux); else (nx /= l), (nz /= l);
  const d = r.s.r.half + back;
  return { x: r.x + nx * d, z: r.z + nz * d, yaw: Math.atan2(-nx, -nz), gate: [r.x + nx * (r.s.r.half + 1.6), r.z + nz * (r.s.r.half + 1.6)], road: [r.x, r.z], heading: r.heading };
}
const [sx, sz] = PLACES.sharafiya, [tx, tz] = PLACES.telskof, [hx, hz] = PLACES.hormizd;

export const SITES = {
  // ── the story's places (invented plots) ──
  garden: { ...beside(620, 260, 24), name: 'بيت الحديقة', kind: 'garden', r: 24, note: 'الحديقة السرّية، بالشتا' },
  ryanHome: { ...beside(-560, -60, 11), name: 'بيت ريان', kind: 'home', r: 11 },
  anjiHome: { ...beside(330, -330, 11), name: 'بيت أنجي', kind: 'home', r: 11 },
  work: { ...beside(tx - 60, tz - 420, 15), name: 'مكان شغل أنجي', kind: 'work', r: 15, town: 'telskof' },
  meeting: { ...beside(sx + 30, sz + 60, 16), name: 'ساحة الشرفية', kind: 'square', r: 16, town: 'sharafiya' },
  lookout: { x: hx - 330, z: hz + 210, yaw: 0, name: 'المطل', kind: 'lookout', r: 20 },
  // ── public Alqosh ──
  hormizd: { x: hx, z: hz, yaw: 0.2, name: 'دير الربان هرمزد', kind: 'cliff', r: 40 },
  church: { ...beside(110, -130, 22), name: 'الكنيسة', kind: 'church', r: 22 },
  market: { ...beside(PUBLIC_SPOTS.market[0] + 6, PUBLIC_SPOTS.market[1] - 14, 15), name: 'سوق القوش', kind: 'market', r: 19 },
  school: { ...beside(...PUBLIC_SPOTS.school, 20), name: 'المدرسة', kind: 'school', r: 20 },
  clinic: { ...beside(...PUBLIC_SPOTS.clinic, 16), name: 'دائرة البلدية', kind: 'public', r: 15 },
  fuel: { ...beside(...PUBLIC_SPOTS.fuel, 14), name: 'محطة الوقود', kind: 'fuel', r: 15 },
  club: { ...beside(...PUBLIC_SPOTS.club, 16), name: 'نادي القوش', kind: 'public', r: 15 },
  telskofChurch: { ...beside(tx + 40, tz + 20, 21), name: 'كنيسة تلسقف', kind: 'church', r: 21, town: 'telskof' },
  sharafiyaChurch: { ...beside(sx - 40, sz - 60, 17), name: 'كنيسة الشرفية', kind: 'chapel', r: 15, town: 'sharafiya' },
};
{
  // the lookout is a lay-by on the road up the mountain
  const r = nearestRoad(SITES.lookout.x, SITES.lookout.z, 0);
  Object.assign(SITES.lookout, { x: r.x + r.s.uz * 11, z: r.z - r.s.ux * 11, road: [r.x, r.z], heading: r.heading, gate: [r.x + r.s.uz * 4, r.z - r.s.ux * 4] });
}
for (const [id, s] of Object.entries(SITES)) (s.id = id), (s.road ??= [s.x, s.z]), (s.gate ??= [s.x, s.z]), (s.town ??= 'alqosh');

/** How built-up a point is: 1 in the middle of a village, 0 in open country. */
export function density(x, z) {
  const f = (cx, cz, rx, rz) => Math.max(0, 1.25 - Math.hypot((x - cx) / rx, (z - cz) / rz));
  return Math.min(1, Math.max(f(20, 120, 1050, 950), f(sx, sz, 420, 420), f(tx, tz, 900, 900)));
}
export const regionOf = (x, z) => (z < 1950 ? 'alqosh' : z < 2450 ? 'road' : z < 4000 ? 'sharafiya' : z < 5550 ? 'road' : 'telskof');
export const REGION_NAMES = { alqosh: 'القوش', road: 'الطريق', sharafiya: 'الشرفية', telskof: 'تلسقف' };
