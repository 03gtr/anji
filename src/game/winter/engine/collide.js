/** What is solid: turned boxes { x, z, yaw, w, d, h } and posts { x, z, r, h }. Pure; the same for feet, wheels and cameras. */

/** Pushes a circle out of everything it overlaps. `p` = { x, z } is moved; answers the push's normal or null. */
export function pushOut(p, radius, y, solids, skip = null) {
  let hit = null;
  for (const s of solids) {
    if (s === skip || (s.h !== undefined && s.h < y + 0.28 && s.kind !== 'rail')) continue;
    const dx = p.x - s.x, dz = p.z - s.z;
    if (s.r !== undefined) {
      const R = s.r + radius, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-6;
      p.x = s.x + (dx / d) * R; p.z = s.z + (dz / d) * R;
      hit = { x: dx / d, z: dz / d, depth: R - d, s };
      continue;
    }
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    const lx = dx * c - dz * n, lz = dx * n + dz * c, hw = s.w / 2, hd = s.d / 2;
    if (Math.abs(lx) >= hw + radius || Math.abs(lz) >= hd + radius) continue;
    const qx = Math.max(-hw, Math.min(hw, lx)), qz = Math.max(-hd, Math.min(hd, lz));
    let ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz), depth;
    if (d >= radius) continue;
    if (d > 1e-6) { ox /= d; oz /= d; depth = radius - d; } else {
      // inside the box: out through the nearest side
      const sides = [[hw - lx, 1, 0], [hw + lx, -1, 0], [hd - lz, 0, 1], [hd + lz, 0, -1]].sort((a, b) => a[0] - b[0])[0];
      [, ox, oz] = sides; depth = sides[0] + radius;
    }
    const wx = ox * c + oz * n, wz = -ox * n + oz * c;
    p.x += wx * depth; p.z += wz * depth;
    hit = { x: wx, z: wz, depth, s };
  }
  return hit;
}

/** How far along a → b (0…1) the way is clear; 1 when nothing is between. `list` is an array. */
export function sight(ax, ay, az, bx, by, bz, list, pad = 0.18) {
  let best = 1;
  for (const s of list) {
    const dx = bx - ax, dz = bz - az;
    if (s.r !== undefined) {
      if (s.r < 0.3) continue; // a lamp post does not hide anybody
      const fx = ax - s.x, fz = az - s.z, A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - (s.r + pad) ** 2, D = B * B - 4 * A * C;
      if (D <= 0 || C < 0) continue;
      const t = (-B - Math.sqrt(D)) / (2 * A);
      if (t > 0 && t < best && ay + (by - ay) * t < s.h) best = t;
      continue;
    }
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    const px = (ax - s.x) * c - (az - s.z) * n, pz = (ax - s.x) * n + (az - s.z) * c, vx = dx * c - dz * n, vz = dx * n + dz * c;
    const hw = s.w / 2 + pad, hd = s.d / 2 + pad;
    if (Math.abs(px) < hw && Math.abs(pz) < hd) continue;
    let t0 = 0, t1 = 1, ok = true;
    for (const [p, v, e] of [[px, vx, hw], [pz, vz, hd]]) {
      if (Math.abs(v) < 1e-9) { if (Math.abs(p) > e) ok = false; continue; }
      const a = (-e - p) / v, b = (e - p) / v;
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    if (ok && t0 < t1 && t0 > 0 && t0 < best && ay + (by - ay) * t0 < s.h + 0.1) best = t0;
  }
  return best;
}
