import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createWorld, spawnHuman, stepWorld, isLost } from './physics.js';
import { buildHumanMeshes } from './human.js';
import { pbrMaterial } from './textures.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9db4c8');
scene.fog = new THREE.Fog('#9db4c8', 15, 50);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 2.5, 5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };

scene.add(new THREE.HemisphereLight('#ffffff', '#445566', 1.1));
const sun = new THREE.DirectionalLight('#fff4e0', 3);
sun.position.set(5, 10, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(sun);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200),
  pbrMaterial({ color: '#8a8a84', roughness: [0.6, 1], bump: 5, scale: 16, seed: 11, repeat: 40 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

let world, humans;
const pickable = [];
function reset() {
  for (const h of humans ?? []) for (const m of Object.values(h.meshes)) scene.remove(m);
  pickable.length = 0;
  world = createWorld();
  humans = [];
  spawn();
}
function spawn() {
  const h = spawnHuman(world, [(Math.random() - 0.5) * 3, 1 + humans.length * 0.5, (Math.random() - 0.5) * 3]);
  h.meshes = buildHumanMeshes();
  for (const [n, m] of Object.entries(h.meshes)) { m.userData.body = h.bodies[n]; scene.add(m); pickable.push(m); }
  humans.push(h);
}
document.getElementById('spawn').onclick = spawn;
document.getElementById('reset').onclick = reset;
document.getElementById('blast').onclick = () => {
  for (const h of humans) for (const b of Object.values(h.bodies)) {
    const d = new CANNON.Vec3(b.position.x + Math.random() - 0.5, Math.abs(b.position.y) + 1, b.position.z + Math.random() - 0.5);
    d.normalize();
    b.applyImpulse(d.scale(15));
  }
};
reset();

// Mouse grab: a massless kinematic anchor dragged on a camera-facing plane, joined by a point constraint.
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
const anchor = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
let grab = null;
const setNdc = (e) => ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  setNdc(e); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pickable)[0];
  if (!hit) return;
  const body = hit.object.userData.body;
  anchor.position.set(hit.point.x, hit.point.y, hit.point.z);
  world.addBody(anchor);
  const local = body.pointToLocalFrame(anchor.position);
  grab = new CANNON.PointToPointConstraint(body, local, anchor, new CANNON.Vec3(), 400);
  world.addConstraint(grab);
  plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), hit.point);
  body.wakeUp();
});
addEventListener('pointermove', (e) => {
  if (!grab) return;
  setNdc(e); ray.setFromCamera(ndc, camera);
  const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
  if (p) anchor.position.set(p.x, Math.max(p.y, 0.1), p.z);
});
addEventListener('pointerup', () => {
  if (!grab) return;
  world.removeConstraint(grab); world.removeBody(anchor); grab = null;
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

let last = performance.now();
renderer.setAnimationLoop((t) => {
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  stepWorld(world);
  if (humans.some(isLost)) reset();
  for (const h of humans) for (const m of Object.values(h.meshes)) {
    m.position.copy(m.userData.body.position); m.quaternion.copy(m.userData.body.quaternion);
  }
  controls.update();
  renderer.render(scene, camera);
});
