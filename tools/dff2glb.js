// DFF + TXD (GTA SA / RenderWare 3.6) -> GLB. Usage: node dff2glb.js in.dff in.txd out.glb [kind=skin|car] [primary=#hex] [secondary=#hex] [maxTex=512]
const fs = require('fs');
const { DffParser, TxdParser } = require('rw-parser');
const { PNG } = require('pngjs');
const jpeg = require('jpeg-js');

const [,, dffPath, txdPath, outPath, kindArg = 'car', prim = '#1a1a1a', sec = '#e8e8e8', maxTexArg = '512'] = process.argv;
const MAXTEX = +maxTexArg;
const TOKEN = kindArg === 'token';
const kind = TOKEN ? 'car' : kindArg;
const quiet = (fn) => { const l = console.log; console.log = () => {}; try { return fn(); } finally { console.log = l; } };
const dff = quiet(() => new DffParser(fs.readFileSync(dffPath)).parse());
const txd = txdPath && fs.existsSync(txdPath) ? quiet(() => new TxdParser(fs.readFileSync(txdPath)).parse()) : null;
const clump = dff.clumps[0];
const frames = clump.frameList.frames;
const names = clump.dummies.length === frames.length ? clump.dummies : [''].concat(clump.dummies);

const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const srgb2lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

// world matrices of frames (RW: point' = right*x + up*y + at*z + pos)
const world = [];
function frameWorld(i) {
    if (world[i]) return world[i];
    const f = frames[i];
    const m = [f.rotationMatrix.right, f.rotationMatrix.up, f.rotationMatrix.at, f.coordinatesOffset];
    const local = [[m[0].x, m[0].y, m[0].z], [m[1].x, m[1].y, m[1].z], [m[2].x, m[2].y, m[2].z], [m[3].x, m[3].y, m[3].z]];
    let w = local;
    if (f.parentFrame >= 0 && f.parentFrame !== i) {
        const p = frameWorld(f.parentFrame);
        const ap = (v) => [p[0][0] * v[0] + p[1][0] * v[1] + p[2][0] * v[2], p[0][1] * v[0] + p[1][1] * v[1] + p[2][1] * v[2], p[0][2] * v[0] + p[1][2] * v[1] + p[2][2] * v[2]];
        const pos = ap(local[3]);
        w = [ap(local[0]), ap(local[1]), ap(local[2]), [pos[0] + p[3][0], pos[1] + p[3][1], pos[2] + p[3][2]]];
    }
    world[i] = w;
    return w;
}
const xf = (w, v, isDir) => {
    const r = [w[0][0] * v.x + w[1][0] * v.y + w[2][0] * v.z, w[0][1] * v.x + w[1][1] * v.y + w[2][1] * v.z, w[0][2] * v.x + w[1][2] * v.y + w[2][2] * v.z];
    if (!isDir) { r[0] += w[3][0]; r[1] += w[3][1]; r[2] += w[3][2]; }
    return r;
};
// GTA Z-up -> glTF Y-up: (x, y, z) -> (x, z, -y)
const toY = (p) => [p[0], p[2], -p[1]];

// ── textures
const texByName = new Map();
if (txd) for (const t of txd.textureDictionary.textureNatives) texByName.set(t.textureName.toLowerCase(), t);
const images = []; const imageIndex = new Map();
function downscale(rgba, w, h) {
    let data = rgba, W = w, H = h;
    while (W > MAXTEX || H > MAXTEX) {
        const nw = Math.max(1, W >> 1), nh = Math.max(1, H >> 1), out = new Uint8Array(nw * nh * 4);
        for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) {
            const i = (yy, xx) => data[((Math.min(H - 1, yy) * W) + Math.min(W - 1, xx)) * 4 + c];
            out[(y * nw + x) * 4 + c] = (i(2 * y, 2 * x) + i(2 * y, 2 * x + 1) + i(2 * y + 1, 2 * x) + i(2 * y + 1, 2 * x + 1)) >> 2;
        }
        data = out; W = nw; H = nh;
    }
    return { data, W, H };
}
const avgCache = new Map();
function texAvg(name) {
    const key = name.toLowerCase();
    if (avgCache.has(key)) return avgCache.get(key);
    const t = texByName.get(key); let r = null;
    if (t && t.mipmaps && t.mipmaps[0]) {
        const d = t.mipmaps[0]; let R = 0, G = 0, B = 0, n = 0;
        for (let i = 0; i < d.length; i += 16) { if (d[i + 3] < 128) continue; R += srgb2lin(d[i] / 255); G += srgb2lin(d[i + 1] / 255); B += srgb2lin(d[i + 2] / 255); n++; }
        if (n) r = [R / n, G / n, B / n];
    }
    avgCache.set(key, r); return r;
}
function imageFor(name) {
    const key = name.toLowerCase();
    if (imageIndex.has(key)) return imageIndex.get(key);
    const t = texByName.get(key);
    if (!t || !t.mipmaps || !t.mipmaps[0]) { imageIndex.set(key, null); return null; }
    const { data, W, H } = downscale(Uint8Array.from(t.mipmaps[0]), t.width, t.height);
    let hasAlpha = false;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) { hasAlpha = true; break; }
    let buf, mime;
    if (hasAlpha) { const png = new PNG({ width: W, height: H }); png.data = Buffer.from(data); buf = PNG.sync.write(png, { colorType: 6 }); mime = 'image/png'; }
    else { buf = jpeg.encode({ data: Buffer.from(data), width: W, height: H }, 86).data; mime = 'image/jpeg'; }
    const idx = images.length;
    images.push({ buf, mime, hasAlpha });
    imageIndex.set(key, idx);
    return idx;
}

// ── geometry
const prims = []; // {pos, nrm, uv, idx, mat}
const materials = []; const matKey = new Map();
function material(m) {
    const c = m.color;
    let rgb = [c.r / 255, c.g / 255, c.b / 255], emissive = null, rough = kind === 'car' ? 0.45 : 0.85, metal = 0;
    const is = (r, g, b) => c.r === r && c.g === g && c.b === b;
    if (is(60, 255, 0)) { rgb = hex(prim); metal = 0.25; rough = 0.35; }
    else if (is(255, 0, 175)) { rgb = hex(sec); metal = 0.2; rough = 0.4; }
    else if (is(255, 175, 0) || is(0, 255, 200)) { rgb = [1, 0.97, 0.88]; emissive = [1, 0.95, 0.8]; }
    else if (is(185, 255, 0) || is(255, 60, 0)) { rgb = [0.8, 0.05, 0.03]; emissive = [0.9, 0.05, 0.02]; }
    const tex = m.isTextured && m.texture ? imageFor(m.texture.textureName) : null;
    const alpha = c.a / 255;
    const key = JSON.stringify([rgb, emissive, tex, alpha, rough, metal]);
    if (matKey.has(key)) return matKey.get(key);
    const mat = {
        pbrMetallicRoughness: { baseColorFactor: [srgb2lin(rgb[0]), srgb2lin(rgb[1]), srgb2lin(rgb[2]), alpha], metallicFactor: metal, roughnessFactor: rough },
        doubleSided: true,
    };
    if (tex != null) { mat.pbrMetallicRoughness.baseColorTexture = { index: tex }; if (!(c.r === 60 && c.g === 255) && !(c.r === 255 && c.b === 175)) mat.pbrMetallicRoughness.baseColorFactor = [1, 1, 1, alpha]; }
    if (emissive) mat.emissiveFactor = emissive;
    if (alpha < 0.99) mat.alphaMode = 'BLEND';
    else if (tex != null && images[tex].hasAlpha) { mat.alphaMode = 'MASK'; mat.alphaCutoff = 0.4; }
    const i = materials.length; materials.push(mat); matKey.set(key, i); return i;
}


// ── ped posing: bind pose -> standing pose with arms down, upright and facing +Z
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
function rotAxis(v, axis, ang) { // Rodrigues
    const c = Math.cos(ang), s = Math.sin(ang);
    return V.add(V.add(V.mul(v, c), V.mul(V.cross(axis, v), s)), V.mul(axis, V.dot(axis, v) * (1 - c)));
}
function pedRig(g) {
    const sk = g.skin;
    const node = clump.animNodes.find((a) => a.bonesCount > 0);
    if (!sk || !node) return null;
    const bones = node.bones;
    const parent = []; const stack = []; let par = -1;
    bones.forEach((b, i) => { parent[i] = par; if (b.flags & 2) stack.push(par); par = i; if (b.flags & 1) par = stack.pop(); });
    // joint positions = translation of inverse(IBM)
    const joint = sk.inverseBoneMatrices.map((m) => {
        const R = [[m.right.x, m.right.y, m.right.z], [m.up.x, m.up.y, m.up.z], [m.at.x, m.at.y, m.at.z]];
        const t = [m.transform.x, m.transform.y, m.transform.z];
        // inverse of affine [R|t] where p' = R^T-columns... p' = right*x+up*y+at*z+t  => p = M^-1 (p'-t); joint is p for p'=0
        // M columns are right, up, at; M^-1 = M^T for orthonormal
        const mt = V.mul(t, -1);
        return [V.dot(R[0], mt), V.dot(R[1], mt), V.dot(R[2], mt)];
    });
    const byId = new Map(bones.map((b, i) => [b.boneId, i]));
    const J = (id) => joint[byId.get(id)];
    const desc = (root) => { const set = new Set([root]); let grow = true; while (grow) { grow = false; parent.forEach((p, i) => { if (set.has(p) && !set.has(i)) { set.add(i); grow = true; } }); } return set; };
    return { parent, joint, byId, J, desc };
}
function poseSkin(g, positions, normals) {
    const rig = pedRig(g);
    if (!rig) return null;
    const { J, byId, desc } = rig;
    const down = V.norm(V.sub(J(1), J(4)));          // neck -> pelvis
    const arms = [[32, 34], [22, 24]];               // L/R upper arm -> hand
    const rots = [];
    for (const [ua, hand] of arms) {
        if (!byId.has(ua) || !byId.has(hand)) continue;
        const pivot = J(ua);
        const d = V.norm(V.sub(J(hand), pivot));
        let side = V.sub(pivot, J(4)); side = V.norm(V.sub(side, V.mul(down, V.dot(side, down))));
        const t = V.norm(V.add(V.mul(down, Math.cos(0.2)), V.mul(side, Math.sin(0.2))));
        const axis = V.norm(V.cross(d, t)); const ang = Math.acos(Math.max(-1, Math.min(1, V.dot(d, t))));
        rots.push({ set: desc(byId.get(ua)), pivot, axis, ang });
    }
    const idx = g.skin.boneVertexIndices, wts = g.skin.vertexWeights;
    for (let v = 0; v < positions.length; v++) {
        let p = positions[v], n = normals ? normals[v] : null;
        for (const r of rots) {
            let w = 0; for (let k = 0; k < 4; k++) if (wts[v][k] > 0 && r.set.has(idx[v][k])) w += wts[v][k];
            if (w <= 0) continue;
            const rp = V.add(rotAxis(V.sub(p, r.pivot), r.axis, r.ang), r.pivot);
            p = V.add(V.mul(p, 1 - w), V.mul(rp, w));
            if (n) n = V.norm(V.add(V.mul(n, 1 - w), V.mul(rotAxis(n, r.axis, r.ang), w)));
        }
        positions[v] = p; if (n) normals[v] = n;
    }
    // upright basis: up -> +Y, character's right -> -X, front -> +Z
    const feet = V.mul(V.add(J(43), J(53)), 0.5);
    const up = V.norm(V.sub(J(5), feet));
    let right = V.sub(J(22), J(32)); right = V.norm(V.sub(right, V.mul(up, V.dot(right, up))));
    const front = V.cross(up, right);
    const toWorld = (a) => [-V.dot(a, right), V.dot(a, up), V.dot(a, front)];
    for (let v = 0; v < positions.length; v++) { positions[v] = toWorld(positions[v]); if (normals) normals[v] = toWorld(normals[v]); }
    return true;
}

const skip = (n) => /(_dam|_vlo|_lo$|^chassis_vlo|shadow|_dummy$)/i.test(n || '');
let curName = '';
function addGeometry(gi, w, mirrorX = false) {
    const g = clump.geometryList.geometries[gi];
    if (!g.vertexInformation.length || !g.triangleInformation.length) return;
    const uvs = g.textureMappingInformation[0] || [];
    let posed = null, posedN = null;
    if (kind === 'skin' && g.skin) {
        posed = g.vertexInformation.map((p) => [p.x, p.y, p.z]);
        posedN = g.hasNormals ? g.normalInformation.map((p) => [p.x, p.y, p.z]) : null;
        if (!poseSkin(g, posed, posedN)) { posed = null; posedN = null; }
    }
    const groups = new Map();
    const useBin = g.binMesh && g.binMesh.meshes.length > 1 && new Set(g.triangleInformation.map((t) => t.materialId)).size < g.binMesh.meshes.length;
    if (useBin) {
        for (const m of g.binMesh.meshes) {
            const out = [];
            const ind = m.indices;
            if (g.isTriangleStrip) {
                for (let i = 0; i + 2 < ind.length; i++) {
                    const a = ind[i], b = ind[i + 1], c = ind[i + 2];
                    if (a === b || b === c || a === c) continue;
                    if (i % 2 === 0) out.push(a, b, c); else out.push(b, a, c);
                }
            } else out.push(...ind);
            if (!groups.has(m.materialIndex)) groups.set(m.materialIndex, []);
            groups.get(m.materialIndex).push(...out);
        }
    } else for (const t of g.triangleInformation) {
        if (!groups.has(t.materialId)) groups.set(t.materialId, []);
        groups.get(t.materialId).push(t.vector.x, t.vector.y, t.vector.z);
    }
    for (const [mid, tri] of groups) {
        const m = g.materialList.materialData[mid];
        if (!m) continue;
        const used = [...new Set(tri)]; const remap = new Map(used.map((v, i) => [v, i]));
        const pos = [], nrm = [], uv = [];
        for (const v of used) {
            let p = posed ? posed[v].slice() : toY(xf(w, g.vertexInformation[v]));
            if (mirrorX) p[0] = -p[0];
            pos.push(...p);
            if (g.hasNormals && g.normalInformation[v]) { const n = posedN ? posedN[v].slice() : toY(xf(w, g.normalInformation[v], true)); if (mirrorX) n[0] = -n[0]; const l = Math.hypot(...n) || 1; nrm.push(n[0] / l, n[1] / l, n[2] / l); }
            const t = uvs[v] || { u: 0, v: 0 }; uv.push(t.u, t.v);
        }
        const idx = tri.map((v) => remap.get(v));
        if (mirrorX) for (let i = 0; i < idx.length; i += 3) { const a = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = a; }
        prims.push({ pos, nrm: nrm.length === pos.length ? nrm : null, uv, idx, mat: TOKEN ? 0 : material(m), raw: m, name: curName });
    }
}

const atomics = clump.atomics || [];
let wheelGeo = null, wheelFrame = null;
for (const a of atomics) {
    const n = names[a.frameIndex] || '';
    if (kind === 'car') {
        if (/^wheel$/i.test(n)) { wheelGeo = a.geometryIndex; wheelFrame = a.frameIndex; continue; }
        if (skip(n)) continue;
        if (TOKEN && /(interior|salon|seat|steer|dash|spido|trunkint|engine|ped_|alpine|intc)/i.test(n)) continue;
        curName = n;
        addGeometry(a.geometryIndex, frameWorld(a.frameIndex));
    } else {
        addGeometry(a.geometryIndex, [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]]);
    }
}
// wheels: copy the single wheel model onto every wheel_*_dummy (left side mirrored)
if (kind === 'car' && wheelGeo != null) {
    names.forEach((n, i) => {
        const m = /^wheel_(l|r)(f|b|m)_dummy$/i.exec(n || '');
        if (!m) return;
        const w = frameWorld(i);
        const pos = w[3];
        addGeometry(wheelGeo, [[1, 0, 0], [0, 1, 0], [0, 0, 1], pos], m[1].toLowerCase() === 'l');
    });
}

if (TOKEN) {
    const merged = { pos: [], nrm: [], col: [], idx: [] };
    for (const p of prims) {
        const m = p.raw, c = m.color, is = (r, g, b) => c.r === r && c.g === g && c.b === b;
        let col = [srgb2lin(c.r / 255), srgb2lin(c.g / 255), srgb2lin(c.b / 255)];
        if (is(60, 255, 0)) col = hex(prim).map(srgb2lin);
        else if (is(255, 0, 175)) col = hex(sec).map(srgb2lin);
        else if (is(255, 175, 0) || is(0, 255, 200)) col = [2.5, 2.3, 1.9];
        else if (is(185, 255, 0) || is(255, 60, 0)) col = [2.2, 0.08, 0.04];
        else if (m.isTextured && m.texture) { const a = texAvg(m.texture.textureName); if (a) col = [col[0] * a[0], col[1] * a[1], col[2] * a[2]]; }
        if (c.a < 250) col = [0.012, 0.016, 0.022];
        const base = merged.pos.length / 3;
        for (let i = 0; i < p.pos.length; i += 3) {
            // front (-Z) -> +X
            merged.pos.push(-p.pos[i + 2], p.pos[i + 1], p.pos[i]);
            if (p.nrm) merged.nrm.push(-p.nrm[i + 2], p.nrm[i + 1], p.nrm[i]); else merged.nrm.push(0, 1, 0);
            merged.col.push(...col);
        }
        for (const k of p.idx) merged.idx.push(base + k);
    }
    prims.length = 0;
    prims.push({ pos: merged.pos, nrm: merged.nrm, uv: null, col: merged.col, idx: merged.idx, mat: 0 });
    materials.length = 0; materials.push({ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0.15, roughnessFactor: 0.45 }, doubleSided: true });
    images.length = 0;
}

// ── centre & normalise: base on y=0, centred on x/z
let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const p of prims) for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.pos[i + k]); max[k] = Math.max(max[k], p.pos[i + k]); }
const off = [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2];
for (const p of prims) for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) p.pos[i + k] += off[k];

// ── GLB writer
const chunks = []; let byteLen = 0;
const bufferViews = [], accessors = [];
function pushData(buf, target) {
    const pad = (4 - (byteLen % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); byteLen += pad; }
    const bv = { buffer: 0, byteOffset: byteLen, byteLength: buf.length }; if (target) bv.target = target;
    chunks.push(buf); byteLen += buf.length; bufferViews.push(bv); return bufferViews.length - 1;
}
function accessor(arr, type, comp, target, withMinMax) {
    const isIdx = comp === 5125;
    const ta = isIdx ? Uint32Array.from(arr) : Float32Array.from(arr);
    const bv = pushData(Buffer.from(ta.buffer), target);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
    const acc = { bufferView: bv, componentType: comp, count: arr.length / n, type };
    if (withMinMax) { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], arr[i + k]); mx[k] = Math.max(mx[k], arr[i + k]); } acc.min = mn; acc.max = mx; }
    accessors.push(acc); return accessors.length - 1;
}
let nodeExtra = {};
function quantizedTokenPrim(p) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.pos[i + k]); mx[k] = Math.max(mx[k], p.pos[i + k]); }
    const ctr = [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2), half = [0, 1, 2].map((k) => Math.max(1e-6, (mx[k] - mn[k]) / 2));
    const n = p.pos.length / 3;
    const pq = new Int16Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pq[i * 4 + k] = Math.round(((p.pos[i * 3 + k] - ctr[k]) / half[k]) * 32767);
    const cq = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) cq[i * 4 + k] = Math.round(Math.min(1, Math.pow(Math.min(1, p.col[i * 3 + k]), 1 / 2.2)) * 255); cq[i * 4 + 3] = 255; }
    // COLOR_0 ubyte is linear in glTF; we stored sRGB-ish curve to keep dark tones, compensate below
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cq[i * 4 + k] = Math.round(Math.min(1, p.col[i * 3 + k]) * 255);
    const iq = n < 65536 ? new Uint16Array(p.idx) : new Uint32Array(p.idx);
    const bvP = pushData(Buffer.from(pq.buffer), 34962); bufferViews[bvP].byteStride = 8;
    accessors.push({ bufferView: bvP, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: [-1, -1, -1], max: [1, 1, 1] });
    const aP = accessors.length - 1;
    const bvC = pushData(Buffer.from(cq.buffer), 34962);
    accessors.push({ bufferView: bvC, componentType: 5121, normalized: true, count: n, type: 'VEC4' });
    const aC = accessors.length - 1;
    const bvI = pushData(Buffer.from(iq.buffer), 34963);
    accessors.push({ bufferView: bvI, componentType: iq instanceof Uint16Array ? 5123 : 5125, count: iq.length, type: 'SCALAR' });
    nodeExtra = { translation: ctr, scale: half };
    return { attributes: { POSITION: aP, COLOR_0: aC }, indices: accessors.length - 1, material: 0 };
}
const meshPrims = prims.map((p) => {
    if (TOKEN) return quantizedTokenPrim(p);
    const attributes = { POSITION: accessor(p.pos, 'VEC3', 5126, 34962, true) };
    if (p.uv) attributes.TEXCOORD_0 = accessor(p.uv, 'VEC2', 5126, 34962);
    if (p.col) attributes.COLOR_0 = accessor(p.col, 'VEC3', 5126, 34962);
    if (p.nrm) attributes.NORMAL = accessor(p.nrm, 'VEC3', 5126, 34962);
    return { attributes, indices: accessor(p.idx, 'SCALAR', 5125, 34963), material: p.mat };
});
const gltfImages = images.map((im) => ({ bufferView: pushData(im.buf), mimeType: im.mime }));
if (TOKEN) materials[0].extras = { flat: true };
const gltf = {
    asset: { version: '2.0', generator: 'weekly-investigation dff2glb' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: kind, ...nodeExtra }],
    meshes: [{ primitives: meshPrims }],
    materials, accessors, bufferViews,
    buffers: [{ byteLength: 0 }],
};
if (TOKEN) { gltf.extensionsUsed = ['KHR_mesh_quantization']; gltf.extensionsRequired = ['KHR_mesh_quantization']; }
if (gltfImages.length) {
    gltf.images = gltfImages;
    gltf.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
    gltf.textures = gltfImages.map((_, i) => ({ source: i, sampler: 0 }));
}
const bin = Buffer.concat(chunks); const binPad = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]);
gltf.buffers[0].byteLength = binPad.length;
let json = Buffer.from(JSON.stringify(gltf)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + json.length + 8 + binPad.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(binPad.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(outPath, Buffer.concat([header, jh, json, bh, binPad]));
const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]].map((v) => v.toFixed(2));
process.stdout.write(`${outPath.split('/').pop()}: ${prims.length} prims, ${images.length} tex, size ${size.join('x')}, ${(fs.statSync(outPath).size / 1024).toFixed(0)} KB\n`);
