import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createWorld, spawnHuman, stepWorld, isLost } from './physics.js';
import { buildHumanMeshes } from './human.js';
import { pbrMaterial } from './textures.js';
import { setupDrag } from './drag.js';
import './ui.css';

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

let world, humans, drag, gravity = -9.82, slowmo = false;
const pickable = [];
function reset() {
  for (const h of humans ?? []) for (const m of Object.values(h.meshes)) scene.remove(m);
  pickable.length = 0;
  drag?.release();
  world = createWorld();
  world.gravity.y = gravity;
  humans = [];
  spawn();
}
const MAX_HUMANS = 8; // a bigger pile costs 50+ ms per frame
function spawn() {
  if (humans.length >= MAX_HUMANS) return;
  const h = spawnHuman(world, [(Math.random() - 0.5) * 3, 1 + humans.length * 0.5, (Math.random() - 0.5) * 3]);
  h.meshes = buildHumanMeshes();
  for (const [n, m] of Object.entries(h.meshes)) { m.userData.body = h.bodies[n]; scene.add(m); pickable.push(m); }
  humans.push(h);
}

const $ = (id) => document.getElementById(id);
$('spawn').onclick = spawn;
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
  ({ s: spawn, b: blast, r: reset })[e.key.toLowerCase()]?.();
});
$('gravity').oninput = (e) => { gravity = +e.target.value; world.gravity.y = gravity; };
$('slowmo').onchange = (e) => { slowmo = e.target.checked; };
reset();

drag = setupDrag({ renderer, scene, camera, controls, getPickables: () => pickable, getWorld: () => world });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

let frames = 0, fpsT = performance.now();
renderer.setAnimationLoop((t) => {
  stepWorld(world, slowmo ? 1 / 240 : 1 / 60);
  if (humans.some(isLost)) reset();
  for (const h of humans) for (const m of Object.values(h.meshes)) {
    m.position.copy(m.userData.body.position); m.quaternion.copy(m.userData.body.quaternion);
  }
  controls.update();
  renderer.render(scene, camera);
  frames++;
  if (t - fpsT > 500) {
    $('stat-fps').textContent = Math.round((frames * 1000) / (t - fpsT));
    $('stat-humans').textContent = humans.length;
    frames = 0; fpsT = t;
  }
});
