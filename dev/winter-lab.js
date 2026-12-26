/** Development only: looks at one winter model at a time (never built). ?m=ryan&cam=face&pose=stand&feel=smile&t=1 */
import { ACESFilmicToneMapping, AmbientLight, Color, DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Vector3, WebGLRenderer, PCFShadowMap } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const q = new URLSearchParams(location.search);
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); r.toneMapping = ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
document.body.append(r.domElement); window.__renderer = r;
const scene = new Scene(); scene.background = new Color('#8f98a3');
scene.environment = new PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;
scene.add(new HemisphereLight('#dfe8ff', '#8a7a66', 0.55), new AmbientLight('#fff', 0.1));
const sun = new DirectionalLight('#ffe9cf', 2.1); sun.position.set(2.2, 3.4, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.01; scene.add(sun);
const rim = new DirectionalLight('#bcd2ff', 1.1); rim.position.set(-3, 2.5, -3); scene.add(rim);
const floor = new Mesh(new PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: '#777' })); floor.receiveShadow = true; scene.add(floor);
const cam = new PerspectiveCamera(28, innerWidth / innerHeight, 0.05, 80);
window.__cam = cam;
const ang = (+(q.get('a') || 0) * Math.PI) / 180;
const shot = (y, d, tx = 0) => { cam.position.set(Math.sin(ang) * d + tx, y, Math.cos(ang) * d); cam.lookAt(new Vector3(tx, y, 0)); };
const m = q.get('m') || 'ryan';
let thing;
if (['ryan', 'anji', 'jojo'].includes(m)) {
  const { createHuman } = await import('../src/game/winter/actors/human.js');
  const { openModel } = await import('../src/game/winter/engine/model-open.js');
  const model = await openModel((await import(`../src/game/winter/assets/${m}.js`)).default);
  thing = createHuman(m, model, { tier: q.get('tier') || 'high' }); scene.add(thing.root);
  if (q.get('pose')) thing.pose(q.get('pose'), { time: 0.01 });
  if (q.get('feel')) thing.feel(Object.fromEntries(q.get('feel').split(',').map((s) => s.split(':')).map(([k, v]) => [k, +(v || 1)])));
  if (q.get('gesture')) setTimeout(() => thing.gesture(q.get('gesture')), 10);
  const eye = thing.body.eye;
  if (q.get('cam') === 'face') shot(eye - 0.02, 0.95); else if (q.get('cam') === 'bust') shot(eye - 0.15, 1.7); else shot(0.93, 4.4);
} else {
  const lab = await import('./winter-lab-extra.js');
  thing = await lab.make(m, scene, q); shot(+(q.get('y') || 0.6), +(q.get('d') || 8));
}
const speed = +(q.get('speed') || 0), T = +(q.get('t') || 1.2);
for (let t = 0; t < T; t += 1 / 60) thing.update(1 / 60, { speed });
window.__place?.();
r.render(scene, cam);
console.info(`${r.info.render.calls} draw calls, ${r.info.render.triangles} triangles`);
window.__ready = r.info.render;
