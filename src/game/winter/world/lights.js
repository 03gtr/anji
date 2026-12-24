/**
 * The villages at night from far away: one point of light for every street lamp and every lit window, where the houses
 * themselves are too far to be built. They fade out as the real lamps come near. One draw call.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import { world } from '../engine/materials.js';

export function createLights(scene, plan) {
  const p = [], c = [];
  for (const cell of plan.cells.values()) {
    for (const o of cell.poles) (p.push(o.x, o.y + 5.6, o.z), c.push(1, 0.72, 0.4, 1));
    for (const h of cell.houses) if (h.style < 0.72) (p.push(h.x + Math.sin(h.yaw) * h.d * 0.5, h.y + (h.floors > 1 ? 4.6 : 1.9), h.z + Math.cos(h.yaw) * h.d * 0.5), c.push(1, 0.82 + h.style * 0.1, 0.55 + h.style * 0.35, 0.55));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('aC', new BufferAttribute(new Float32Array(c), 4));
  const mat = new ShaderMaterial({
    uniforms: { uNight: world.uNight, uPower: world.uPower, uTime: world.uTime, uH: { value: 720 }, uNear: { value: 250 } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `attribute vec4 aC; uniform float uNight, uPower, uTime, uH, uNear; varying vec4 vC;
      void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float d = length(m.xyz);
        float a = aC.a * smoothstep(uNear, uNear + 130., d) * smoothstep(.55, 1., uNight) * uPower * exp(-d / 1900.);
        a *= .86 + .14 * sin(uTime * 2.3 + position.x * 1.7 + position.z); // the air between trembles
        vC = vec4(aC.rgb, a); gl_Position = projectionMatrix * m; gl_Position.z = min(gl_Position.z, gl_Position.w * .99995);
        gl_PointSize = clamp(uH * 2.6 / d, 2., 9.); if (a < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); gl_FragColor = vec4(vC.rgb * a * vC.a * 1.7, 1.); }',
  });
  const m = new Points(g, mat);
  m.name = 'far lights'; m.frustumCulled = false; m.renderOrder = 8;
  scene.add(m);
  return {
    count: p.length / 3, mesh: m,
    update(heightPx) { mat.uniforms.uH.value = heightPx; m.visible = world.uNight.value > 0.55; },
    dispose() { m.removeFromParent(); g.dispose(); mat.dispose(); },
  };
}
