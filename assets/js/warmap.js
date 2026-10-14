// warmap.js — 3D "war table" of Las Venturas (SA-MP gangzone style).
// API: createWarMap(container, { states, labels = true, interactive = true })
//   -> null (no WebGL) | { setState(i, {instant}), setInsets({left,right,top,bottom}), resize(), dispose(), get state() }
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ------------------------------------------------------------------ data */

const GRID = [
  'YB YB PP PP PP PP SB SB SB KA KA KA',
  'WW WW RW RW RW EM EM RE RE RO KA KA',
  'WW WW RW RW RW EM EM RE RE RO RO CR',
  'BF BF AP AP VI ST ST OV OV OV RO CR',
  'BF BF AP AP VI ST ST OV OV OV CR CR',
  'BF BF AP AP RC ST ST CA CA PG PG CR',
  'GG GG AP AP RC ST ST CA CA PG PG SR',
  'GG GG AP AP FD ST ST CL CL LS LS SR',
  'GG GG FR FR FD ST ST CL CL LS LS SR',
  'GG FR FR RI RI RI RS RS RS RS LS SR',
].map((r) => r.split(' '));

const CODES = {
  YB: ['yellow-bell', 'Yellow Bell', 'golf'],
  PP: ['prickle-pine', 'Prickle Pine', 'res'],
  SB: ['spinybed', 'Spinybed', 'res'],
  KA: ['kacc', 'K.A.C.C. Military Fuels', 'tanks'],
  WW: ['whitewood', 'Whitewood Estates', 'res'],
  RW: ['redsands-west', 'Redsands West', 'res'],
  EM: ['emerald-isle', 'The Emerald Isle', 'casino'],
  RE: ['redsands-east', 'Redsands East', 'res'],
  RO: ['roca-escalante', 'Roca Escalante', 'res'],
  CR: ['creek', 'Creek', 'res'],
  BF: ['blackfield', 'Blackfield', 'res'],
  AP: ['airport', 'Las Venturas Airport', 'airport'],
  VI: ['visage', 'The Visage', 'casino'],
  ST: ['strip', 'The Strip', 'strip'],
  OV: ['old-strip', 'Old Venturas Strip', 'mid'],
  RC: ['royal-casino', 'Royal Casino', 'casino'],
  CA: ['caligulas', "Caligula's Palace", 'casino'],
  PG: ['pilgrim', 'Pilgrim', 'mid'],
  GG: ['greenglass', 'Greenglass College', 'college'],
  FD: ['four-dragons', 'The Four Dragons Casino', 'casino'],
  CL: ['come-a-lot', 'Come-A-Lot', 'casino'],
  LS: ['linden-side', 'Linden Side', 'res'],
  SR: ['sobell', 'Sobell Rail Yards', 'rail'],
  FR: ['freight-depot', 'LVA Freight Depot', 'ind'],
  RI: ['randolph', 'Randolph Industrial Estate', 'ind'],
  RS: ['rockshore', 'Rockshore East', 'res'],
};

const COLS = 12, ROWS = 10, C = 10;          // cell size in world units
const HALF_W = (COLS * C) / 2, HALF_D = (ROWS * C) / 2;
const RING = { hx: HALF_W + 6, hz: HALF_D + 6, r: 9 };
const SLAB = 8.6, SLAB_H = 0.12, ZONE = 9.3, ZONE_Y = 0.2;
const ELEV = THREE.MathUtils.degToRad(55);
const BASE_AZ = -0.1;
const FOV = 34;

const FACTION = { yakuza: '#d9412b', rusmafia: '#6f9ccf', third: '#b7b2a8' };
const FACTION_NAME = { yakuza: 'Yakuza', rusmafia: 'Русская мафия', third: 'Другие группировки' };
const AMBER = '#f0a330';
const UNIT_RING = {
  police: '#3d6bff', swat: '#3d6bff', fbi: '#e8c547', army: '#8f9b6a', armytruck: '#8f9b6a',
  ambulance: '#5cc2b4', yakuza: '#d9412b', rusmafia: '#6f9ccf',
};

/* --------------------------------------------------------------- helpers */

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const cellX = (c) => (c - (COLS - 1) / 2) * C;
const cellZ = (r) => (r - (ROWS - 1) / 2) * C;
const lin = (hex) => new THREE.Color(hex); // Color.set handles sRGB -> linear

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch (e) {
    return false;
  }
}

/* ------------------------------------------------------- district table */

function buildDistricts() {
  const byId = {};
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const code = GRID[r][c];
      const [id, name, kind] = CODES[code];
      const cell = { r, c, x: cellX(c), z: cellZ(r), id, kind, idx: r * COLS + c };
      cells.push(cell);
      (byId[id] ||= { id, name, kind, cells: [] }).cells.push(cell);
    }
  }
  for (const d of Object.values(byId)) {
    d.x = d.cells.reduce((s, c) => s + c.x, 0) / d.cells.length;
    d.z = d.cells.reduce((s, c) => s + c.z, 0) / d.cells.length;
    // label anchor: the cell closest to the centroid (keeps L-shaped districts sane)
    const best = [...d.cells].sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
    d.lx = Math.abs(best.x - d.x) + Math.abs(best.z - d.z) > C * 0.8 ? best.x : d.x;
    d.lz = Math.abs(best.x - d.x) + Math.abs(best.z - d.z) > C * 0.8 ? best.z : d.z;
    d.minX = Math.min(...d.cells.map((c) => c.x)) - C / 2;
    d.maxX = Math.max(...d.cells.map((c) => c.x)) + C / 2;
    d.minZ = Math.min(...d.cells.map((c) => c.z)) - C / 2;
    d.maxZ = Math.max(...d.cells.map((c) => c.z)) + C / 2;
  }
  // street axis per cell ('z' = street runs north-south)
  for (const cell of cells) {
    const rnd = mulberry(cell.idx * 7919 + 13);
    cell.axis = ['res', 'golf', 'ind', 'tanks'].includes(cell.kind) && rnd() < 0.5 ? 'x' : 'z';
  }
  // parking slots for unit tokens, ordered so units cluster at the district centre
  for (const d of Object.values(byId)) {
    const sorted = [...d.cells].sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z));
    const offs = [-2.4, 2.4];
    d.slots = [];
    for (const off of offs) {
      for (const cell of sorted) {
        const along = cell.axis === 'z';
        d.slots.push({
          x: cell.x + (along ? 0 : off),
          z: cell.z + (along ? off : 0),
          rot: along ? Math.PI / 2 : 0,
        });
      }
    }
  }
  return { byId, cells };
}

/* ------------------------------------------------------------- city gen */

function generateCity(cells) {
  const boxes = []; // {x,z,w,d,h,y0,col,win,seed}
  const cyls = [];
  const lights = []; // {x,y,z,col:[r,g,b]}
  const slate = ['#1a1f26', '#1d222a', '#20262e', '#171b21', '#232830'];
  const warmSlate = ['#1f1d1c', '#22201d', '#1c1b1a'];

  for (const cell of cells) {
    const rnd = mulberry(cell.idx * 104729 + 7);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const s = SLAB / 2;
    const street = cell.kind === "airport" ? 1.4 : 1.15;
    // two halves either side of the internal street
    const halves = cell.axis === 'z'
      ? [{ x0: cell.x - s, x1: cell.x - street, z0: cell.z - s, z1: cell.z + s }, { x0: cell.x + street, x1: cell.x + s, z0: cell.z - s, z1: cell.z + s }]
      : [{ x0: cell.x - s, x1: cell.x + s, z0: cell.z - s, z1: cell.z - street }, { x0: cell.x - s, x1: cell.x + s, z0: cell.z + street, z1: cell.z + s }];

    const split = (h, minL, maxL, fn) => {
      const longX = h.x1 - h.x0 > h.z1 - h.z0;
      const L0 = longX ? h.x0 : h.z0, L1 = longX ? h.x1 : h.z1;
      let a = L0;
      while (a < L1 - 0.4) {
        let len = minL + rnd() * (maxL - minL);
        if (L1 - (a + len) < minL * 0.7) len = L1 - a;
        const b = Math.min(L1, a + len);
        fn(longX ? { x0: a, x1: b, z0: h.z0, z1: h.z1 } : { x0: h.x0, x1: h.x1, z0: a, z1: b });
        a = b;
      }
    };
    const box = (r, m, h, col, win, y0 = SLAB_H) => {
      const w = r.x1 - r.x0 - m * 2, d = r.z1 - r.z0 - m * 2;
      if (w < 0.2 || d < 0.2 || h <= 0) return;
      boxes.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w, d, h, y0, col, win, seed: rnd() * 100 });
    };
    const shrink = (r, k) => {
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      return { x0: cx - (cx - r.x0) * k, x1: cx + (r.x1 - cx) * k, z0: cz - (cz - r.z0) * k, z1: cz + (r.z1 - cz) * k };
    };

    switch (cell.kind) {
      case 'strip':
      case 'casino': {
        const strip = cell.kind === 'strip';
        for (const h of halves) {
          box(h, 0.12, 0.35 + rnd() * 0.25, pick(slate), 0.12); // podium
          split(h, 2.4, 4.3, (r) => {
            if (rnd() < 0.12) return;
            const tall = strip ? 2.0 + rnd() * 3.2 : 1.3 + rnd() * 2.4;
            const k = 0.62 + rnd() * 0.3;
            const rr = shrink(r, k);
            box(rr, 0.15, tall, pick(slate), strip ? 0.5 : 0.42);
            if (rnd() < 0.45) box(shrink(rr, 0.55), 0.1, tall + 0.3 + rnd() * 0.8, pick(slate), 0.5);
            if (tall > 4.2) lights.push({ x: (rr.x0 + rr.x1) / 2, y: SLAB_H + tall + 0.15, z: (rr.z0 + rr.z1) / 2, col: [3.2, 0.25, 0.15], blink: 1 });
          });
        }
        break;
      }
      case 'mid':
        for (const h of halves) {
          split(h, 1.4, 2.6, (r) => {
            if (rnd() < 0.1) return;
            const twoRows = Math.min(r.x1 - r.x0, r.z1 - r.z0) > 2.6 && rnd() < 0.6;
            if (twoRows) {
              const longX = r.x1 - r.x0 > r.z1 - r.z0;
              const m = longX ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2;
              const a = longX ? { ...r, z1: m } : { ...r, x1: m };
              const b = longX ? { ...r, z0: m } : { ...r, x0: m };
              box(a, 0.16, 0.6 + rnd() * 1.6, pick(slate), 0.3);
              box(b, 0.16, 0.6 + rnd() * 1.6, pick(slate), 0.3);
            } else box(r, 0.18, 0.8 + rnd() * 1.9, pick(slate), 0.3);
          });
        }
        break;
      case 'res':
      case 'golf': {
        const golf = cell.kind === 'golf';
        for (const h of halves) {
          const longX = h.x1 - h.x0 > h.z1 - h.z0;
          const L0 = longX ? h.x0 : h.z0, L1 = longX ? h.x1 : h.z1;
          const S0 = longX ? h.z0 : h.x0, S1 = longX ? h.z1 : h.x1;
          const rows = [S0 + (S1 - S0) * 0.27, S0 + (S1 - S0) * 0.73];
          for (const sv of rows) {
            for (let a = L0 + 0.65; a < L1 - 0.4; a += 1.2) {
              if (rnd() < (golf ? 0.82 : 0.2)) continue;
              const w = 0.65 + rnd() * 0.3, d = 0.6 + rnd() * 0.25;
              const x = longX ? a : sv, z = longX ? sv : a;
              boxes.push({ x, z, w: longX ? w : d, d: longX ? d : w, h: 0.32 + rnd() * 0.3, y0: SLAB_H, col: pick(warmSlate), win: 0.35, seed: rnd() * 100 });
            }
          }
        }
        break;
      }
      case 'college':
        for (const h of halves) {
          split(h, 2.2, 3.4, (r) => {
            const rr = shrink(r, 0.92);
            const longX = rr.x1 - rr.x0 > rr.z1 - rr.z0;
            // U-shaped courtyard blocks
            const t = 0.55;
            box(longX ? { ...rr, z1: rr.z0 + t } : { ...rr, x1: rr.x0 + t }, 0.05, 0.8 + rnd() * 0.6, pick(slate), 0.25);
            box(longX ? { ...rr, z0: rr.z1 - t } : { ...rr, x0: rr.x1 - t }, 0.05, 0.8 + rnd() * 0.6, pick(slate), 0.25);
          });
        }
        break;
      case 'ind':
        for (const h of halves) {
          split(h, 2.4, 4.3, (r) => {
            if (rnd() < 0.15) return;
            box(r, 0.22, 0.55 + rnd() * 0.7, pick(['#22211f', '#1e2024', '#25231f']), 0.04);
          });
        }
        break;
      case 'tanks':
        for (const h of halves) {
          const longX = h.x1 - h.x0 > h.z1 - h.z0;
          const L0 = longX ? h.x0 : h.z0, L1 = longX ? h.x1 : h.z1;
          const sv = longX ? (h.z0 + h.z1) / 2 : (h.x0 + h.x1) / 2;
          let a = L0 + 1.4;
          while (a < L1 - 1.0) {
            const rad = 0.8 + rnd() * 0.55;
            if (a + rad > L1 - 0.1) break;
            cyls.push({ x: longX ? a : sv, z: longX ? sv : a, r: rad, h: 0.6 + rnd() * 0.8 });
            a += rad * 2 + 0.35;
          }
        }
        break;
      case 'airport': {
        // runway segments placed in the outer half so they join across rows
        const outer = cell.c === 2 ? halves[0] : halves[1];
        const inner = cell.c === 2 ? halves[1] : halves[0];
        const rx = (outer.x0 + outer.x1) / 2;
        boxes.push({ x: rx, z: cell.z, w: 2.3, d: C, h: 0.03, y0: SLAB_H, col: '#2a2e35', win: 0, seed: 0 });
        for (let z = cell.z - C / 2 + 0.5; z < cell.z + C / 2; z += 2.0) {
          lights.push({ x: rx, y: SLAB_H + 0.1, z, col: [0.9, 1.0, 1.3], small: 1 });
          lights.push({ x: rx - 1.2, y: SLAB_H + 0.1, z, col: [0.25, 0.5, 1.6], small: 1 });
          lights.push({ x: rx + 1.2, y: SLAB_H + 0.1, z, col: [0.25, 0.5, 1.6], small: 1 });
        }
        if (cell.r === 5 || cell.r === 6) {
          // terminal
          box(inner, 0.25, 0.9, '#22272f', 0.45);
        } else if (cell.r !== 3 && cell.r !== 8) {
          split(inner, 2.4, 3.2, (r) => box(r, 0.3, 0.7, '#1f2228', 0.05)); // hangars
        }
        break;
      }
      case 'rail':
        for (const h of halves) {
          const n = 3;
          for (let i = 0; i < n; i++) {
            const x = lerp(h.x0 + 0.5, h.x1 - 0.5, i / (n - 1));
            boxes.push({ x, z: cell.z, w: 0.1, d: C, h: 0.04, y0: SLAB_H, col: '#3a3d42', win: 0, seed: 0 });
            let z = cell.z - C / 2 + 0.4;
            while (z < cell.z + C / 2 - 1.2) {
              if (rnd() < 0.45) {
                const len = 1.0 + rnd() * 0.3;
                boxes.push({ x, z: z + len / 2, w: 0.42, d: len, h: 0.42, y0: SLAB_H + 0.04, col: pick(['#2a221d', '#20262b', '#2b2a24']), win: 0, seed: 0 });
                z += len + 0.12;
              } else z += 1.3;
            }
          }
        }
        break;
      default:
        break;
    }
  }
  return { boxes, cyls, lights };
}

/* ---------------------------------------------------------- vehicles */

function part(w, h, d, x, y, z, color, light = null, strobe = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = light ? null : lin(color);
  for (let i = 0; i < n; i++) {
    if (light) { col[i * 3] = light[0]; col[i * 3 + 1] = light[1]; col[i * 3 + 2] = light[2]; }
    else { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (light) g.setAttribute('aStrobe', new THREE.BufferAttribute(new Float32Array(n).fill(strobe), 1));
  return g;
}

const RED = [6, 0.25, 0.18], BLUE = [0.35, 0.8, 7], WHITE = [5, 5, 5], HEAD = [3.2, 2.8, 2.2], TAIL = [3.2, 0.1, 0.06];

function wheels(L, W, r = 0.2, axles = [-0.32, 0.32]) {
  const out = [];
  for (const a of axles) for (const s of [-1, 1]) out.push(part(r * 2.4, r * 1.8, 0.16, a * L, r, s * (W / 2 - 0.02), '#08090a'));
  return out;
}
function headTail(L, W, y, head = HEAD, tail = TAIL, tailW = 0.24) {
  return [
    part(0.04, 0.08, 0.22, L / 2 + 0.01, y, W * 0.32, null, head), part(0.04, 0.08, 0.22, L / 2 + 0.01, y, -W * 0.32, null, head),
    part(0.04, 0.08, tailW, -L / 2 - 0.01, y, W * 0.32, null, tail), part(0.04, 0.08, tailW, -L / 2 - 0.01, y, -W * 0.32, null, tail),
  ];
}

function buildVehicle(type) {
  const body = [], light = [];
  const glass = '#0d1117';
  let L = 2.6, W = 1.1, ring = 1.75;
  const sedan = (bodyCol, roofCol = bodyCol, boxy = false) => {
    body.push(part(L, 0.34, W, 0, 0.36, 0, bodyCol));
    body.push(part(L * (boxy ? 0.5 : 0.46), 0.3, W * 0.86, -L * 0.05, 0.68, 0, glass));
    body.push(part(L * (boxy ? 0.46 : 0.4), 0.05, W * 0.88, -L * 0.05, 0.85, 0, roofCol));
    body.push(part(0.06, 0.08, W * 0.9, L / 2, 0.28, 0, boxy ? '#9aa1aa' : '#2a2d31'));
    body.push(...wheels(L, W));
  };
  switch (type) {
    case 'police':
      sedan('#0b0c0e', '#e9ebee');
      body.push(part(L * 0.4, 0.3, W + 0.02, 0.02, 0.37, 0, '#e9ebee'));
      body.push(part(0.26, 0.05, W * 0.72, -L * 0.05, 0.9, 0, '#15171a'));
      light.push(part(0.22, 0.09, W * 0.33, -L * 0.05, 0.96, W * 0.18, null, RED, 1));
      light.push(part(0.22, 0.09, W * 0.33, -L * 0.05, 0.96, -W * 0.18, null, BLUE, 2));
      light.push(...headTail(L, W, 0.42));
      break;
    case 'swat':
      L = 3.0; W = 1.36; ring = 2.05;
      body.push(part(L, 0.95, W, 0, 0.76, 0, '#1b2029'));
      body.push(part(0.05, 0.3, W * 0.8, L / 2, 1.0, 0, glass));
      body.push(part(0.12, 0.32, W + 0.06, L / 2 + 0.05, 0.42, 0, '#0c0d0f'));
      body.push(part(L * 0.6, 0.05, W * 0.9, -0.3, 1.26, 0, '#2a303a'));
      body.push(...wheels(L, W, 0.25, [-0.3, 0.3]));
      light.push(part(0.14, 0.09, 0.2, L / 2 - 0.1, 1.29, W * 0.36, null, RED, 1));
      light.push(part(0.14, 0.09, 0.2, L / 2 - 0.1, 1.29, -W * 0.36, null, BLUE, 2));
      light.push(part(0.14, 0.09, 0.2, -L / 2 + 0.1, 1.29, W * 0.36, null, BLUE, 2));
      light.push(part(0.14, 0.09, 0.2, -L / 2 + 0.1, 1.29, -W * 0.36, null, RED, 1));
      light.push(...headTail(L, W, 0.55));
      break;
    case 'fbi':
      L = 2.7; W = 1.24; ring = 1.85;
      body.push(part(L, 0.5, W, 0, 0.46, 0, '#08090b'));
      body.push(part(L * 0.62, 0.34, W * 0.92, -0.25, 0.88, 0, glass));
      body.push(part(L * 0.6, 0.05, W * 0.94, -0.25, 1.07, 0, '#0b0c0f'));
      body.push(...wheels(L, W, 0.23));
      light.push(part(0.04, 0.07, 0.18, L / 2 + 0.01, 0.52, 0.14, null, RED, 1));
      light.push(part(0.04, 0.07, 0.18, L / 2 + 0.01, 0.52, -0.14, null, BLUE, 2));
      light.push(part(0.04, 0.05, W * 0.75, 0.2, 1.06, 0, null, [0.04, 0.04, 0.05]));
      light.push(...headTail(L, W, 0.5));
      break;
    case 'army':
      L = 2.6; W = 1.5; ring = 1.85;
      body.push(part(L, 0.46, W, 0, 0.5, 0, '#4b5536'));
      body.push(part(L * 0.46, 0.32, W * 0.9, -0.2, 0.89, 0, '#23281c'));
      body.push(part(L * 0.5, 0.06, W * 0.95, -0.2, 1.07, 0, '#56613f'));
      body.push(part(0.08, 0.2, W * 0.95, L / 2, 0.42, 0, '#2f3524'));
      body.push(...wheels(L, W, 0.26));
      light.push(...headTail(L, W, 0.6, [1.6, 1.45, 1.1], [1.6, 0.06, 0.04], 0.16));
      break;
    case 'armytruck':
      L = 3.4; W = 1.36; ring = 2.2;
      body.push(part(0.95, 0.85, W, L / 2 - 0.48, 0.75, 0, '#4b5536'));
      body.push(part(0.05, 0.28, W * 0.8, L / 2 + 0.01, 0.96, 0, glass));
      body.push(part(L - 0.95, 0.2, W * 0.95, -0.48, 0.4, 0, '#1a1c16'));
      body.push(part(L - 1.05, 0.95, W, -0.55, 0.98, 0, '#5b6343'));
      body.push(...wheels(L, W, 0.25, [-0.36, -0.16, 0.34]));
      light.push(...headTail(L, W, 0.5, [1.6, 1.45, 1.1], [1.6, 0.06, 0.04], 0.16));
      break;
    case 'ambulance':
      L = 3.0; W = 1.3; ring = 2.05;
      body.push(part(0.9, 0.6, W, L / 2 - 0.45, 0.55, 0, '#e8eaec'));
      body.push(part(0.05, 0.26, W * 0.82, L / 2 + 0.01, 0.73, 0, glass));
      body.push(part(L - 0.9, 1.05, W + 0.02, -0.45, 0.8, 0, '#eef0f2'));
      body.push(part(L - 0.88, 0.14, W + 0.06, -0.45, 0.66, 0, '#c4241c'));
      body.push(...wheels(L, W, 0.22));
      light.push(part(0.16, 0.09, 0.18, L / 2 - 0.98, 1.37, W * 0.38, null, RED, 1));
      light.push(part(0.16, 0.09, 0.18, L / 2 - 0.98, 1.37, -W * 0.38, null, WHITE, 2));
      light.push(part(0.16, 0.09, 0.18, -L / 2 + 0.1, 1.37, W * 0.38, null, WHITE, 2));
      light.push(part(0.16, 0.09, 0.18, -L / 2 + 0.1, 1.37, -W * 0.38, null, RED, 1));
      light.push(...headTail(L, W, 0.45));
      break;
    case 'yakuza':
      L = 2.7; W = 1.1;
      sedan('#060607', '#060607');
      light.push(part(0.04, 0.08, 0.22, L / 2 + 0.01, 0.42, W * 0.32, null, HEAD), part(0.04, 0.08, 0.22, L / 2 + 0.01, 0.42, -W * 0.32, null, HEAD));
      light.push(part(0.04, 0.08, W * 0.86, -L / 2 - 0.01, 0.44, 0, null, [5, 0.12, 0.07]));
      break;
    case 'rusmafia':
    default:
      L = 2.6; W = 1.12;
      sedan('#2b3a4d', '#2b3a4d', true);
      light.push(...headTail(L, W, 0.42, HEAD, [2.4, 0.3, 0.05], 0.3));
      break;
  }
  const VS = 1.5;
  const strip = (g) => { g.deleteAttribute('uv'); g.scale(VS, VS, VS); return g; };
  const bodyGeo = mergeGeometries(body.map(strip));
  const lightGeo = mergeGeometries(light.map((g) => { strip(g); g.deleteAttribute('normal'); if (!g.attributes.aStrobe) g.setAttribute('aStrobe', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; }));
  body.concat(light).forEach((g) => g.dispose());
  return { bodyGeo, lightGeo, ring: ring * VS, L: L * VS };
}

/* Огни для настоящих моделей машин: мигалки на крыше, фары и стопы по габаритам модели */
function realLights(type, L, W, H) {
  const out = [];
  const box = (w, h, d, x, y, z, light, strobe = 0) => out.push(part(w, h, d, x, y, z, null, light, strobe));
  const hl = (y, head = HEAD, tail = TAIL) => {
    box(0.05, 0.1, 0.3, L / 2 + 0.02, y, W * 0.32, head); box(0.05, 0.1, 0.3, L / 2 + 0.02, y, -W * 0.32, head);
    box(0.05, 0.1, 0.3, -L / 2 - 0.02, y, W * 0.32, tail); box(0.05, 0.1, 0.3, -L / 2 - 0.02, y, -W * 0.32, tail);
  };
  const top = H + 0.04;
  switch (type) {
    case 'police': box(0.3, 0.12, W * 0.3, -L * 0.04, top, W * 0.17, RED, 1); box(0.3, 0.12, W * 0.3, -L * 0.04, top, -W * 0.17, BLUE, 2); hl(H * 0.5); break;
    case 'swat': box(0.2, 0.12, 0.26, L * 0.4, top, W * 0.36, RED, 1); box(0.2, 0.12, 0.26, L * 0.4, top, -W * 0.36, BLUE, 2);
      box(0.2, 0.12, 0.26, -L * 0.42, top, W * 0.36, BLUE, 2); box(0.2, 0.12, 0.26, -L * 0.42, top, -W * 0.36, RED, 1); hl(H * 0.42); break;
    case 'fbi': box(0.05, 0.1, 0.24, L / 2 + 0.03, H * 0.42, 0.2, RED, 1); box(0.05, 0.1, 0.24, L / 2 + 0.03, H * 0.42, -0.2, BLUE, 2); hl(H * 0.5); break;
    case 'ambulance': box(0.24, 0.12, 0.26, L * 0.12, top, W * 0.38, RED, 1); box(0.24, 0.12, 0.26, L * 0.12, top, -W * 0.38, WHITE, 2);
      box(0.24, 0.12, 0.26, -L * 0.45, top, W * 0.38, WHITE, 2); box(0.24, 0.12, 0.26, -L * 0.45, top, -W * 0.38, RED, 1); hl(H * 0.35); break;
    case 'army': case 'armytruck': hl(H * 0.45, [1.6, 1.45, 1.1], [1.6, 0.06, 0.04]); break;
    case 'yakuza': hl(H * 0.45, HEAD, [5, 0.12, 0.07]); break;
    default: hl(H * 0.45, HEAD, [2.4, 0.3, 0.05]);
  }
  const geo = mergeGeometries(out.map((g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); if (!g.attributes.aStrobe) g.setAttribute('aStrobe', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; }));
  out.forEach((g) => g.dispose());
  return geo;
}

/* -------------------------------------------------------------- shaders */

const NOISE_GLSL = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=.5; } return s; }
float sdRing(vec2 p){ vec2 q = abs(p) - vec2(${RING.hx.toFixed(1)}, ${RING.hz.toFixed(1)}) + ${RING.r.toFixed(1)};
  return length(max(q,0.)) + min(max(q.x,q.y),0.) - ${RING.r.toFixed(1)}; }
`;

/* ================================================================ main */

export function createWarMap(container, { states = [], labels = true, interactive = true } = {}) {
  if (!container || !hasWebGL()) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (e) {
    return null;
  }
  if (!renderer.getContext()) return null;

  const disposables = new Set();
  const track = (o) => { disposables.add(o); return o; };

  const mqRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = !!(mqRM && mqRM.matches);

  /* ---- DOM ---- */
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  const root = document.createElement('div');
  root.className = 'wm-root';
  root.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#08090b;';
  container.appendChild(root);
  const styleEl = document.createElement('style');
  styleEl.textContent = CSS;
  root.appendChild(styleEl);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x08090b, 1);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
  canvas.setAttribute('aria-hidden', 'true');
  root.appendChild(canvas);

  let labelRenderer = null;
  if (labels) {
    labelRenderer = new CSS2DRenderer();
    labelRenderer.domElement.className = 'wm-labels';
    labelRenderer.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    root.appendChild(labelRenderer.domElement);
  }

  /* ---- scene ---- */
  const scene = new THREE.Scene();
  scene.background = lin('#08090b');
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 2000);

  const U = {
    uTime: { value: 0 },
    uE: { value: 0 },          // emergency 0..1
    uRM: { value: reduced ? 1 : 0 },
    uAmber: { value: lin(AMBER) },
  };

  scene.add(new THREE.HemisphereLight(0x6f7f9f, 0x0a0a0c, 1.1));
  const moon = new THREE.DirectionalLight(0xb4c6e6, 1.9);
  moon.position.set(-60, 110, -50);
  scene.add(moon);
  const warm = new THREE.DirectionalLight(0xffa860, 0.55);
  warm.position.set(50, 40, 80);
  scene.add(warm);

  const { byId: D, cells } = buildDistricts();

  /* ---- ground (asphalt city + dune desert) ---- */
  let groundMat;
  {
    const geo = track(new THREE.PlaneGeometry(900, 900, 1, 1));
    geo.rotateX(-Math.PI / 2);
    const mat = track(new THREE.ShaderMaterial({
      uniforms: {
        uBg: { value: lin('#08090b') }, uCity: { value: lin('#111418') }, uRoad: { value: lin('#0b0d10') },
        uDesA: { value: lin('#16130f') }, uDesB: { value: lin('#2c2419') }, uGrid: { value: lin('#3a4350') },
        uLamp: { value: new THREE.Vector3(0, 0, 60) },
        ...U,
      },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        uniform vec3 uBg,uCity,uRoad,uDesA,uDesB,uGrid,uAmber,uLamp; uniform float uE;
        varying vec3 vW;
        ${NOISE_GLSL}
        void main(){
          vec2 p = vW.xz;
          float sd = sdRing(p);
          float city = 1. - smoothstep(-1.5, 2.5, sd);
          float n = fbm(p*0.035);
          float ridge = sin(p.x*0.055 + p.y*0.03 + n*7.0);
          float dunes = smoothstep(0.2, 1.0, ridge) * 0.65 + n*0.55;
          vec3 desert = mix(uDesA, uDesB, clamp(dunes,0.,1.));
          desert *= 0.85 + 0.3*vnoise(p*0.9);
          vec3 col = mix(desert, uCity, city);
          // faint table grid
          vec2 g = abs(fract(p/5. - .5) - .5)*5.;
          vec2 fw = fwidth(p)*1.2;
          float line = 1. - min(smoothstep(0., fw.x, g.x), smoothstep(0., fw.y, g.y));
          vec2 g2 = abs(fract(p/${C.toFixed(1)} - .5) - .5)*${C.toFixed(1)};
          float line2 = 1. - min(smoothstep(0., fw.x*1.5, g2.x), smoothstep(0., fw.y*1.5, g2.y));
          col += uGrid * (line*0.10 + line2*0.22) * mix(0.6, 1., city);
          float lamp = 1.0 - smoothstep(0.0, uLamp.z, length(p - uLamp.xy));
          col *= 0.8 + 0.55*lamp;
          // radial falloff into the night
          float r = length(p*vec2(0.85,1.0));
          col = mix(col, uBg, smoothstep(110., 260., r));
          col += uAmber * 0.012 * uE * city;
          gl_FragColor = vec4(col, 1.);
        }`,
    }));
    groundMat = mat;
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = -2;
    scene.add(m);
  }

  /* ---- cell slabs (merged) ---- */
  {
    const tint = { golf: '#18201a', airport: '#1c1f24', rail: '#1a1b1f', tanks: '#1b1c1f', ind: '#1b1c1e', res: '#191c21', strip: '#1d2127', casino: '#1c2026', mid: '#1b1e24', college: '#191d21' };
    const parts = [];
    for (const cell of cells) {
      const g = new THREE.BoxGeometry(SLAB, SLAB_H, SLAB);
      g.translate(cell.x, SLAB_H / 2, cell.z);
      const c = lin(tint[cell.kind] || '#14171b');
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.deleteAttribute('uv');
      parts.push(g);
    }
    const geo = track(mergeGeometries(parts));
    parts.forEach((g) => g.dispose());
    const mat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    scene.add(new THREE.Mesh(geo, mat));
  }

  /* ---- buildings ---- */
  const city = generateCity(cells);
  {
    const geo = track(new THREE.BoxGeometry(1, 1, 1));
    geo.deleteAttribute('uv');
    const n = city.boxes.length;
    const win = new Float32Array(n * 2);
    city.boxes.forEach((b, i) => { win[i * 2] = b.win; win[i * 2 + 1] = b.seed; });
    geo.setAttribute('aWin', new THREE.InstancedBufferAttribute(win, 2));
    const mat = track(new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.18, color: 0xffffff }));
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = U.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aWin; varying vec2 vWin; varying vec3 vWPos; varying vec3 vWNrm;')
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
          { vec4 wp4 = vec4(transformed,1.0); vec3 n0 = objectNormal;
            #ifdef USE_INSTANCING
              wp4 = instanceMatrix * wp4; n0 = mat3(instanceMatrix) * n0;
            #endif
            wp4 = modelMatrix * wp4; vWPos = wp4.xyz; vWNrm = normalize(mat3(modelMatrix) * n0); vWin = aWin; }`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vWin; varying vec3 vWPos; varying vec3 vWNrm; uniform float uTime;
          float wh(vec2 p){ p = fract(p*vec2(233.34,851.73)); p += dot(p,p+23.45); return fract(p.x*p.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb *= mix(0.35, 1.0, smoothstep(${SLAB_H.toFixed(2)}, 1.4, vWPos.y));
          diffuseColor.rgb *= 1.0 + 0.25*smoothstep(3., 10., vWPos.y);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            vec3 N = normalize(vWNrm);
            float side = 1.0 - step(0.5, abs(N.y));
            vec2 fc = abs(N.x) > 0.5 ? vec2(vWPos.z, vWPos.y) : vec2(vWPos.x, vWPos.y);
            vec2 g = vec2(fc.x/0.34, (fc.y-0.16)/0.42);
            vec2 cid = floor(g); vec2 f = fract(g);
            float r = wh(cid + vec2(vWin.y*1.7, N.x*3.1 + N.z*7.7));
            float lit = step(r, vWin.x*0.45);
            float w = step(0.24,f.x)*step(f.x,0.76)*step(0.3,f.y)*step(f.y,0.7);
            float tone = wh(cid*1.37 + vWin.y);
            vec3 wc = tone > 0.78 ? vec3(0.55,0.75,1.25) : mix(vec3(1.25,0.62,0.26), vec3(1.3,0.85,0.5), tone);
            float inten = mix(0.45, 1.9, wh(cid + 3.3)) * (0.85 + 0.15*sin(uTime*0.3 + r*40.0));
            vec2 fwg = fwidth(g);
            float aa = clamp(1.6 - max(fwg.x, fwg.y)*1.8, 0.0, 1.0);
            float m = mix(vWin.x*0.45*0.22*1.1, w*lit*inten, aa);
            totalEmissiveRadiance += wc * m * side * step(0.26, vWPos.y);
          }`);
    };
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const m4 = new THREE.Matrix4();
    const col = new THREE.Color();
    city.boxes.forEach((b, i) => {
      m4.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y0 + b.h / 2, b.z);
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, col.set(b.col));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  if (city.cyls.length) {
    const geo = track(new THREE.CylinderGeometry(1, 1, 1, 24, 1));
    const mat = track(new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.55, metalness: 0.45 }));
    const mesh = new THREE.InstancedMesh(geo, mat, city.cyls.length);
    const m4 = new THREE.Matrix4();
    city.cyls.forEach((c, i) => { m4.makeScale(c.r, c.h, c.r).setPosition(c.x, SLAB_H + c.h / 2, c.z); mesh.setMatrixAt(i, m4); });
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  /* ---- point lights: street lamps, runway, beacons, checkpoints ---- */
  const dotTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.65)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return track(new THREE.CanvasTexture(cv));
  })();
  {
    const pts = [];
    const sodium = [0.9, 0.46, 0.18];
    // lamps along the gap roads between cells
    for (let c = 0; c <= COLS; c++) {
      const x = -HALF_W + c * C;
      for (let z = -HALF_D + 2.5; z < HALF_D; z += 5) pts.push({ x: x + 0.45, y: 0.3, z, col: sodium, small: 1 });
    }
    for (let r = 0; r <= ROWS; r++) {
      const z = -HALF_D + r * C;
      for (let x = -HALF_W + 2.5; x < HALF_W; x += 5) pts.push({ x, y: 0.3, z: z + 0.45, col: sodium, small: 1 });
    }
    pts.push(...city.lights);
    const pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3), size = new Float32Array(pts.length), blink = new Float32Array(pts.length);
    pts.forEach((p, i) => {
      pos.set([p.x, p.y, p.z], i * 3); col.set(p.col, i * 3); size[i] = p.small ? 0.3 : 0.42; blink[i] = p.blink ? 1 + (i % 7) * 0.13 : 0;
    });
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aBlink', new THREE.BufferAttribute(blink, 1));
    const mat = track(new THREE.ShaderMaterial({
      uniforms: { uTex: { value: dotTex }, uScale: { value: 400 }, ...U },
      vertexShader: `attribute vec3 aCol; attribute float aSize; attribute float aBlink; uniform float uScale, uTime, uRM; varying vec3 vC;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
          float b = aBlink > 0.5 ? mix(step(0.55, fract(uTime*0.5*aBlink)), 1.0, uRM) : 1.0;
          vC = aCol * b; gl_PointSize = aSize * uScale / -mv.z; }`,
      fragmentShader: `uniform sampler2D uTex; varying vec3 vC; void main(){ float a = texture2D(uTex, gl_PointCoord).r; gl_FragColor = vec4(vC*a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    p.renderOrder = 5;
    scene.add(p);
    var pointsMat = mat; // eslint-disable-line no-var
  }

  /* ---- luminous ribbons: Julius Thruway ring + the Strip ---- */
  function ringPath() {
    const pts = [];
    const { hx, hz, r } = RING;
    const corners = [[hx - r, -hz + r, -Math.PI / 2], [hx - r, hz - r, 0], [-hx + r, hz - r, Math.PI / 2], [-hx + r, -hz + r, Math.PI]];
    for (const [cx, cz, a0] of corners) for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * (Math.PI / 2); pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); }
    pts.push(pts[0].clone());
    return pts;
  }
  function ribbon(pts, width, y) {
    const pos = [], uv = [], idx = [];
    let acc = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
      const n = new THREE.Vector2(-t.y, t.x);
      if (i > 0) acc += p.distanceTo(pts[i - 1]);
      pos.push(p.x + n.x * width / 2, y, p.y + n.y * width / 2, p.x - n.x * width / 2, y, p.y - n.y * width / 2);
      uv.push(acc, 0, acc, 1);
      if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return track(g);
  }
  const roadMat = (color, intensity, glow, emergency) => track(new THREE.ShaderMaterial({
    uniforms: { uColor: { value: lin(color) }, uI: { value: intensity }, uGlow: { value: glow ? 1 : 0 }, uEm: { value: emergency ? 1 : 0 }, ...U },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uColor, uAmber; uniform float uI, uGlow, uEm, uE, uTime, uRM; varying vec2 vUv;
      void main(){
        float across = abs(vUv.y - 0.5) * 2.0;
        float a = uGlow > 0.5 ? pow(1.0 - across, 3.0) * 0.32 : 1.0 - smoothstep(0.55, 1.0, across);
        float flow = uRM > 0.5 ? 0.0 : smoothstep(0.92, 1.0, fract(vUv.x*0.035 - uTime*0.05)) * 0.9;
        vec3 c = uColor * uI * (1.0 + flow);
        float pulse = mix(0.55 + 0.45*sin(uTime*3.2 - vUv.x*0.08), 0.85, uRM);
        c = mix(c, uAmber * (0.7 + 1.5*pulse) * (uGlow > 0.5 ? 0.6 : 1.0), uE * uEm);
        gl_FragColor = vec4(c, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  {
    const rp = ringPath();
    const ringCore = new THREE.Mesh(ribbon(rp, 0.36, 0.07), roadMat('#c9d4e3', 0.95, false, true));
    const ringGlow = new THREE.Mesh(ribbon(rp, 3.2, 0.06), roadMat('#8fa4c4', 0.45, true, true));
    const sp = [];
    for (let z = -RING.hz; z <= RING.hz + 0.01; z += 4) sp.push(new THREE.Vector2(0, z));
    const stripCore = new THREE.Mesh(ribbon(sp, 0.3, 0.21), roadMat('#ffe1bf', 0.95, false, false));
    const stripGlow = new THREE.Mesh(ribbon(sp, 3.0, 0.2), roadMat('#ffb27a', 0.3, true, false));
    for (const m of [ringGlow, ringCore, stripGlow, stripCore]) { m.renderOrder = 4; m.frustumCulled = false; scene.add(m); }
  }

  /* ---- emergency: checkpoints + scan line ---- */
  const checkpoints = [[0, -RING.hz], [0, RING.hz], [-RING.hx, 0], [RING.hx, 0], [-RING.hx, -30], [RING.hx, 28], [-35, RING.hz], [40, -RING.hz]];
  let cpMesh, cpMat;
  {
    const geo = track(new THREE.BoxGeometry(1, 1, 1));
    cpMat = track(new THREE.MeshBasicMaterial({ color: lin(AMBER).multiplyScalar(3) }));
    cpMesh = new THREE.InstancedMesh(geo, cpMat, checkpoints.length * 2);
    cpMesh.frustumCulled = false;
    scene.add(cpMesh);
  }
  function updateCheckpoints(e) {
    const m4 = new THREE.Matrix4();
    checkpoints.forEach(([x, z], i) => {
      const horiz = Math.abs(z) === RING.hz; // on north/south edge -> barrier spans z
      const s = Math.max(0.0001, e);
      for (let k = 0; k < 2; k++) {
        const off = (k ? 1 : -1) * 1.5;
        m4.makeScale(horiz ? 0.35 * s : 2.0 * s, 0.32 * s, horiz ? 2.0 * s : 0.35 * s)
          .setPosition(x + (horiz ? off : 0), 0.3, z + (horiz ? 0 : off));
        cpMesh.setMatrixAt(i * 2 + k, m4);
      }
    });
    cpMesh.instanceMatrix.needsUpdate = true;
    cpMesh.visible = e > 0.01;
  }
  updateCheckpoints(0);
  {
    const geo = track(new THREE.PlaneGeometry(RING.hx * 2, RING.hz * 2));
    geo.rotateX(-Math.PI / 2);
    const mat = track(new THREE.ShaderMaterial({
      uniforms: { ...U },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform vec3 uAmber; uniform float uE, uTime, uRM; varying vec3 vW;
        ${NOISE_GLSL}
        void main(){
          float sx = mix(-${(RING.hx + 10).toFixed(1)}, ${(RING.hx + 10).toFixed(1)}, fract(uTime/11.0));
          float dx = vW.x - sx;
          float line = exp(-dx*dx/0.08);
          float trail = dx < 0.0 ? exp(dx/9.0) * 0.16 : 0.0;
          float inside = 1.0 - smoothstep(-1.0, 0.5, sdRing(vW.xz));
          float a = (line*0.55 + trail*0.6) * inside * uE * (1.0 - uRM);
          gl_FragColor = vec4(uAmber * (0.8 + line*1.6), a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.position.y = 0.26;
    m.renderOrder = 6;
    scene.add(m);
  }

  /* ---- gangzones (one instanced draw) ---- */
  const NZ = cells.length;
  const zoneA = new Float32Array(NZ * 3), zoneB = new Float32Array(NZ * 3), zoneP = new Float32Array(NZ * 4);
  let zoneMesh;
  {
    const geo = track(new THREE.PlaneGeometry(ZONE, ZONE));
    geo.rotateX(-Math.PI / 2);
    geo.setAttribute('aColA', new THREE.InstancedBufferAttribute(zoneA, 3));
    geo.setAttribute('aColB', new THREE.InstancedBufferAttribute(zoneB, 3));
    geo.setAttribute('aP', new THREE.InstancedBufferAttribute(zoneP, 4));
    const mat = track(new THREE.ShaderMaterial({
      uniforms: { ...U },
      vertexShader: `attribute vec3 aColA, aColB; attribute vec4 aP; varying vec3 vA, vB; varying vec4 vP; varying vec2 vUv; varying vec3 vW;
        void main(){ vA=aColA; vB=aColB; vP=aP; vUv=uv; vec4 w = modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTime, uRM, uE; uniform vec3 uAmber; varying vec3 vA, vB; varying vec4 vP; varying vec2 vUv; varying vec3 vW;
        void main(){
          float own = vP.x, cont = vP.y, foc = vP.z;
          float d = min(min(vUv.x, 1.-vUv.x), min(vUv.y, 1.-vUv.y));
          float fw = fwidth(d);
          float edge = 1. - smoothstep(0.006, 0.006 + fw*1.5, d);
          float inner = 1. - smoothstep(0.0, 0.16, d);
          float diag = fract((vW.x + vW.z) * 0.32);
          float fwd = fwidth((vW.x + vW.z) * 0.32);
          float hatch = step(0.5, diag);
          float f = fract(uTime * 1.4);
          float flash = smoothstep(0.40, 0.5, f) - smoothstep(0.90, 1.0, f);
          float ph = uRM > 0.5 ? hatch : flash;
          vec3 cc = mix(vA, vB, ph);
          vec3 other = mix(vB, vA, uRM > 0.5 ? 0.0 : flash);
          vec3 col = mix(vA, cc, cont);
          float lum = dot(col, vec3(0.2126,0.7152,0.0722));
          float a = own * (0.16 + 0.2*inner + 0.06*cont) * mix(1.0, 0.45, smoothstep(0.1, 0.5, lum));
          a = mix(a, max(a, 0.95), edge*own);
          vec3 rgb = col * (1.0 + edge*1.3 + inner*0.2);
          // contested: constant inner frame + sparse hatch in the challenger colour
          float bEdge = 1. - smoothstep(0.005, 0.005 + fw*1.5, abs(d - 0.045));
          float bH = (1. - smoothstep(0.0, 0.05 + fw*3., abs(diag - 0.5))) * 0.35;
          bH *= 1.0 - smoothstep(0.06, 0.2, fwd);
          float bm = cont * max(bEdge, bH * (1.0 - uRM));
          rgb = mix(rgb, other * 1.8, bm);
          a = max(a, bm * 0.9);
          // focus: thin bright frame even on neutral cells
          float fEdge = 1. - smoothstep(0.004, 0.004 + fw*1.5, abs(d - 0.035));
          rgb = mix(rgb, vec3(1.6), fEdge*foc*0.6*(1.0-own*0.5));
          a = max(a, fEdge*foc*0.55);
          // emergency hatch on neutral cells
          float thin = 1. - smoothstep(0.0, 0.035 + fw*3., abs(diag - 0.5));
          float am = uE * (1.0 - own) * thin * 0.11 * (1.0 - 0.6*smoothstep(0.06, 0.2, fwd));
          rgb = mix(rgb, uAmber*1.1, am / max(a + am, 1e-3));
          a += am;
          gl_FragColor = vec4(rgb, a);
        }`,
      transparent: true, depthWrite: false,
    }));
    zoneMesh = new THREE.InstancedMesh(geo, mat, NZ);
    const m4 = new THREE.Matrix4();
    cells.forEach((c, i) => { m4.makeTranslation(c.x, ZONE_Y, c.z); zoneMesh.setMatrixAt(i, m4); });
    zoneMesh.renderOrder = 2;
    zoneMesh.frustumCulled = false;
    scene.add(zoneMesh);
  }
  // per-cell tween state
  const zCur = cells.map(() => ({ a: [0, 0, 0], b: [0, 0, 0], own: 0, cont: 0, foc: 0 }));
  let zFrom = zCur.map((z) => structuredClone(z)), zTo = zCur.map((z) => structuredClone(z));
  let zT0 = 0, zDur = 0.8;

  /* ---- token bases + incident pulses (instanced planes) ---- */
  function discMaterial(frag) {
    return track(new THREE.ShaderMaterial({
      uniforms: { ...U },
      vertexShader: `attribute vec3 aCol; attribute vec2 aV; varying vec3 vC; varying vec2 vV; varying vec2 vUv;
        void main(){ vC=aCol; vV=aV; vUv=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime, uRM, uE; varying vec3 vC; varying vec2 vV; varying vec2 vUv;
        void main(){ float r = length(vUv - 0.5) * 2.0; float fw = fwidth(r); ${frag} }`,
      transparent: true, depthWrite: false,
    }));
  }
  const MAXU = 48, MAXI = 8;
  const tokCol = new Float32Array(MAXU * 3), tokV = new Float32Array(MAXU * 2);
  const tokGeo = track(new THREE.PlaneGeometry(1, 1)); tokGeo.rotateX(-Math.PI / 2);
  tokGeo.setAttribute('aCol', new THREE.InstancedBufferAttribute(tokCol, 3));
  tokGeo.setAttribute('aV', new THREE.InstancedBufferAttribute(tokV, 2));
  const tokMesh = new THREE.InstancedMesh(tokGeo, discMaterial(`
      float rim = 1. - smoothstep(0.045, 0.045 + fw*1.5, abs(r - 0.92));
      float halo = (1. - smoothstep(0.92, 1.0, r)) * smoothstep(0.6, 0.92, r) * 0.25;
      float puck = 1. - smoothstep(0.86, 0.88, r);
      // dark glass puck so the token reads on any zone colour, faction-coloured rim
      vec3 rgb = mix(vec3(0.004, 0.005, 0.007), vC * 2.2, max(rim, halo*2.0));
      float a = max(puck * 0.78, max(rim, halo)) * vV.x;
      gl_FragColor = vec4(rgb, a);`), MAXU);
  tokMesh.count = 0; tokMesh.renderOrder = 3; tokMesh.frustumCulled = false;
  scene.add(tokMesh);

  const incCol = new Float32Array(MAXI * 3), incV = new Float32Array(MAXI * 2);
  const incGeo = track(new THREE.PlaneGeometry(1, 1)); incGeo.rotateX(-Math.PI / 2);
  incGeo.setAttribute('aCol', new THREE.InstancedBufferAttribute(incCol, 3));
  incGeo.setAttribute('aV', new THREE.InstancedBufferAttribute(incV, 2));
  const incMesh = new THREE.InstancedMesh(incGeo, discMaterial(`
      float a = 0.0;
      if (uRM > 0.5) {
        a += (1. - smoothstep(0.012, 0.012 + fw*1.5, abs(r - 0.45))) * 0.8;
        a += (1. - smoothstep(0.008, 0.008 + fw*1.5, abs(r - 0.75))) * 0.4;
      } else {
        for (int k = 0; k < 3; k++) {
          float p = fract(uTime*0.42 + float(k)/3.0 + vV.y);
          float rad = 0.12 + p*0.86;
          a += (1. - smoothstep(0.012, 0.012 + fw*1.5 + p*0.02, abs(r - rad))) * pow(1.0 - p, 1.6) * 0.95;
        }
      }
      a += (1. - smoothstep(0.012, 0.012 + fw*1.5, abs(r - 0.12))) * 0.9;
      a += (1. - smoothstep(0.0, 0.035, r)) * 0.5;
      a *= vV.x * (1. - smoothstep(0.96, 1.0, r));
      gl_FragColor = vec4(mix(vC, vec3(1.0), 0.12) * 1.8, a);`), MAXI);
  incMesh.count = 0; incMesh.renderOrder = 3; incMesh.frustumCulled = false;
  scene.add(incMesh);

  /* ---- vehicles ---- */
  const bodyMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 }));
  const lightMat = track(new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `attribute vec3 color; attribute float aStrobe; attribute float aPhase; varying vec3 vC; varying float vS; varying float vPh;
      void main(){ vC = color; vS = aStrobe; vPh = aPhase; gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime, uRM; varying vec3 vC; varying float vS; varying float vPh;
      void main(){
        float on = 1.0;
        if (vS > 0.5) {
          float p = fract(uTime*1.25 + vPh);
          float A = step(p,0.07) + step(0.13,p)*step(p,0.2);
          float B = step(0.5,p)*step(p,0.57) + step(0.63,p)*step(p,0.7);
          on = mix(vS < 1.5 ? A : B, 0.45, uRM) + 0.06;
        }
        gl_FragColor = vec4(vC * on, 1.0);
      }`,
  }));
  const VTYPES = ['police', 'swat', 'fbi', 'army', 'armytruck', 'ambulance', 'yakuza', 'rusmafia'];
  const vehicles = {};
  for (const t of VTYPES) {
    const v = buildVehicle(t);
    track(v.bodyGeo); track(v.lightGeo);
    const ph = new Float32Array(16);
    for (let i = 0; i < 16; i++) ph[i] = (i * 0.377) % 1;
    v.lightGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(ph, 1));
    const body = new THREE.InstancedMesh(v.bodyGeo, bodyMat, 16);
    const light = new THREE.InstancedMesh(v.lightGeo, lightMat, 16);
    body.count = light.count = 0;
    body.frustumCulled = light.frustumCulled = false;
    scene.add(body, light);
    vehicles[t] = { ...v, body, light };
  }
  // Настоящие модели из клиента Evolve: подменяют процедурные машинки после загрузки
  const realMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, flatShading: true }));
  const loader = new GLTFLoader();
  const base = new URL('../models/tokens/', import.meta.url);
  for (const t of VTYPES) {
    loader.load(new URL(`${t}.glb`, base).href, (gltf) => {
      if (disposed) return;
      let mesh = null;
      gltf.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
      if (!mesh) return;
      mesh.updateWorldMatrix(true, false);
      const src = mesh.geometry, n = src.attributes.position.count;
      const pos = new Float32Array(n * 3), v = new THREE.Vector3();
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(mesh.matrixWorld); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
      const col = new Float32Array(n * 3);
      const ca = src.attributes.color;
      for (let i = 0; i < n; i++) { col[i * 3] = ca.getX(i); col[i * 3 + 1] = ca.getY(i); col[i * 3 + 2] = ca.getZ(i); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(src.index ? Array.from(src.index.array) : null);
      geo.computeBoundingBox();
      const bb = geo.boundingBox, len = bb.max.x - bb.min.x;
      const V = vehicles[t];
      const k = V.L / len;
      geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
      geo.scale(k, k, k);
      geo.computeBoundingBox();
      const sz = geo.boundingBox.getSize(new THREE.Vector3());
      const lights = realLights(t, sz.x, sz.z, sz.y);
      lights.setAttribute('aPhase', V.lightGeo.attributes.aPhase);
      V.body.geometry.dispose(); V.light.geometry.dispose();
      V.body.geometry = track(geo); V.body.material = realMat;
      V.light.geometry = track(lights); V.lightGeo = lights;
      src.dispose();
    }, undefined, () => {});
  }
  let units = []; // live unit tokens

  /* ---- labels ---- */
  const distLabels = {};
  let hud = null;
  const labelGroup = new THREE.Group();
  scene.add(labelGroup);
  if (labels) {
    for (const d of Object.values(D)) {
      const el = document.createElement('div');
      el.className = 'wm-dl';
      el.innerHTML = `<span>${d.name}</span>`;
      const o = new CSS2DObject(el);
      o.position.set(d.lx, 0.4, d.lz);
      labelGroup.add(o);
      distLabels[d.id] = { o, el };
    }
    {
      const el = document.createElement('div');
      el.className = 'wm-dl wm-ring';
      el.innerHTML = '<span>Julius Thruway</span>';
      const o = new CSS2DObject(el);
      o.position.set(-RING.hx + 22, 0.2, RING.hz + 2.2);
      labelGroup.add(o);
    }
    hud = document.createElement('div');
    hud.className = 'wm-hud';
    hud.innerHTML = `
      <div class="wm-cap"></div>
      <div class="wm-leg">
        <span><i style="--c:${FACTION.yakuza}"></i>Yakuza</span>
        <span><i style="--c:${FACTION.rusmafia}"></i>Русская мафия</span>
        <span><i style="--c:${FACTION.third}"></i>Другие</span>
        <span><i class="wm-cont" style="--c:${FACTION.yakuza};--d:${FACTION.rusmafia}"></i>Спорная</span>
        <span class="wm-leg-e"><i style="--c:${AMBER}"></i>ЧП</span>
      </div>
      <div class="wm-note">Схема. Границы районов условные</div>`;
    root.appendChild(hud);
  }
  let incidents = []; // {at, x, z, col, v, target, label}

  /* ---- post-processing ---- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.92);
  composer.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uE: U.uE, uTime: U.uTime, uRM: U.uRM, uAmber: U.uAmber, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uE, uTime, uRM, uAspect; uniform vec3 uAmber; uniform vec2 uCenter; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(c, c*0.6 + l*uAmber*1.1, 0.22*uE);
        vec2 d = (vUv - uCenter) * vec2(uAspect, 1.0);
        float v = smoothstep(0.35, 1.25, length(d) * 1.15);
        c *= 1.0 - v*0.72;
        float pulse = mix(0.75 + 0.25*sin(uTime*1.7), 0.9, uRM);
        c += uAmber * v * v * 0.08 * uE * pulse;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  /* ---- camera rig ---- */
  const rig = { x: 0, z: 0, dist: 200, az: BASE_AZ, el: ELEV };
  let rigFrom = { ...rig }, rigTo = { ...rig }, rigT0 = -1, rigDur = 1.2;
  const insets = { left: 0, right: 0, top: 0, bottom: 0 };
  let insFrom = { ...insets }, insTo = { ...insets }, insT0 = -1;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let W = 1, H = 1;

  function cameraGoal(s, ins = insTo) {
    const zoom = THREE.MathUtils.clamp(s?.zoom ?? 1, 0.6, 2);
    const d = s?.focus && D[s.focus] ? D[s.focus] : null;
    const tx = d ? d.x : 0, tz = d ? d.z + 2 : 4;
    const aspect = W / H;
    const ew = Math.max(0.25, 1 - ins.left - ins.right), eh = Math.max(0.25, 1 - ins.top - ins.bottom);
    let spanW = (d ? 128 : 150) / zoom, spanH = (d ? 84 : 100) / zoom;
    const effA = (aspect * ew) / eh;
    const portrait = effA < 0.9;
    if (portrait) { spanW *= d ? 0.6 : 0.7; spanH *= 0.9; } // portrait: allow the sides to crop
    const tv = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const dist = Math.max(spanH / 2 / (tv * eh), spanW / 2 / (tv * aspect * ew));
    return { x: tx, z: tz, dist, az: portrait ? BASE_AZ * 0.4 : BASE_AZ, el: portrait ? THREE.MathUtils.degToRad(64) : ELEV };
  }

  /* ---- sizing / visibility ---- */
  let onScreen = true, tabVisible = !document.hidden, raf = 0, disposed = false;
  function resize() {
    if (disposed) return;
    const r = container.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    const small = Math.min(W, H) < 600;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    if (labelRenderer) labelRenderer.setSize(W, H);
    camera.aspect = W / H;
    pointsMat.uniforms.uScale.value = (H * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    grade.uniforms.uAspect.value = W / H;
    root.classList.toggle('wm-small', W < 700);
    // keep the camera framing in sync with the new aspect
    if (current >= 0) {
      const g = cameraGoal(states[current]);
      if (rigT0 < 0 || now() - rigT0 > rigDur) Object.assign(rig, g), (rigFrom = { ...rig }), (rigTo = { ...g });
      else rigTo = g;
    }
    if (labels) updateLabelClasses();
    if (onScreen && tabVisible) renderFrame(now());
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(container);
  const io = new IntersectionObserver((ents) => {
    for (const e of ents) onScreen = e.isIntersecting;
    loopCheck();
  }, { threshold: 0 });
  io.observe(container);
  const onVis = () => { tabVisible = !document.hidden; loopCheck(); };
  document.addEventListener('visibilitychange', onVis);
  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (interactive) window.addEventListener('pointermove', onPointer, { passive: true });
  const onRM = () => { reduced = mqRM.matches; U.uRM.value = reduced ? 1 : 0; };
  if (mqRM) mqRM.addEventListener?.('change', onRM);

  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;

  function loopCheck() {
    const want = onScreen && tabVisible && !disposed;
    if (want && !raf) raf = requestAnimationFrame(tick);
    else if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function tick() {
    raf = 0;
    if (disposed) return;
    renderFrame(now());
    loopCheck();
  }

  /* ---- state application ---- */
  let current = -1;
  let emFrom = 0, emTo = 0, emT0 = -1;

  function factionColor(f) { return FACTION[f] ? lin(FACTION[f]) : null; }

  function applyState(index, instant) {
    const s = states[index];
    if (!s) return;
    const t = now();
    const fast = instant || reduced;
    const owners = s.owners || {};
    const contested = {};
    for (const c of s.contested || []) contested[c.at] = c.by || [];

    // zones
    zFrom = zCur.map((z) => structuredClone(z));
    zTo = cells.map((cell, i) => {
      const by = contested[cell.id];
      const own = owners[cell.id];
      const out = { a: [...zCur[i].a], b: [...zCur[i].b], own: 0, cont: 0, foc: s.focus === cell.id ? 1 : 0 };
      if (by && by.length) {
        const a = factionColor(by[0]) || factionColor(own) || lin(FACTION.third);
        const b = factionColor(by[1]) || a;
        out.a = [a.r, a.g, a.b]; out.b = [b.r, b.g, b.b]; out.own = 1; out.cont = 1;
      } else if (FACTION[own]) {
        const a = factionColor(own);
        out.a = [a.r, a.g, a.b]; out.b = [a.r, a.g, a.b]; out.own = 1;
      }
      // fading in from nothing: start from the target colour
      if (zCur[i].own < 0.02) { zFrom[i].a = [...out.a]; zFrom[i].b = [...out.b]; }
      if (out.own === 0) { out.a = [...zCur[i].a]; out.b = [...zCur[i].b]; }
      return out;
    });
    zT0 = t; zDur = fast ? 0.001 : 0.8;

    // emergency
    emFrom = U.uE.value; emTo = s.emergency ? 1 : 0; emT0 = fast ? t - 10 : t;

    // units
    const targets = [];
    const used = {};
    for (const u of s.units || []) {
      const d = D[u.at];
      if (!d || !vehicles[u.type]) continue;
      for (let i = 0; i < (u.n || 1); i++) {
        const k = used[u.at] || 0; used[u.at] = k + 1;
        const slot = d.slots[k % d.slots.length];
        const key = `${u.type}@${u.at}#${i}`;
        const rnd = mulberry(strHash(key));
        const flip = rnd() < 0.5 ? Math.PI : 0;
        const lat = (rnd() - 0.5) * 0.5;
        const rot = slot.rot + flip + (rnd() - 0.5) * 0.14;
        const along = Math.abs(Math.sin(slot.rot)) > 0.5;
        const wrap = Math.floor(k / d.slots.length) * 1.4;
        targets.push({ key, type: u.type, x: slot.x + (along ? lat + wrap : 0), z: slot.z + (along ? 0 : lat + wrap), rot });
      }
    }
    const keep = new Set(targets.map((x) => x.key));
    for (const u of units) {
      if (!keep.has(u.key) && !u.leaving) { u.leaving = true; u.from = { ...u.cur }; u.to = { ...u.cur, s: 0 }; u.t0 = t; u.dur = fast ? 0.001 : 0.45; }
    }
    targets.forEach((tg, i) => {
      const ex = units.find((u) => u.key === tg.key && !u.leaving);
      if (ex) {
        ex.from = { ...ex.cur }; ex.to = { x: tg.x, z: tg.z, rot: tg.rot, s: 1 }; ex.t0 = t; ex.dur = fast ? 0.001 : 1.0;
      } else {
        const back = 5;
        const from = { x: tg.x - Math.cos(tg.rot) * back, z: tg.z + Math.sin(tg.rot) * back, rot: tg.rot, s: 0 };
        units.push({
          key: tg.key, type: tg.type, cur: { ...from }, from, to: { x: tg.x, z: tg.z, rot: tg.rot, s: 1 },
          t0: t + (fast ? 0 : 0.25 + i * 0.07), dur: fast ? 0.001 : 1.1, phase: (strHash(tg.key) % 1000) / 1000,
        });
      }
    });

    // incidents
    for (const inc of incidents) if (!inc.leaving) { inc.leaving = true; inc.t0 = t; inc.from = inc.v; }
    (s.incidents || []).forEach((it, i) => {
      const d = D[it.at];
      if (!d) return;
      const by = contested[it.at];
      const fac = s.emergency ? null : (by && by[0]) || owners[it.at];
      const hex = s.emergency ? AMBER : FACTION[fac] || '#cfc6b4';
      const inc = { at: it.at, x: d.lx + (i % 2 ? 1.5 : -1.5) * (i > 0 ? 1 : 0), z: d.lz, col: lin(hex), v: 0, from: 0, t0: t + (fast ? 0 : 0.3), leaving: false, phase: i * 0.37, fast };
      if (labels) {
        const el = document.createElement('div');
        el.className = 'wm-inc';
        el.innerHTML = `<div class="wm-pill"><i style="--c:${hex}"></i><span></span></div>`;
        el.querySelector('span').textContent = it.label || '';
        const o = new CSS2DObject(el);
        o.position.set(inc.x, 1.2, inc.z);
        labelGroup.add(o);
        inc.label = o;
        requestAnimationFrame(() => el.classList.add('on'));
      }
      incidents.push(inc);
    });

    // camera
    rigFrom = { ...rig }; rigTo = cameraGoal(s); rigT0 = t; rigDur = fast ? 0.001 : 1.2;
    if (instant) Object.assign(rig, rigTo);

    // HUD + labels
    if (hud) {
      hud.querySelector('.wm-cap').textContent = s.caption || '';
      hud.classList.toggle('wm-em', !!s.emergency);
    }
    current = index;
    if (labels) updateLabelClasses();
  }

  function relevantDistricts(s) {
    const set = new Set();
    if (!s) return set;
    Object.entries(s.owners || {}).forEach(([k, v]) => FACTION[v] && set.add(k));
    (s.contested || []).forEach((c) => set.add(c.at));
    (s.units || []).forEach((u) => set.add(u.at));
    (s.incidents || []).forEach((u) => set.add(u.at));
    return set;
  }
  function updateLabelClasses() {
    const s = states[current];
    const rel = relevantDistricts(s);
    const small = W < 700;
    for (const [id, { el }] of Object.entries(distLabels)) {
      const focus = s && s.focus === id;
      el.classList.toggle('focus', !!focus);
      el.classList.toggle('rel', rel.has(id) && !focus);
      el.classList.toggle('hide', small && !focus && !rel.has(id));
    }
    if (hud) {
      const l = insTo.left, r = insTo.right, b = insTo.bottom;
      hud.style.left = `calc(${(l * 100).toFixed(2)}% + 16px)`;
      hud.style.right = `calc(${(r * 100).toFixed(2)}% + 16px)`;
      hud.style.bottom = `calc(${(b * 100).toFixed(2)}% + 14px)`;
    }
  }

  /* ---- per-frame ---- */
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
  const tmpCol = new THREE.Color();

  function renderFrame(t) {
    U.uTime.value = t;

    // zones
    const zk = easeInOut(clamp01((t - zT0) / zDur));
    for (let i = 0; i < NZ; i++) {
      const f = zFrom[i], to = zTo[i], c = zCur[i];
      for (let j = 0; j < 3; j++) { c.a[j] = lerp(f.a[j], to.a[j], zk); c.b[j] = lerp(f.b[j], to.b[j], zk); }
      c.own = lerp(f.own, to.own, zk); c.cont = lerp(f.cont, to.cont, zk); c.foc = lerp(f.foc, to.foc, zk);
      zoneA.set(c.a, i * 3); zoneB.set(c.b, i * 3);
      zoneP[i * 4] = c.own; zoneP[i * 4 + 1] = c.cont; zoneP[i * 4 + 2] = c.foc;
    }
    zoneMesh.geometry.attributes.aColA.needsUpdate = true;
    zoneMesh.geometry.attributes.aColB.needsUpdate = true;
    zoneMesh.geometry.attributes.aP.needsUpdate = true;

    // emergency
    const ek = emT0 < 0 ? 1 : easeInOut(clamp01((t - emT0) / 1.0));
    U.uE.value = lerp(emFrom, emTo, ek);
    updateCheckpoints(U.uE.value);
    cpMat.color.copy(U.uAmber.value).multiplyScalar(reduced ? 3 : 1.5 + 2.5 * (0.5 + 0.5 * Math.sin(t * 4)));

    // units
    const counts = {};
    for (const tname of VTYPES) counts[tname] = 0;
    let tc = 0;
    units = units.filter((u) => !(u.leaving && t - u.t0 > u.dur));
    for (const u of units) {
      const k = clamp01((t - u.t0) / u.dur);
      const e = u.leaving ? k * k : easeOut(k);
      u.cur.x = lerp(u.from.x, u.to.x, e); u.cur.z = lerp(u.from.z, u.to.z, e);
      let dr = u.to.rot - u.from.rot; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      u.cur.rot = u.from.rot + dr * e;
      u.cur.s = lerp(u.from.s, u.to.s, u.leaving ? e : clamp01(k * 2.2));
      const V = vehicles[u.type];
      const i = counts[u.type]++;
      if (i >= 16) continue;
      const s = Math.max(0.0001, u.cur.s);
      q.setFromAxisAngle(yAxis, u.cur.rot);
      m4.compose(v3.set(u.cur.x, SLAB_H + 0.02, u.cur.z), q, s3.set(s, s, s));
      V.body.setMatrixAt(i, m4); V.light.setMatrixAt(i, m4);
      V.lightGeo.attributes.aPhase.array[i] = u.phase;
      if (tc < MAXU) {
        const rs = V.L * 1.12 * (0.6 + 0.4 * s);
        m4.compose(v3.set(u.cur.x, ZONE_Y + 0.03, u.cur.z), q, s3.set(rs, 1, rs));
        tokMesh.setMatrixAt(tc, m4);
        tmpCol.set(UNIT_RING[u.type] || '#ffffff');
        tokCol.set([tmpCol.r, tmpCol.g, tmpCol.b], tc * 3);
        tokV[tc * 2] = Math.min(1, u.cur.s); tokV[tc * 2 + 1] = 0;
        tc++;
      }
    }
    for (const tname of VTYPES) {
      const V = vehicles[tname];
      V.body.count = V.light.count = Math.min(16, counts[tname]);
      V.body.instanceMatrix.needsUpdate = V.light.instanceMatrix.needsUpdate = true;
      V.lightGeo.attributes.aPhase.needsUpdate = true;
    }
    tokMesh.count = tc;
    tokMesh.instanceMatrix.needsUpdate = true;
    tokGeo.attributes.aCol.needsUpdate = tokGeo.attributes.aV.needsUpdate = true;

    // incidents
    let ic = 0;
    incidents = incidents.filter((inc) => {
      if (inc.leaving && (t - inc.t0 > 0.5 || inc.fast)) { if (inc.label) labelGroup.remove(inc.label); return false; }
      return true;
    });
    for (const inc of incidents) {
      const k = clamp01((t - inc.t0) / (inc.fast ? 0.001 : 0.5));
      inc.v = inc.leaving ? lerp(inc.from, 0, k) : k;
      if (inc.label && inc.leaving) inc.label.element.classList.remove('on');
      if (ic >= MAXI) continue;
      const R = 12;
      m4.makeScale(R, 1, R).setPosition(inc.x, ZONE_Y + 0.05, inc.z);
      incMesh.setMatrixAt(ic, m4);
      incCol.set([inc.col.r, inc.col.g, inc.col.b], ic * 3);
      incV[ic * 2] = inc.v; incV[ic * 2 + 1] = inc.phase;
      ic++;
    }
    incMesh.count = ic;
    incMesh.instanceMatrix.needsUpdate = true;
    incGeo.attributes.aCol.needsUpdate = incGeo.attributes.aV.needsUpdate = true;

    // insets
    const ik = insT0 < 0 ? 1 : easeInOut(clamp01((t - insT0) / (reduced ? 0.001 : 0.8)));
    for (const key of ['left', 'right', 'top', 'bottom']) insets[key] = lerp(insFrom[key], insTo[key], ik);

    // camera
    const rk = rigT0 < 0 ? 1 : easeInOut(clamp01((t - rigT0) / rigDur));
    rig.x = lerp(rigFrom.x, rigTo.x, rk); rig.z = lerp(rigFrom.z, rigTo.z, rk);
    rig.dist = lerp(rigFrom.dist, rigTo.dist, rk); rig.az = lerp(rigFrom.az, rigTo.az, rk); rig.el = lerp(rigFrom.el, rigTo.el, rk);
    pointer.sx += (pointer.x - pointer.sx) * 0.04; pointer.sy += (pointer.y - pointer.sy) * 0.04;
    let az = rig.az, el = rig.el, dist = rig.dist;
    if (!reduced) {
      az += Math.sin(t * 0.07) * 0.035;
      el += Math.sin(t * 0.05 + 1.3) * 0.012;
      dist *= 1 + Math.sin(t * 0.045) * 0.012;
      if (interactive) { az += pointer.sx * 0.045; el -= pointer.sy * 0.03; }
    }
    camera.position.set(rig.x + dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), rig.z + dist * Math.cos(el) * Math.cos(az));
    camera.lookAt(rig.x, 0, rig.z);
    groundMat.uniforms.uLamp.value.set(rig.x, rig.z, rig.dist * 0.75);
    const cx = insets.left + (1 - insets.left - insets.right) / 2;
    const cy = insets.top + (1 - insets.top - insets.bottom) / 2;
    camera.setViewOffset(W, H, -(cx - 0.5) * W, -(cy - 0.5) * H, W, H);
    camera.updateProjectionMatrix();
    grade.uniforms.uCenter.value.set(cx, 1 - cy);

    composer.render();
    if (labelRenderer) labelRenderer.render(scene, camera);
  }

  /* ---- public API ---- */
  const api = {
    setState(index, { instant = false } = {}) {
      if (disposed || !states.length) return;
      const i = Math.max(0, Math.min(states.length - 1, index | 0));
      if (i === current && !instant) return;
      applyState(i, instant || current < 0);
      if (onScreen && tabVisible) loopCheck();
    },
    setInsets({ left = 0, right = 0, top = 0, bottom = 0 } = {}) {
      if (disposed) return;
      const next = { left: clamp01(left), right: clamp01(right), top: clamp01(top), bottom: clamp01(bottom) };
      if (Object.keys(next).every((k) => Math.abs(next[k] - insTo[k]) < 1e-4)) return;
      insFrom = { ...insets }; insTo = next; insT0 = now();
      if (current < 0) { Object.assign(insets, next); insFrom = { ...next }; }
      if (current >= 0) { rigFrom = { ...rig }; rigTo = cameraGoal(states[current], next); rigT0 = now(); rigDur = reduced ? 0.001 : 0.8; }
      if (labels) updateLabelClasses();
    },
    resize,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onPointer);
      if (mqRM) mqRM.removeEventListener?.('change', onRM);
      for (const inc of incidents) if (inc.label) labelGroup.remove(inc.label);
      labelGroup.clear();
      scene.traverse((o) => {
        if (o.geometry) disposables.add(o.geometry);
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => disposables.add(m));
        if (o.isInstancedMesh) o.dispose();
      });
      for (const d of disposables) d.dispose?.();
      disposables.clear();
      composer.dispose?.();
      bloom.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss?.();
      root.remove();
    },
    get state() { return current; },
  };

  resize();
  if (states.length) api.setState(0, { instant: true });
  loopCheck();
  return api;
}

/* ------------------------------------------------------------------ CSS */
const CSS = `
.wm-root{font-family:'Golos Text','Segoe UI',system-ui,sans-serif;color:#e9e3d6;-webkit-font-smoothing:antialiased}
.wm-labels>div{will-change:transform}
.wm-dl{pointer-events:none;transition:opacity .6s ease}
.wm-dl span{display:block;transform:translateY(10px);font-size:11px;white-space:nowrap;
  color:#d8d3c8;opacity:.3;text-shadow:0 1px 2px #000,0 0 8px rgba(0,0,0,.9);transition:opacity .6s ease,color .6s ease}
.wm-dl.rel span{opacity:.62}
.wm-dl.focus span{opacity:1;color:#fff;font-weight:600;font-size:12.5px}
.wm-dl.hide{opacity:0}
.wm-dl.wm-ring span{opacity:.4;font-size:10.5px;color:#aebbd0}
.wm-inc{pointer-events:none}
.wm-pill{display:flex;align-items:center;gap:7px;transform:translateY(-34px) scale(.92);opacity:0;transition:opacity .45s ease,transform .45s ease;
  padding:5px 10px 5px 8px;border-radius:999px;background:rgba(12,13,16,.72);border:1px solid rgba(255,255,255,.12);
  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 6px 18px rgba(0,0,0,.45);
  font-size:12.5px;white-space:nowrap;color:#f1ece2}
.wm-inc.on .wm-pill{opacity:1;transform:translateY(-34px) scale(1)}
.wm-pill i,.wm-leg i{width:7px;height:7px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c);flex:none;display:inline-block}
.wm-hud{display:none!important;position:absolute;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;text-align:right;transition:left .8s ease,right .8s ease,bottom .8s ease}
.wm-cap{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#f1ece2;opacity:.9}
.wm-leg{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px 12px;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:#cfc9bd;opacity:.75}
.wm-leg span{display:inline-flex;align-items:center;gap:6px}
.wm-leg i{border-radius:2px;box-shadow:none;background:var(--c);opacity:.85}
.wm-leg i.wm-cont{background:linear-gradient(135deg,var(--c) 0 50%,var(--d) 50% 100%)}
.wm-leg .wm-leg-e{display:none;color:#f0a330}
.wm-hud.wm-em .wm-leg-e{display:inline-flex}
.wm-hud.wm-em .wm-cap{color:#f6c47a}
.wm-note{font-size:8.5px;letter-spacing:.14em;text-transform:uppercase;color:#a29d93;opacity:.55}
.wm-small .wm-dl span{font-size:10px}
.wm-small .wm-pill{font-size:11px;padding:4px 8px 4px 7px}
.wm-small .wm-leg{font-size:8.5px;gap:3px 9px}
@media (prefers-reduced-motion: reduce){.wm-dl,.wm-dl span,.wm-pill,.wm-hud{transition:none!important}}
`;
