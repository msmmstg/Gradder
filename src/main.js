import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createWorld, spawnHuman, stepWorld, isLost, HUMAN_RADIUS } from './physics.js';
import { buildHumanMeshes } from './human.js';
import { createFrustumCuller } from './frustum.js';
import { createOcclusion } from './occlusion.js';
import { pbrMaterial } from './textures.js';
import { setupDrag } from './drag.js';
import { loadRust, rust, rustVisible } from './rust.js';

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
controls.maxPolarAngle = Math.PI / 2 - 0.05; // keep the camera above the floor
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

let world, humans, drag, gravity = -9.82, slowmo = false;
const pickable = [];
function reset() {
  for (const h of humans ?? []) for (const m of Object.values(h.meshes)) scene.remove(m);
  pickable.length = 0;
  drag?.release();
  pending = 0;
  world = createWorld();
  world.gravity.y = gravity;
  humans = [];
  spawn();
}
// Grid placement keeps unlimited spawns from landing on top of each other.
function spawn() {
  const n = humans.length, cols = Math.ceil(Math.sqrt(n + 1));
  const x = ((n % cols) - (cols - 1) / 2) * 2, z = (Math.floor(n / cols) - (cols - 1) / 2) * 2;
  const h = spawnHuman(world, [x + (Math.random() - 0.5) * 0.3, 1 + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.3]);
  h.meshes = buildHumanMeshes();
  for (const [name, m] of Object.entries(h.meshes)) { m.userData.body = h.bodies[name]; scene.add(m); pickable.push(m); }
  humans.push(h);
}
function removeHuman(h) {
  for (const b of Object.values(h.bodies)) world.removeBody(b);
  for (const j of h.joints) world.removeConstraint(j);
  for (const m of Object.values(h.meshes)) { scene.remove(m); pickable.splice(pickable.indexOf(m), 1); }
  humans.splice(humans.indexOf(h), 1);
}

const $ = (id) => document.getElementById(id);
// Spawns are queued and drained a few per frame so a big batch doesn't freeze the page.
let pending = 0;
const SPAWNS_PER_FRAME = 5;
$('spawn').onclick = () => { pending++; };
$('reset').onclick = reset;
$('blast').onclick = blast;
function blast() {
  for (const h of humans) for (const b of Object.values(h.bodies)) {
    const d = new CANNON.Vec3(b.position.x + Math.random() - 0.5, Math.abs(b.position.y) + 1, b.position.z + Math.random() - 0.5);
    d.normalize();
    b.applyImpulse(d.scale(15));
  }
}
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,button')) return;
  if (e.key === 'S') pending += 10;
  else ({ s: () => pending++, b: blast, r: reset })[e.key.toLowerCase()]?.();
});
$('gravity').oninput = (e) => { gravity = +e.target.value; world.gravity.y = gravity; };
$('slowmo').onchange = (e) => { slowmo = e.target.checked; };
reset();

drag = setupDrag({ renderer, scene, camera, controls, getPickables: () => pickable.filter((m) => m.visible), getWorld: () => world });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const culler = createFrustumCuller(camera), occlusion = createOcclusion();
const OCCLUDER_RADIUS = 0.4; // solid core of a human; below HUMAN_RADIUS so we never over-occlude
const center = new THREE.Vector3();
let frames = 0, fpsT = performance.now(), shown = 0;

// Nearest-first so every occluder is written before the humans behind it are tested.
loadRust();

function cullRust() {
  const order = humans.map((h) => ({ h, d: center.copy(h.bodies.pelvis.position).distanceToSquared(camera.position) }))
    .sort((a, b) => a.d - b.d);
  const spheres = new Float32Array(order.length * 4);
  order.forEach(({ h }, i) => {
    const p = h.bodies.pelvis.position;
    spheres.set([p.x, p.y, p.z, HUMAN_RADIUS], i * 4);
  });
  const vis = rustVisible(camera, spheres, OCCLUDER_RADIUS);
  shown = 0;
  order.forEach(({ h }, i) => {
    const visible = vis[i] === 1;
    if (visible) shown++;
    for (const m of Object.values(h.meshes)) {
      m.visible = visible;
      if (visible) { m.position.copy(m.userData.body.position); m.quaternion.copy(m.userData.body.quaternion); }
    }
  });
}

function cull() {
  if (rust()) return cullRust();
  culler.update();
  occlusion.begin(camera);
  const order = humans.map((h) => ({ h, d: center.copy(h.bodies.pelvis.position).distanceToSquared(camera.position) }))
    .sort((a, b) => a.d - b.d);
  shown = 0;
  for (const { h } of order) {
    center.copy(h.bodies.pelvis.position);
    const visible = culler.isVisible(center, HUMAN_RADIUS) && !occlusion.isOccluded(center, HUMAN_RADIUS);
    if (visible) { occlusion.addOccluder(center, OCCLUDER_RADIUS); shown++; }
    for (const m of Object.values(h.meshes)) {
      m.visible = visible;
      if (visible) { m.position.copy(m.userData.body.position); m.quaternion.copy(m.userData.body.quaternion); }
    }
  }
}

renderer.setAnimationLoop((t) => {
  stepWorld(world, slowmo ? 1 / 240 : 1 / 60);
  for (const h of humans.filter(isLost)) removeHuman(h);
  for (let i = 0; i < SPAWNS_PER_FRAME && pending > 0; i++, pending--) spawn();
  if (!humans.length) spawn();
  controls.update();
  cull();
  renderer.render(scene, camera);
  frames++;
  if (t - fpsT > 500) {
    $('stat-fps').textContent = Math.round((frames * 1000) / (t - fpsT));
    $('stat-humans').textContent = humans.length === shown ? humans.length : `${shown}/${humans.length}`;
    frames = 0; fpsT = t;
  }
});
