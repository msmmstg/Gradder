import * as THREE from 'three';
import { createGrab } from './grab.js';

// Pointer-driven grab: drags a hit body on a camera-facing plane through the hit point.
export function setupDrag({ renderer, scene, camera, controls, getPickables, getWorld }) {
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xffffff }));
  line.frustumCulled = false;
  let grab = null, world = null, pointerId = null, hitPoint = null;

  const cast = (e) => {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  const pick = (e) => (cast(e), ray.intersectObjects(getPickables())[0]);

  const release = () => {
    if (!grab) return;
    grab.release(); grab = null;
    scene.remove(line);
    if (pointerId !== null && el.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId);
    pointerId = null;
    controls.enabled = true;
    el.style.cursor = '';
  };

  const onDown = (e) => {
    if (grab || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const hit = pick(e);
    const body = hit?.object.userData.body;
    if (!body) return;
    world = getWorld();
    hitPoint = hit.point.clone();
    grab = createGrab(world, body, hitPoint);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), hitPoint);
    pointerId = e.pointerId;
    el.setPointerCapture(pointerId);
    controls.enabled = false;
    el.style.cursor = 'grabbing';
    line.geometry.setFromPoints([hitPoint, hitPoint]);
    scene.add(line);
  };

  const onMove = (e) => {
    if (!grab) {
      if (e.pointerType === 'mouse') el.style.cursor = pick(e) ? 'grab' : '';
      return;
    }
    if (e.pointerId !== pointerId) return;
    if (getWorld() !== world) return release();
    cast(e);
    const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (!p) return;
    p.y = Math.max(p.y, 0.1);
    grab.move(p.x, p.y, p.z);
    line.geometry.setFromPoints([hitPoint, p]);
  };

  const onEnd = (e) => { if (e.pointerId === pointerId) release(); };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onEnd);
  el.addEventListener('pointercancel', onEnd);
  el.addEventListener('lostpointercapture', onEnd);

  return {
    release,
    dispose() {
      release();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onEnd);
      el.removeEventListener('pointercancel', onEnd);
      el.removeEventListener('lostpointercapture', onEnd);
      line.geometry.dispose(); line.material.dispose();
    },
  };
}
