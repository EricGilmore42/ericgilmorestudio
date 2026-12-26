import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const stage = document.getElementById('veStage');
const canvas = document.getElementById('veCanvas');
const overlay = document.getElementById('veOverlay');
const overlayNote = document.getElementById('veOverlayNote');
const enterBtn = document.getElementById('veEnterBtn');
const hint = document.getElementById('veHint');
const infoEl = document.getElementById('veInfo');
const crosshair = document.getElementById('veCrosshair');
const exitLink = document.getElementById('veExitLink');
document.body.classList.add('ve-active');

const MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
]);

const pieces = (typeof artworks !== 'undefined' ? artworks : []).filter(
  (a) => (a.images && a.images.length > 0) || a.thumbnail
);

// ── Tunables ──
const HUB_HALF = 5;       // hub is a HUB_HALF*2 square
const CORRIDOR_WIDTH = 5; // also used as the doorway opening width
const WALL_HEIGHT = 5.5;
const EYE_HEIGHT = 1.7;
const HANG_CENTER = 1.7;  // real-gallery convention: hang art centered at this height
const SPACING_ALONG = 3.2;
const PLAYER_RADIUS = 0.5;
const SPEED = 4.2;
const DEFAULT_SIZE = { widthM: 1.1, heightM: 1.4 };

function parseDimensionsInches(str) {
  if (!str) return null;
  const m = String(str).match(/([\d.]+)\s*["”″]?\s*[x×]\s*([\d.]+)/i);
  if (!m) return null;
  const w = parseFloat(m[1]);
  const h = parseFloat(m[2]);
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return null;
  return { widthM: w * 0.0254, heightM: h * 0.0254 };
}

function splitEvenly(arr, parts) {
  const result = [];
  let start = 0;
  for (let i = 0; i < parts; i++) {
    const count = Math.ceil((arr.length - start) / (parts - i));
    result.push(arr.slice(start, start + count));
    start += count;
  }
  return result;
}

const numGroups = Math.min(4, Math.max(1, Math.ceil(pieces.length / 6)));
const groups = splitEvenly(pieces, numGroups);
const directionOrder = ['north', 'east', 'west', 'south'];
const activeDirections = directionOrder.slice(0, numGroups);

const AXIS = {
  north: { axis: 'z', sign: -1 },
  south: { axis: 'z', sign: 1 },
  east: { axis: 'x', sign: 1 },
  west: { axis: 'x', sign: -1 },
};

// ── Renderer / scene / camera ──
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x15151a);
scene.fog = new THREE.Fog(0x15151a, 9, 26);

const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
camera.position.set(0, EYE_HEIGHT, 0);

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// ── Lighting: dim ambient + warm work-light per painting ──
scene.add(new THREE.AmbientLight(0x45444c, 1.6));
scene.add(new THREE.HemisphereLight(0x4a4a54, 0x16161a, 1.4));

// ── Procedural worn-concrete floor texture ──
function makeConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4a4842';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 90; i++) {
    const shade = 60 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
    const x = Math.floor(Math.random() * 64);
    const y = Math.floor(Math.random() * 64);
    const s = 1 + Math.floor(Math.random() * 3);
    ctx.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

const floorMaterial = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(), roughness: 0.95 });
const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x716d64, roughness: 0.9 });
const ceilingMaterial = new THREE.MeshStandardMaterial({ color: 0x0f0f11, roughness: 0.95 });
const baseboardMaterial = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.8 });
const beamMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 0.7 });
const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x12100e, roughness: 0.6 });

// ── Collision: flat list of wall line segments (gaps = no segment = walkable) ──
const segments = [];

function addWall(x1, z1, x2, z2, rotationY) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  if (length < 0.05) return;
  const midX = (x1 + x2) / 2;
  const midZ = (z1 + z2) / 2;

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length, WALL_HEIGHT), wallMaterial);
  mesh.position.set(midX, WALL_HEIGHT / 2, midZ);
  mesh.rotation.y = rotationY;
  scene.add(mesh);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(length, 0.3, 0.06), baseboardMaterial);
  baseboard.position.set(midX, 0.15, midZ);
  baseboard.rotation.y = rotationY;
  scene.add(baseboard);

  segments.push({ x1, z1, x2, z2 });
}

function addBeams(xMin, xMax, zMin, zMax, y) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  if (w >= d) {
    const count = Math.max(2, Math.round(w / 3));
    for (let i = 1; i < count; i++) {
      const x = xMin + (w * i) / count;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, d), beamMaterial);
      beam.position.set(x, y, (zMin + zMax) / 2);
      scene.add(beam);
    }
  } else {
    const count = Math.max(2, Math.round(d / 3));
    for (let i = 1; i < count; i++) {
      const z = zMin + (d * i) / count;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, 0.2), beamMaterial);
      beam.position.set((xMin + xMax) / 2, y, z);
      scene.add(beam);
    }
  }
}

function addFloorCeiling(xMin, xMax, zMin, zMax) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  scene.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilingMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(cx, WALL_HEIGHT, cz);
  scene.add(ceiling);
}

// ── Paintings ──
const paintingMeshes = [];
const textureLoader = new THREE.TextureLoader();

function mountPainting(piece, x, z, rotationY) {
  const size = parseDimensionsInches(piece.dimensions) || DEFAULT_SIZE;
  const frameWidth = size.widthM;
  const frameHeight = size.heightM;

  const group = new THREE.Group();
  group.position.set(x, HANG_CENTER, z);
  group.rotation.y = rotationY;
  group.position.x += Math.sin(rotationY) * 0.03;
  group.position.z += Math.cos(rotationY) * 0.03;

  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(frameWidth + 0.12, frameHeight + 0.12),
    frameMaterial
  );
  border.position.z = -0.01;
  group.add(border);

  const placeholderColor = (piece.placeholder && piece.placeholder.color) || '#999999';
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(frameWidth, frameHeight),
    new THREE.MeshBasicMaterial({ color: placeholderColor })
  );
  art.userData.piece = piece;
  group.add(art);
  paintingMeshes.push(art);

  // Prefer a raw camera photo over the thumbnail: thumbnails are often
  // Canva "framed mockup" composites (confirmed via their file metadata),
  // which look wrong stretched onto a true-to-scale frame.
  const rawPhoto = (piece.images || []).find((src) => src !== piece.thumbnail);
  const src = rawPhoto || piece.thumbnail || (piece.images && piece.images[0]);
  if (src) {
    textureLoader.load(src, (tex) => {
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      art.material.map = tex;
      art.material.color.set(0xffffff);
      art.material.needsUpdate = true;
    });
  }

  const workLight = new THREE.PointLight(0xffd9a0, 18, 5, 2);
  workLight.position.set(0, frameHeight / 2 + 0.5, 0.7);
  group.add(workLight);

  scene.add(group);
}

// ── Hub ──
function buildHub() {
  const half = HUB_HALF;
  const doorHalf = CORRIDOR_WIDTH / 2;

  function hubWall(direction, x1, z1, x2, z2, rotationY, axisIsX) {
    if (!activeDirections.includes(direction)) {
      addWall(x1, z1, x2, z2, rotationY);
      return;
    }
    if (axisIsX) {
      addWall(x1, z1, -doorHalf, z1, rotationY);
      addWall(doorHalf, z1, x2, z2, rotationY);
    } else {
      addWall(x1, z1, x1, -doorHalf, rotationY);
      addWall(x1, doorHalf, x2, z2, rotationY);
    }
  }

  hubWall('north', -half, -half, half, -half, 0, true);
  hubWall('south', -half, half, half, half, Math.PI, true);
  hubWall('east', half, -half, half, half, -Math.PI / 2, false);
  hubWall('west', -half, -half, -half, half, Math.PI / 2, false);

  addFloorCeiling(-half, half, -half, half);
  addBeams(-half, half, -half, half, WALL_HEIGHT - 0.2);
}

// ── Spoke room (corridor off one hub wall) ──
function buildSpoke(direction, group) {
  const { axis, sign } = AXIS[direction];
  const leftItems = group.filter((_, i) => i % 2 === 0);
  const rightItems = group.filter((_, i) => i % 2 === 1);
  const perSideMax = Math.max(leftItems.length, rightItems.length, 1);
  const depth = Math.max(6, perSideMax * SPACING_ALONG + 2);

  const near = sign * HUB_HALF;
  const far = sign * (HUB_HALF + depth);
  const toXZ = (primary, secondary) =>
    axis === 'z' ? { x: secondary, z: primary } : { x: primary, z: secondary };

  const sideRotation = axis === 'z'
    ? { neg: Math.PI / 2, pos: -Math.PI / 2 }
    : { neg: 0, pos: Math.PI };

  [[-CORRIDOR_WIDTH / 2, sideRotation.neg], [CORRIDOR_WIDTH / 2, sideRotation.pos]].forEach(
    ([secondary, rotationY]) => {
      const p1 = toXZ(near, secondary);
      const p2 = toXZ(far, secondary);
      addWall(p1.x, p1.z, p2.x, p2.z, rotationY);
    }
  );

  const farRotation = axis === 'z'
    ? (sign === -1 ? 0 : Math.PI)
    : (sign === 1 ? -Math.PI / 2 : Math.PI / 2);
  const f1 = toXZ(far, -CORRIDOR_WIDTH / 2);
  const f2 = toXZ(far, CORRIDOR_WIDTH / 2);
  addWall(f1.x, f1.z, f2.x, f2.z, farRotation);

  const bboxX = [];
  const bboxZ = [];
  [near, far].forEach((primary) => {
    [-CORRIDOR_WIDTH / 2, CORRIDOR_WIDTH / 2].forEach((secondary) => {
      const { x, z } = toXZ(primary, secondary);
      bboxX.push(x); bboxZ.push(z);
    });
  });
  const xMin = Math.min(...bboxX), xMax = Math.max(...bboxX);
  const zMin = Math.min(...bboxZ), zMax = Math.max(...bboxZ);
  addFloorCeiling(xMin, xMax, zMin, zMax);
  addBeams(xMin, xMax, zMin, zMax, WALL_HEIGHT - 0.2);

  const span = depth - 1.0;
  function placeSide(items, secondary, rotationY) {
    const c = items.length;
    if (!c) return;
    const step = span / c;
    items.forEach((piece, i) => {
      const primary = near + sign * (0.5 + step * (i + 0.5));
      const { x, z } = toXZ(primary, secondary);
      mountPainting(piece, x, z, rotationY);
    });
  }
  placeSide(leftItems, -CORRIDOR_WIDTH / 2, sideRotation.neg);
  placeSide(rightItems, CORRIDOR_WIDTH / 2, sideRotation.pos);
}

buildHub();
groups.forEach((group, i) => buildSpoke(activeDirections[i], group));

// ── Movement ──
const controls = new PointerLockControls(camera, document.body);

const move = { forward: false, back: false, left: false, right: false };
const velocity = new THREE.Vector3();

function onKeyDown(e) {
  if (MOVE_KEYS.has(e.code)) e.preventDefault();
  switch (e.code) {
    case 'KeyW': case 'ArrowUp': move.forward = true; break;
    case 'KeyS': case 'ArrowDown': move.back = true; break;
    case 'KeyA': case 'ArrowLeft': move.left = true; break;
    case 'KeyD': case 'ArrowRight': move.right = true; break;
  }
}
function onKeyUp(e) {
  switch (e.code) {
    case 'KeyW': case 'ArrowUp': move.forward = false; break;
    case 'KeyS': case 'ArrowDown': move.back = false; break;
    case 'KeyA': case 'ArrowLeft': move.left = false; break;
    case 'KeyD': case 'ArrowRight': move.right = false; break;
  }
}
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

enterBtn.addEventListener('click', () => controls.lock());

controls.addEventListener('lock', () => {
  overlay.classList.remove('is-visible');
  hint.classList.add('is-visible');
  crosshair.classList.add('is-visible');
});

controls.addEventListener('unlock', () => {
  overlay.classList.add('is-visible');
  overlayNote.textContent = 'Paused — click to resume.';
  enterBtn.textContent = 'Click to Resume';
  exitLink.classList.add('is-visible');
  hint.classList.remove('is-visible');
  crosshair.classList.remove('is-visible');
  infoEl.classList.remove('is-visible');
});

// ── Circle-vs-segment collision ──
function resolveCollisions(p) {
  for (const seg of segments) {
    const dx = seg.x2 - seg.x1;
    const dz = seg.z2 - seg.z1;
    const lenSq = dx * dx + dz * dz;
    let t = lenSq > 0 ? ((p.x - seg.x1) * dx + (p.z - seg.z1) * dz) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = seg.x1 + t * dx;
    const cz = seg.z1 + t * dz;
    const ox = p.x - cx;
    const oz = p.z - cz;
    const distSq = ox * ox + oz * oz;
    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS && distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const push = PLAYER_RADIUS - dist;
      p.x += (ox / dist) * push;
      p.z += (oz / dist) * push;
    }
  }
}

// ── Looking-at-a-painting info panel ──
const raycaster = new THREE.Raycaster();
const centerVec = new THREE.Vector2(0, 0);
const INTERACT_DISTANCE = 5.5;

function updateInfoPanel() {
  raycaster.setFromCamera(centerVec, camera);
  const hits = raycaster.intersectObjects(paintingMeshes, false);
  const hit = hits.find((h) => h.distance <= INTERACT_DISTANCE);
  if (!hit) {
    infoEl.classList.remove('is-visible');
    return;
  }
  const p = hit.object.userData.piece;
  const bits = [p.year, p.medium, p.dimensions].filter(Boolean).join(' · ');
  const price = p.sold ? 'Sold' : (p.price ? `$${p.price.toLocaleString()}` : '');
  infoEl.innerHTML = `<strong>${p.title}</strong><span>${bits}</span>${price ? `<span>${price}</span>` : ''}`;
  infoEl.classList.add('is-visible');
}

// ── Main loop ──
const clock = new THREE.Clock();
let bobPhase = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (controls.isLocked) {
    velocity.x -= velocity.x * 8 * dt;
    velocity.z -= velocity.z * 8 * dt;

    const dir = new THREE.Vector3(
      Number(move.right) - Number(move.left),
      0,
      Number(move.forward) - Number(move.back)
    );
    const moving = dir.lengthSq() > 0;
    if (moving) dir.normalize();

    velocity.x -= dir.x * SPEED * 8 * dt;
    velocity.z -= dir.z * SPEED * 8 * dt;

    controls.moveRight(-velocity.x * dt);
    controls.moveForward(-velocity.z * dt);

    const p = controls.object.position;
    resolveCollisions(p);

    bobPhase += moving ? dt * 8 : 0;
    p.y = EYE_HEIGHT + (moving ? Math.sin(bobPhase) * 0.035 : 0);

    updateInfoPanel();
  }

  renderer.render(scene, camera);
}

resize();
animate();

if (!document.body.requestPointerLock) {
  overlayNote.textContent = 'This experience needs a mouse and keyboard — best viewed on desktop.';
  enterBtn.disabled = true;
}
