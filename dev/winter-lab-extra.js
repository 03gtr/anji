/** Development only: the lab's other models (cars, dogs). */
export async function make(m, scene, q) {
  const { openModel } = await import('../src/game/winter/engine/model-open.js');
  const { VEHICLES, colourOf } = await import('../src/game/winter/vehicles/fleet.js');
  if (VEHICLES.includes(m)) {
    const { createCarModel } = await import('../src/game/winter/vehicles/car-model.js');
    const { CARS } = await import('../src/game/winter/vehicles/drive.js');
    const packed = await import(`../src/game/winter/assets/car-${m}.js`), mod = { ...packed, default: await openModel(packed.default) };
    const car = createCarModel(m, mod, { tier: q.get('tier') || 'high', colour: q.get('c') ? `#${q.get('c')}` : colourOf(m), look: q.get('rim') ? { rim: q.get('rim') } : {} });
    car.root.rotation.y = (+(q.get('r') || 0) * Math.PI) / 180;
    scene.add(car.root);
    if (q.has('lit')) car.lights({ head: 1, brake: 1, left: 1, right: 1 });
    if (q.has('open')) (car.door('driver', 1, true), car.door('front', 1, true));
    if (q.has('cabin')) { const k = car.cabin(true); k.update({ v: 12, rpm: 3000, gear: 3, steer: 0, spec: CARS[m] }, 0); car.root.rotation.y = 0; car.root.updateWorldMatrix(true, true); const cam = window.__cam, e = k.root.getWorldPosition(cam.position.clone()); cam.fov = 62; cam.near = 0.03; cam.updateProjectionMatrix(); window.__place = () => { cam.position.copy(e); cam.lookAt(e.x, e.y - 1.25, e.z + 10); }; }
    if (q.has('driver')) {
      const { createHuman } = await import('../src/game/winter/actors/human.js');
      const people = [];
      for (const [who, x, pose] of [['ryan', 0.37, 'drive'], ['anji', -0.37, 'ride']]) {
        const h = createHuman(who, await openModel((await (who === 'ryan' ? import('../src/game/winter/assets/ryan.js') : import('../src/game/winter/assets/anji.js'))).default), { tier: 'high' });
        h.pose(pose, { time: 0.01 }); h.root.position.set(x, CARS[m].seat, CARS[m].sz); car.body.add(h.root); people.push(h);
      }
      return { update: (dt) => people.forEach((h) => h.update(dt, {})) };
    }
    return { update() {} };
  }
  if (m === 'snooki' || m === 'husky') {
    const { createDog } = await import('../src/game/winter/actors/dog.js');
    const mod = await import('../src/game/winter/assets/dog.js');
    const dog = createDog(m, await openModel(mod.default), mod.EYE, { tier: q.get('tier') || 'high' });
    dog.root.rotation.y = (+(q.get('r') || 0) * Math.PI) / 180;
    if (q.get('stance')) dog.stance(q.get('stance'));
    dog.mood(1);
    scene.add(dog.root);
    return dog;
  }
  if (m === 'world') {
    scene.children.filter((o) => o.isLight || o.isMesh).forEach((o) => o.removeFromParent());
    const { createCells } = await import('../src/game/winter/world/cells.js');
    const { createSky, createHorizon } = await import('../src/game/winter/world/sky.js');
    const { BOUNDS } = await import('../src/game/winter/world/map.js');
    const { height } = await import('../src/game/winter/world/terrain.js');
    const { SITES } = await import('../src/game/winter/world/places.js');
    const { local } = await import('../src/game/winter/world/buildings.js');
    const tier = q.get('tier') || 'balanced', r = window.__renderer;
    const t0 = performance.now();
    const cells = createCells(scene, { tier });
    const t1 = performance.now();
    const sky = createSky(scene, r, { tier, far: +(q.get('far') || 520) });
    createHorizon(scene, cells.material, BOUNDS);
    let x = +(q.get('x') || 0), z = +(q.get('z') || 0), yaw = ((+(q.get('yaw') || 0)) * Math.PI) / 180;
    if (q.get('site')) { const s = SITES[q.get('site')]; [x, z] = local(s, +(q.get('lx') || 0), +(q.get('lz') || 26)); yaw += s.yaw + Math.PI; }
    sky.setHour(+(q.get('hour') || 15.5)); sky.setWeather(q.get('w') || 'clear', { now: true });
    cells.decorate(q.has('deco'));
    cells.update(x, z, Infinity);
    const t2 = performance.now();
    const cam = window.__cam; cam.far = 6000; cam.near = 0.2; cam.fov = +(q.get('fov') || 55); cam.updateProjectionMatrix();
    const y = height(x, z) + +(q.get('h') || 1.7);
    window.__place = () => { cam.position.set(x, y, z); cam.lookAt(x + Math.sin(yaw) * 10, y + +(q.get('p') || 0), z + Math.cos(yaw) * 10); };
    console.info(`plan ${(t1 - t0) | 0} ms, ${cells.plan.houses.length} houses, first squares ${(t2 - t1) | 0} ms (${cells.live.size})`);
    let n = 0;
    return { update(dt) { if (n++ < 3) (window.__place(), sky.update(dt, { x: x + Math.sin(yaw) * 14, y, z: z + Math.cos(yaw) * 14 }, cam, innerHeight)); } };
  }
  throw new Error(`no model ${m}`);
}
