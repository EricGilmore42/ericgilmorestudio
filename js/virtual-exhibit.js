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
const pauseBtn = document.getElementById('vePauseBtn');
const soundBtn = document.getElementById('veSoundBtn');
const joystick = document.getElementById('veJoystick');
const joystickKnob = document.getElementById('veJoystickKnob');
const loadingRows = document.getElementById('veLoadingRows');
const inspectEl = document.getElementById('veInspect');
const inspectMedia = document.getElementById('veInspectMedia');
const inspectTitle = document.getElementById('veInspectTitle');
const inspectMeta = document.getElementById('veInspectMeta');
const inspectPrice = document.getElementById('veInspectPrice');
const inspectClose = document.getElementById('veInspectClose');
const eggMessageEl = document.getElementById('veEggMessage');
const eggCloseBtn = document.getElementById('veEggClose');
document.body.classList.add('ve-active');

// Coarse-pointer or no-pointer-lock devices (phones/tablets) get an
// on-screen joystick + drag-to-look instead of mouse + pointer lock.
const touchMode = !document.body.requestPointerLock ||
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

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

// Easter egg: click every painting in order, left room all the way to
// the right one. Facing the hub's default spawn direction (north), west
// is on the player's left and east is on their right.
const EGG_DIRECTION_ORDER = ['west', 'north', 'east', 'south'];
const eggSequence = EGG_DIRECTION_ORDER
  .filter((d) => activeDirections.includes(d))
  .flatMap((d) => groups[activeDirections.indexOf(d)]);
let eggProgress = 0;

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
camera.rotation.order = 'YXZ';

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

// ── Loading screen ──
// Six lines that fill in one at a time, on a fixed clock — not tied to
// real byte-progress events, which jump around unevenly and look bad.
// It loops until the textures are actually ready, then finishes out the
// row it's on and reveals the Enter button.
const LOADING_ROWS = 6;
const ROW_FILL_MS = 260;
for (let i = 0; i < LOADING_ROWS; i++) {
  loadingRows.appendChild(document.createElement('span'));
}
const rowEls = Array.from(loadingRows.children);

const loadingManager = new THREE.LoadingManager();
let assetsReady = false;
function onAssetsReady() {
  assetsReady = true;
}
loadingManager.onLoad = onAssetsReady;
// Safety net: never leave a visitor stuck on the loading screen if one
// texture stalls on a slow connection.
setTimeout(onAssetsReady, 12000);

function runLoaderCycle() {
  rowEls.forEach((row) => { row.style.width = '0%'; });
  let i = 0;
  function fillNext() {
    rowEls[i].style.width = '100%';
    i++;
    if (i < LOADING_ROWS) {
      setTimeout(fillNext, ROW_FILL_MS);
    } else {
      setTimeout(() => {
        if (assetsReady) {
          overlay.classList.remove('is-loading');
        } else {
          runLoaderCycle();
        }
      }, ROW_FILL_MS);
    }
  }
  fillNext();
}
runLoaderCycle();

// ── Paintings ──
const paintingMeshes = [];
const textureLoader = new THREE.TextureLoader(loadingManager);
const canvasEdgeMaterial = new THREE.MeshStandardMaterial({ color: 0xdcd6c6, roughness: 0.95 });

// Frame "moldings" to pick from — paired by contrast against the
// painting's own dominant color so each piece gets a frame that sets it
// off rather than one identical frame for the whole gallery.
const DARK_FRAMES = [
  { color: 0x1a1512, molding: 0.085, metalness: 0.08, roughness: 0.75 }, // dark walnut
  { color: 0x0b0b0c, molding: 0.05, metalness: 0.35, roughness: 0.35 },  // thin black modern
  { color: 0x2b2b2e, molding: 0.065, metalness: 0.25, roughness: 0.55 }, // graphite / steel
];
const LIGHT_FRAMES = [
  { color: 0xcfc6ab, molding: 0.06, metalness: 0.05, roughness: 0.9 },  // raw whitewashed wood
  { color: 0xb5903f, molding: 0.075, metalness: 0.65, roughness: 0.3 }, // gold leaf
  { color: 0xcac4ba, molding: 0.05, metalness: 0.1, roughness: 0.8 },   // driftwood gray
];
const frameMaterialCache = new Map();

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function pickFrameStyle(piece) {
  const hex = (piece.placeholder && piece.placeholder.color) || '#999999';
  const c = new THREE.Color(hex);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  // Light painting → dark frame to set it off; dark painting → light frame.
  const bucket = lum > 0.55 ? DARK_FRAMES : LIGHT_FRAMES;
  return bucket[hashStr(piece.title || String(piece.id)) % bucket.length];
}

function frameMaterialFor(style) {
  let mat = frameMaterialCache.get(style);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: style.color,
      metalness: style.metalness,
      roughness: style.roughness,
    });
    frameMaterialCache.set(style, mat);
  }
  return mat;
}

function mountPainting(piece, x, z, rotationY) {
  const size = parseDimensionsInches(piece.dimensions) || DEFAULT_SIZE;
  const frameWidth = size.widthM;
  const frameHeight = size.heightM;
  const style = pickFrameStyle(piece);
  const moldingWidth = style.molding;
  const canvasDepth = 0.035;
  const frameDepth = canvasDepth + 0.035;

  const group = new THREE.Group();
  group.position.set(x, HANG_CENTER, z);
  group.rotation.y = rotationY;
  // Tiny nudge off the wall surface to avoid z-fighting with the wall mesh;
  // the frame/canvas geometry itself supplies the real museum-style depth.
  group.position.x += Math.sin(rotationY) * 0.005;
  group.position.z += Math.cos(rotationY) * 0.005;

  const placeholderColor = (piece.placeholder && piece.placeholder.color) || '#999999';
  const frontMaterial = new THREE.MeshBasicMaterial({ color: placeholderColor });
  const art = new THREE.Mesh(
    new THREE.BoxGeometry(frameWidth, frameHeight, canvasDepth),
    [canvasEdgeMaterial, canvasEdgeMaterial, canvasEdgeMaterial, canvasEdgeMaterial, frontMaterial, canvasEdgeMaterial]
  );
  art.position.z = canvasDepth / 2;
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
      frontMaterial.map = tex;
      frontMaterial.color.set(0xffffff);
      frontMaterial.needsUpdate = true;
    });
  }

  // Frame molding: four bars proud of the wall, cupping the canvas like a
  // real museum frame instead of a flat printed border.
  const frameMat = frameMaterialFor(style);
  const barZ = frameDepth / 2;
  const half = moldingWidth / 2;
  const bars = [
    [frameWidth + moldingWidth * 2, moldingWidth, 0, frameHeight / 2 + half],
    [frameWidth + moldingWidth * 2, moldingWidth, 0, -(frameHeight / 2 + half)],
    [moldingWidth, frameHeight, -(frameWidth / 2 + half), 0],
    [moldingWidth, frameHeight, frameWidth / 2 + half, 0],
  ];
  bars.forEach(([w, h, bx, by]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, frameDepth), frameMat);
    bar.position.set(bx, by, barZ);
    group.add(bar);
  });

  const workLight = new THREE.PointLight(0xffd9a0, 18, 5, 2);
  workLight.position.set(0, frameHeight / 2 + 0.5, frameDepth + 0.6);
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
  // Walk the left wall start-to-end, then the right wall start-to-end —
  // a straight line through the room rather than zigzagging between
  // walls at every step — so the egg sequence reads the same way.
  const splitAt = Math.ceil(group.length / 2);
  const leftItems = group.slice(0, splitAt);
  const rightItems = group.slice(splitAt);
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

// ── Audio: procedural footsteps + a muffled warehouse drone ──
// Generated entirely with the Web Audio API (no asset files) so there's
// nothing to license/host — oscillators + filtered noise for the room
// tone, short filtered noise bursts for footsteps.
let audioCtx = null;
let masterGain = null;
let muted = false;
const STEP_INTERVAL = 0.42;
let stepTimer = STEP_INTERVAL;

function startAmbient() {
  const ambientGain = audioCtx.createGain();
  ambientGain.gain.value = 0.06;
  ambientGain.connect(masterGain);

  [55, 58, 110].forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    osc.type = i === 2 ? 'sine' : 'sawtooth';
    osc.frequency.value = freq;
    const gain = audioCtx.createGain();
    gain.gain.value = i === 2 ? 0.5 : 0.25;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    osc.connect(filter).connect(gain).connect(ambientGain);
    osc.start();
  });

  const bufferSize = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const noiseFilter = audioCtx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.value = 500;
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.value = 0.4;
  noise.connect(noiseFilter).connect(noiseGain).connect(ambientGain);
  noise.start();

  // Slow LFO on the noise filter cutoff for a subtle "breathing" room tone.
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 80;
  lfo.connect(lfoGain).connect(noiseFilter.frequency);
  lfo.start();
}

function initAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(audioCtx.destination);
  startAmbient();
}

function playFootstep() {
  if (!audioCtx || muted) return;
  const dur = 0.12;
  const bufferSize = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const t = i / bufferSize;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 180 + Math.random() * 60;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.5 + Math.random() * 0.15;
  src.connect(filter).connect(gain).connect(masterGain);
  src.start();
}

function setMuted(next) {
  muted = next;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  soundBtn.classList.toggle('is-muted', muted);
  soundBtn.textContent = muted ? '✕' : '♪';
}
soundBtn.addEventListener('click', () => setMuted(!muted));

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

// ── Touch joystick (movement) ──
const joystickVector = { x: 0, z: 0 };
let joystickTouchId = null;
let joystickCenter = { x: 0, y: 0 };
const JOY_RADIUS = 45;

function onJoystickStart(e) {
  const t = e.changedTouches[0];
  joystickTouchId = t.identifier;
  const rect = joystick.getBoundingClientRect();
  joystickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  e.preventDefault();
  e.stopPropagation();
}
function onJoystickMove(e) {
  for (const t of e.changedTouches) {
    if (t.identifier !== joystickTouchId) continue;
    let dx = t.clientX - joystickCenter.x;
    let dy = t.clientY - joystickCenter.y;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_RADIUS) { dx = (dx / dist) * JOY_RADIUS; dy = (dy / dist) * JOY_RADIUS; }
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joystickVector.x = dx / JOY_RADIUS;
    joystickVector.z = -dy / JOY_RADIUS;
    e.preventDefault();
  }
}
function onJoystickEnd(e) {
  for (const t of e.changedTouches) {
    if (t.identifier !== joystickTouchId) continue;
    joystickTouchId = null;
    joystickVector.x = 0;
    joystickVector.z = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  }
}
joystick.addEventListener('touchstart', onJoystickStart, { passive: false });
window.addEventListener('touchmove', onJoystickMove, { passive: false });
window.addEventListener('touchend', onJoystickEnd);
window.addEventListener('touchcancel', onJoystickEnd);

// ── Touch drag-to-look (camera) ──
let lookTouchId = null;
let lastLookX = 0;
let lastLookY = 0;
let tapStartX = 0;
let tapStartY = 0;
let tapStartTime = 0;
const LOOK_SENSITIVITY = 0.0035;
const PITCH_LIMIT = Math.PI / 2 - 0.01;
const TAP_MAX_MOVE = 12;
const TAP_MAX_MS = 350;

function onStageTouchStart(e) {
  if (controls.isLocked) return;
  for (const t of e.changedTouches) {
    if (t.identifier === joystickTouchId || lookTouchId !== null) continue;
    lookTouchId = t.identifier;
    lastLookX = t.clientX;
    lastLookY = t.clientY;
    tapStartX = t.clientX;
    tapStartY = t.clientY;
    tapStartTime = performance.now();
  }
}
function onStageTouchMove(e) {
  if (!active || controls.isLocked) return;
  for (const t of e.changedTouches) {
    if (t.identifier !== lookTouchId) continue;
    const dx = t.clientX - lastLookX;
    const dy = t.clientY - lastLookY;
    lastLookX = t.clientX;
    lastLookY = t.clientY;
    camera.rotation.y -= dx * LOOK_SENSITIVITY;
    camera.rotation.x = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, camera.rotation.x - dy * LOOK_SENSITIVITY));
    e.preventDefault();
  }
}
function onStageTouchEnd(e) {
  for (const t of e.changedTouches) {
    if (t.identifier !== lookTouchId) continue;
    lookTouchId = null;
    const moved = Math.hypot(t.clientX - tapStartX, t.clientY - tapStartY);
    if (moved < TAP_MAX_MOVE && performance.now() - tapStartTime < TAP_MAX_MS) {
      tryInspect();
    }
  }
}
stage.addEventListener('touchstart', onStageTouchStart, { passive: true });
stage.addEventListener('touchmove', onStageTouchMove, { passive: false });
stage.addEventListener('touchend', onStageTouchEnd);
stage.addEventListener('touchcancel', onStageTouchEnd);

// ── Unified play/pause state (desktop pointer-lock or mobile touch) ──
let active = false;

function showHud() {
  hint.classList.add('is-visible');
  crosshair.classList.add('is-visible');
  pauseBtn.classList.add('is-visible');
  soundBtn.classList.add('is-visible');
  if (touchMode) joystick.classList.add('is-visible');
  document.body.classList.add('ve-playing');
}
function hideHud() {
  hint.classList.remove('is-visible');
  crosshair.classList.remove('is-visible');
  pauseBtn.classList.remove('is-visible');
  joystick.classList.remove('is-visible');
  infoEl.classList.remove('is-visible');
  document.body.classList.remove('ve-playing');
  // Keep the sound toggle reachable on the pause screen rather than
  // vanishing along with the rest of the in-play HUD.
  soundBtn.classList.add('is-visible');
}
function pauseExperience() {
  active = false;
  overlay.classList.add('is-visible');
  overlayNote.textContent = touchMode ? 'Paused — tap to resume.' : 'Paused — click to resume.';
  enterBtn.textContent = touchMode ? 'Tap to Resume' : 'Click to Resume';
  exitLink.classList.add('is-visible');
  hideHud();
  move.forward = move.back = move.left = move.right = false;
  joystickVector.x = joystickVector.z = 0;
}

hint.textContent = touchMode
  ? 'Drag to look · Joystick to move · ❚❚ to pause'
  : 'WASD to move · Mouse to look · Esc to pause';
overlayNote.textContent = touchMode ? 'Tap Enter, then drag to look and use the joystick to walk.' : '';

enterBtn.addEventListener('click', () => {
  initAudio();
  if (touchMode) {
    active = true;
    overlay.classList.remove('is-visible');
    showHud();
  } else {
    controls.lock();
  }
});

pauseBtn.addEventListener('click', () => {
  if (touchMode) pauseExperience();
  else controls.unlock();
});

controls.addEventListener('lock', () => {
  active = true;
  overlay.classList.remove('is-visible');
  showHud();
});

controls.addEventListener('unlock', () => {
  // Inspecting a painting deliberately releases pointer lock so the OS
  // cursor can click the close button — don't show the pause screen too.
  if (inspecting) return;
  pauseExperience();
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

// ── Click a painting: detail view + the "watching paint dry" egg ──
let inspecting = false;

function resolveGalleryImages(piece) {
  const images = piece.images && piece.images.length ? piece.images : (piece.thumbnail ? [piece.thumbnail] : []);
  // Same ordering the main painting page uses, so the modal shows the
  // same set of detail photos — just without a full page navigation.
  return images;
}

function openInspect(piece) {
  inspecting = true;
  inspectMedia.innerHTML = '';
  resolveGalleryImages(piece).forEach((src, i) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = `${piece.title} — view ${i + 1}`;
    img.loading = i === 0 ? 'eager' : 'lazy';
    inspectMedia.appendChild(img);
  });
  inspectTitle.textContent = piece.title;
  inspectMeta.textContent = [piece.year, piece.medium, piece.dimensions].filter(Boolean).join(' · ');
  inspectPrice.textContent = piece.sold ? 'Sold' : (piece.price ? `$${piece.price.toLocaleString()}` : '');
  inspectEl.classList.add('is-visible');
  infoEl.classList.remove('is-visible');
  move.forward = move.back = move.left = move.right = false;
  joystickVector.x = joystickVector.z = 0;
  if (!touchMode && controls.isLocked) controls.unlock();
}

function closeInspect() {
  inspecting = false;
  inspectEl.classList.remove('is-visible');
  if (!touchMode && active) controls.lock();
}
inspectClose.addEventListener('click', closeInspect);
inspectEl.addEventListener('click', (e) => {
  if (e.target === inspectEl) closeInspect();
});

function revealEgg() {
  inspecting = true;
  eggMessageEl.classList.add('is-visible');
  move.forward = move.back = move.left = move.right = false;
  joystickVector.x = joystickVector.z = 0;
  if (!touchMode && controls.isLocked) controls.unlock();
}

function closeEgg() {
  inspecting = false;
  eggMessageEl.classList.remove('is-visible');
  if (!touchMode && active) controls.lock();
}
eggCloseBtn.addEventListener('click', closeEgg);
eggMessageEl.addEventListener('click', (e) => {
  if (e.target === eggMessageEl) closeEgg();
});

function registerEggClick(piece) {
  if (eggSequence[eggProgress] === piece) {
    eggProgress++;
    if (eggProgress === eggSequence.length) {
      eggProgress = 0;
      return true;
    }
  } else {
    eggProgress = eggSequence[0] === piece ? 1 : 0;
  }
  return false;
}

function tryInspect() {
  if (!active || inspecting) return;
  raycaster.setFromCamera(centerVec, camera);
  const hits = raycaster.intersectObjects(paintingMeshes, false);
  const hit = hits.find((h) => h.distance <= INTERACT_DISTANCE);
  if (!hit) return;
  const piece = hit.object.userData.piece;
  // Completing the sequence shows the egg popup instead of the normal
  // painting detail view for that final click.
  if (registerEggClick(piece)) {
    revealEgg();
  } else {
    openInspect(piece);
  }
}

// Listen on document.body, not the canvas: PointerLockControls locks
// document.body (see its construction below), and clicks while locked
// are delivered to the locked element itself rather than hit-tested
// against whatever visually sits under the (hidden) cursor.
document.body.addEventListener('click', (e) => {
  if (touchMode || !controls.isLocked) return;
  if (e.target.closest('.ve-icon-btn')) return;
  tryInspect();
});

// ── Main loop ──
const clock = new THREE.Clock();
let bobPhase = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (active && !inspecting) {
    velocity.x -= velocity.x * 8 * dt;
    velocity.z -= velocity.z * 8 * dt;

    const dir = new THREE.Vector3(
      Number(move.right) - Number(move.left) + (touchMode ? joystickVector.x : 0),
      0,
      Number(move.forward) - Number(move.back) + (touchMode ? joystickVector.z : 0)
    );
    const len = dir.length();
    const moving = len > 0.01;
    if (len > 1) dir.divideScalar(len);

    velocity.x -= dir.x * SPEED * 8 * dt;
    velocity.z -= dir.z * SPEED * 8 * dt;

    controls.moveRight(-velocity.x * dt);
    controls.moveForward(-velocity.z * dt);

    const p = controls.object.position;
    resolveCollisions(p);

    bobPhase += moving ? dt * 8 : 0;
    p.y = EYE_HEIGHT + (moving ? Math.sin(bobPhase) * 0.035 : 0);

    if (moving) {
      stepTimer += dt;
      if (stepTimer >= STEP_INTERVAL) {
        stepTimer = 0;
        playFootstep();
      }
    } else {
      stepTimer = STEP_INTERVAL;
    }

    updateInfoPanel();
  }

  renderer.render(scene, camera);
}

resize();
animate();
