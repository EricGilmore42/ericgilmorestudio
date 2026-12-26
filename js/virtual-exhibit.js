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

const pieces = (typeof artworks !== 'undefined' ? artworks : []).filter(
  (a) => a.images && a.images.length > 0 || a.thumbnail
);

// ── Room sizing: scales with how many paintings there are ──
const SPACING = 3.6; // meters of wall per painting
const WALL_HEIGHT = 5;
const EYE_HEIGHT = 1.7;
const side = Math.max(14, (pieces.length * SPACING) / 4);
const half = side / 2;

// ── Renderer / scene / camera ──
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a1a);
scene.fog = new THREE.Fog(0x1a1a1a, side * 0.35, side * 0.95);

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

// ── Checkerboard floor texture (procedural, no asset file needed) ──
function makeCheckerTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillRect(32, 32, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(side / 2, side / 2);
  return tex;
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(side, side),
  new THREE.MeshBasicMaterial({ map: makeCheckerTexture() })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(side, side),
  new THREE.MeshBasicMaterial({ color: 0x111111 })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = WALL_HEIGHT;
scene.add(ceiling);

const wallMaterial = new THREE.MeshBasicMaterial({ color: 0xece7df });
const wallGeo = new THREE.PlaneGeometry(side, WALL_HEIGHT);

const northWall = new THREE.Mesh(wallGeo, wallMaterial);
northWall.position.set(0, WALL_HEIGHT / 2, -half);
scene.add(northWall);

const southWall = new THREE.Mesh(wallGeo, wallMaterial);
southWall.position.set(0, WALL_HEIGHT / 2, half);
southWall.rotation.y = Math.PI;
scene.add(southWall);

const eastWall = new THREE.Mesh(wallGeo, wallMaterial);
eastWall.position.set(half, WALL_HEIGHT / 2, 0);
eastWall.rotation.y = -Math.PI / 2;
scene.add(eastWall);

const westWall = new THREE.Mesh(wallGeo, wallMaterial);
westWall.position.set(-half, WALL_HEIGHT / 2, 0);
westWall.rotation.y = Math.PI / 2;
scene.add(westWall);

// ── Paintings, distributed evenly around the room perimeter ──
const paintingMeshes = [];
const textureLoader = new THREE.TextureLoader();
const perimeter = side * 4;
const step = perimeter / Math.max(pieces.length, 1);

function wallPlacement(distance) {
  let d = ((distance % perimeter) + perimeter) % perimeter;
  if (d < side) {
    return { x: -half + d, z: -half, rotationY: 0 };
  }
  d -= side;
  if (d < side) {
    return { x: half, z: -half + d, rotationY: -Math.PI / 2 };
  }
  d -= side;
  if (d < side) {
    return { x: half - d, z: half, rotationY: Math.PI };
  }
  d -= side;
  return { x: -half, z: half - d, rotationY: Math.PI / 2 };
}

pieces.forEach((piece, i) => {
  const { x, z, rotationY } = wallPlacement(step * (i + 0.5));
  const ratio = (piece.placeholder && piece.placeholder.ratio) || 1;
  const frameHeight = 2.2;
  const frameWidth = frameHeight / ratio;

  const group = new THREE.Group();
  group.position.set(x, EYE_HEIGHT + 0.15, z);
  group.rotation.y = rotationY;
  group.position.x += Math.sin(rotationY) * 0.03;
  group.position.z += Math.cos(rotationY) * 0.03;

  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(frameWidth + 0.2, frameHeight + 0.2),
    new THREE.MeshBasicMaterial({ color: 0x151310 })
  );
  border.position.z = -0.01;
  group.add(border);

  const src = piece.thumbnail || (piece.images && piece.images[0]);
  const placeholderColor = (piece.placeholder && piece.placeholder.color) || '#999999';
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(frameWidth, frameHeight),
    new THREE.MeshBasicMaterial({ color: placeholderColor })
  );
  art.userData.piece = piece;
  group.add(art);
  paintingMeshes.push(art);

  textureLoader.load(src, (tex) => {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    art.material.map = tex;
    art.material.color.set(0xffffff);
    art.material.needsUpdate = true;
  });

  scene.add(group);
});

// ── Movement ──
const controls = new PointerLockControls(camera, document.body);

const move = { forward: false, back: false, left: false, right: false };
const velocity = new THREE.Vector3();
const PLAYER_RADIUS = 0.5;
const SPEED = 4.2;

function onKeyDown(e) {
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
  hint.classList.remove('is-visible');
  crosshair.classList.remove('is-visible');
  infoEl.classList.remove('is-visible');
});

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
    if (dir.lengthSq() > 0) dir.normalize();

    velocity.x -= dir.x * SPEED * 8 * dt;
    velocity.z -= dir.z * SPEED * 8 * dt;

    controls.moveRight(-velocity.x * dt);
    controls.moveForward(-velocity.z * dt);

    const p = controls.object.position;
    p.x = Math.max(-half + PLAYER_RADIUS, Math.min(half - PLAYER_RADIUS, p.x));
    p.z = Math.max(-half + PLAYER_RADIUS, Math.min(half - PLAYER_RADIUS, p.z));
    p.y = EYE_HEIGHT;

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
