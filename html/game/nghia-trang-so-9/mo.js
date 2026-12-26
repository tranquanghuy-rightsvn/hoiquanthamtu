// NGÔI MỘ VIỆT NAM — Nghĩa trang làng quê Việt Nam (three.js r188, ES module tự đủ)
import * as THREE from 'three';

// ---------------------------------------------------------------------------
// 1. Tiện ích ngẫu nhiên có hạt giống, băm chuỗi & nhiễu FBM (có loại tuần hoàn)
// ---------------------------------------------------------------------------
function taoRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bamChuoi(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function taoBangPerm(seed) {
  const rng = taoRng(seed);
  const perm = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];
  return perm;
}

function taoNoise2D(seed) {
  const perm = taoBangPerm(seed);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const val = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const x0 = xi & 255;
    const x1 = (xi + 1) & 255;
    const y0 = yi & 255;
    const y1 = (yi + 1) & 255;
    const a = perm[(perm[x0] + y0) & 255] / 255;
    const b = perm[(perm[x1] + y0) & 255] / 255;
    const c = perm[(perm[x0] + y1) & 255] / 255;
    const d = perm[(perm[x1] + y1) & 255] / 255;
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  return function fbm(x, y, octaves = 3) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += val(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  };
}

function nhieuTuanHoan(perm, u, v, period) {
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const fx = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
  const fy = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = perm[(perm[x0 & 255] + (y0 & 255)) & 255] / 255;
  const b = perm[(perm[x1 & 255] + (y0 & 255)) & 255] / 255;
  const c = perm[(perm[x0 & 255] + (y1 & 255)) & 255] / 255;
  const d = perm[(perm[x1 & 255] + (y1 & 255)) & 255] / 255;
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function fbmTuanHoan(perm, u, v, basePeriod, octaves) {
  let sum = 0;
  let amp = 0.5;
  let p = basePeriod;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += nhieuTuanHoan(perm, u, v, p) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// 2. Cấu hình Atlas vật liệu DÙNG CHUNG (1536x1536, lưới 4x4, 12 ô vật liệu)
// ---------------------------------------------------------------------------
const ATLAS_COLS = 4;
const ATLAS_ROWS = 4;
const CELL_SZ = 256;          // 1024x1024 lũy thừa 2 chuẩn WebGL, tạo nhanh < 0.5 s!
const CELL_PAD = 12;          // Biên lặp tuần hoàn chống chảy màu mipmap
const CELL_CORE = CELL_SZ - CELL_PAD * 2; // 232x232 lõi tuần hoàn (~464 px/m)
const ATLAS_W = ATLAS_COLS * CELL_SZ;     // 1024
const ATLAS_H = ATLAS_ROWS * CELL_SZ;     // 1024

const CELL = {
  VOI: 0,           // Vôi trắng ố mốc đen (kiểu 0)
  NGOI: 1,          // Ngói âm dương đất nung cũ rêu (kiểu 1)
  GACH_DO: 2,       // Gạch đỏ rêu (kiểu 2)
  GACH_MEN_XANH: 3, // Gạch men cũ xanh rêu bong lộ xi măng (kiểu 3A)
  GACH_MEN_NAU: 4,  // Gạch men cũ nâu bong lộ xi măng (kiểu 3B)
  DA_ONG: 5,        // Đá ong rỗ tổ ong nâu đỏ (kiểu 4)
  DA_MAI: 6,        // Đá mài terrazzo cũ (kiểu 5)
  DA_XANH: 7,       // Đá xanh cổ (bia đá, trụ, bệ)
  DA_DEN: 8,        // Đá đen mờ (bia kiểu 3)
  SANH: 9,          // Sành / gốm cũ (bát hương, lọ hoa, chén nước)
  XI_MANG: 10,      // Xi măng sần (mảng bong, bệ, bát hương xi măng)
  TRO_VOI: 11,      // Đá/vữa bia sáng phẳng sạch hơn để chữ rõ
};

// ---------------------------------------------------------------------------
// 3. Tiện ích BufferGeometry: gộp, UV ô Atlas an toàn mipmap, màu đỉnh, vát
// ---------------------------------------------------------------------------
function gopHinhKhoi(dsGeo, giuColor = false) {
  const phan = [];
  let coColor = giuColor;
  let tongDinh = 0;

  for (let i = 0; i < dsGeo.length; i++) {
    const goc = dsGeo[i];
    if (!goc) continue;
    const g = goc.index ? goc.toNonIndexed() : goc;
    if (g !== goc) goc.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    if (g.attributes.color) coColor = true;
    tongDinh += g.attributes.position.count;
    phan.push(g);
  }

  const pos = new Float32Array(tongDinh * 3);
  const norm = new Float32Array(tongDinh * 3);
  const uv = new Float32Array(tongDinh * 2);
  const col = coColor ? new Float32Array(tongDinh * 3) : null;

  let o3 = 0;
  let o2 = 0;
  for (let i = 0; i < phan.length; i++) {
    const g = phan[i];
    const pArr = g.attributes.position.array;
    const nArr = g.attributes.normal.array;
    const uArr = g.attributes.uv.array;
    pos.set(pArr, o3);
    norm.set(nArr, o3);
    uv.set(uArr, o2);
    if (coColor) {
      if (g.attributes.color) col.set(g.attributes.color.array, o3);
      else col.fill(1, o3, o3 + pArr.length);
    }
    o3 += pArr.length;
    o2 += uArr.length;
  }

  for (let i = 0; i < phan.length; i++) phan[i].dispose();

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (coColor) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

// Chiếu UV vào đúng 1 ô của Atlas (giữ hướng dọc trục Y, khóa trong biên lặp PAD)
function ganUVAtlas(geo, cellIdx, {
  uSize = 0.62,
  vSize = 0.62,
  offU = 0,
  offV = 0,
  lathe = false,
  fitY = false,
} = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = g.attributes.uv;

  const colIdx = cellIdx % ATLAS_COLS;
  const rowIdx = Math.floor(cellIdx / ATLAS_COLS);
  // Canvas row 0 ở đỉnh -> UV V = 1 - y/ATLAS_H
  const u0 = (colIdx * CELL_SZ + CELL_PAD) / ATLAS_W;
  const uSpan = CELL_CORE / ATLAS_W;
  const v0 = (ATLAS_H - (rowIdx + 1) * CELL_SZ + CELL_PAD) / ATLAS_H;
  const vSpan = CELL_CORE / ATLAS_H;
  const padU = (CELL_PAD - 2) / ATLAS_W;
  const padV = (CELL_PAD - 2) / ATLAS_H;

  let minY = 0;
  let maxY = 1;
  if (fitY && p.count > 0) {
    minY = Infinity;
    maxY = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const yy = p.getY(i);
      if (yy < minY) minY = yy;
      if (yy > maxY) maxY = yy;
    }
    if (maxY - minY < 0.001) maxY = minY + 0.001;
  }

  const outUV = new Float32Array(p.count * 2);

  if (lathe && uv) {
    for (let i = 0; i < p.count; i++) {
      const lu = clamp(uv.getX(i), 0, 1);
      const lv = clamp(uv.getY(i), 0, 1);
      outUV[i * 2] = u0 + lu * uSpan;
      outUV[i * 2 + 1] = v0 + lv * vSpan;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(outUV, 2));
    return g;
  }

  const us = [0, 0, 0];
  const vs = [0, 0, 0];
  for (let i = 0; i < p.count; i += 3) {
    // Tính pháp tuyến hình học trực tiếp từ 3 đỉnh tam giác (không bao giờ lệch do normal làm mượt!)
    const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i);
    const ux = p.getX(i + 1) - x0, uy = p.getY(i + 1) - y0, uz = p.getZ(i + 1) - z0;
    const vx = p.getX(i + 2) - x0, vy = p.getY(i + 2) - y0, vz = p.getZ(i + 2) - z0;
    const anx = Math.abs(uy * vz - uz * vy);
    const any = Math.abs(uz * vx - ux * vz);
    const anz = Math.abs(ux * vy - uy * vx);
    let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const x = p.getX(idx);
      const y = p.getY(idx);
      const z = p.getZ(idx);
      let tu, tv;
      if (any >= anx && any >= anz) {
        tu = x / uSize + offU;
        tv = z / vSize + offV;
      } else if (anx >= anz) {
        tu = z / uSize + offU;
        tv = fitY ? (y - minY) / (maxY - minY) : y / vSize + offV;
      } else {
        tu = x / uSize + offU;
        tv = fitY ? (y - minY) / (maxY - minY) : y / vSize + offV;
      }
      us[k] = tu;
      vs[k] = tv;
      if (tu < uMin) uMin = tu;
      if (tu > uMax) uMax = tu;
      if (tv < vMin) vMin = tv;
      if (tv > vMax) vMax = tv;
    }
    const spanU = uMax - uMin;
    const spanV = vMax - vMin;
    const fMinU = Math.floor(uMin + 1e-4);
    const fMinV = Math.floor(vMin + 1e-4);
    // Nếu tam giác cắt qua biên nguyên (uMax - fMinU > 1.02), neo trực tiếp vào uMin để KHÔNG bị kẹp bệt 1 vệt pixel!
    const straddleU = uMax - fMinU > 1.02;
    const straddleV = vMax - fMinV > 1.02;
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      let fu;
      if (spanU > 1.02) fu = (us[k] - uMin) / spanU;
      else if (straddleU) fu = us[k] - uMin;
      else fu = us[k] - fMinU;

      let fv;
      if (spanV > 1.02) fv = (vs[k] - vMin) / spanV;
      else if (straddleV) fv = vs[k] - vMin;
      else fv = vs[k] - fMinV;

      const rawU = u0 + fu * uSpan;
      const rawV = v0 + fv * vSpan;
      outUV[idx * 2] = clamp(rawU, u0 - padU, u0 + uSpan + padU);
      outUV[idx * 2 + 1] = clamp(rawV, v0 - padV, v0 + vSpan + padV);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(outUV, 2));
  return g;
}

function ganUVTriplanar(geo, tiLe = 1.0, offU = 0, offV = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const anx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2));
    const any = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2));
    const anz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const x = p.getX(idx);
      const y = p.getY(idx);
      const z = p.getZ(idx);
      if (any >= anx && any >= anz) {
        uv[idx * 2] = x * tiLe + offU;
        uv[idx * 2 + 1] = z * tiLe + offV;
      } else if (anx >= anz) {
        uv[idx * 2] = z * tiLe + offU;
        uv[idx * 2 + 1] = y * tiLe + offV;
      } else {
        uv[idx * 2] = x * tiLe + offU;
        uv[idx * 2 + 1] = y * tiLe + offV;
      }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function ganUVGoDoc(geo, tiLeDoc = 1.1, tiLeNgang = 1.0, docTruc = 'z') {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const anx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2));
    const any = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2));
    const anz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const x = p.getX(idx);
      const y = p.getY(idx);
      const z = p.getZ(idx);
      if (docTruc === 'y') {
        uv[idx * 2] = y * tiLeDoc;
        uv[idx * 2 + 1] = 0.08 + ((Math.atan2(z, x) / (Math.PI * 2) + 0.5) * 0.14);
      } else if (any >= anx && any >= anz) {
        uv[idx * 2] = z * tiLeDoc;
        uv[idx * 2 + 1] = (x + 0.30) * tiLeNgang;
      } else if (anx >= anz) {
        uv[idx * 2] = z * tiLeDoc;
        uv[idx * 2 + 1] = y * tiLeNgang * 1.4;
      } else {
        uv[idx * 2] = x * tiLeDoc;
        uv[idx * 2 + 1] = y * tiLeNgang * 1.4;
      }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function datMauDinh(geo, fn) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const nx = n ? n.getX(i) : 0;
    const ny = n ? n.getY(i) : 1;
    const nz = n ? n.getZ(i) : 0;
    fn(p.getX(i), p.getY(i), p.getZ(i), nx, ny, nz, c, i);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function bienDangGeo(geo, fn, tinhLaiNormal = true) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const res = fn(p.getX(i), p.getY(i), p.getZ(i), i);
    if (res) p.setXYZ(i, res[0], res[1], res[2]);
  }
  p.needsUpdate = true;
  if (tinhLaiNormal) geo.computeVertexNormals();
  return geo;
}

function taoKhoiVat(w, h, d, b = 0.014, curveSeg = 1, bevelSeg = 1) {
  const bv = Math.min(b, w * 0.22, h * 0.22, d * 0.22);
  const iw = Math.max(0.004, w - 2 * bv);
  const ih = Math.max(0.004, h - 2 * bv);
  const id = Math.max(0.004, d - 2 * bv);
  const s = new THREE.Shape();
  s.moveTo(-iw / 2, -ih / 2);
  s.lineTo(iw / 2, -ih / 2);
  s.lineTo(iw / 2, ih / 2);
  s.lineTo(-iw / 2, ih / 2);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: id,
    bevelEnabled: bv > 0.001,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: bevelSeg,
    curveSegments: curveSeg,
  });
  geo.translate(0, 0, -id / 2);
  return geo;
}

function lamSutMep(geo, fbm, {
  amp = 0.007,
  freq = 9.0,
  safeBox = null,
  offX = 0,
  offY = 0,
  offZ = 0,
} = {}) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (
      safeBox &&
      z > safeBox.zMin &&
      x >= safeBox.xMin && x <= safeBox.xMax &&
      y >= safeBox.yMin && y <= safeBox.yMax
    ) {
      continue;
    }
    const dx = (fbm((y + offY) * freq, (z + offZ) * freq, 2) - 0.5) * 2 * amp;
    const dy = (fbm((x + offX) * freq + 4.7, (z + offZ) * freq + 2.3, 2) - 0.5) * 2 * amp;
    const dz = (fbm((x + offX) * freq + 9.1, (y + offY) * freq + 5.8, 2) - 0.5) * 2 * amp;
    p.setXYZ(i, x + dx, y + dy, z + dz);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Tô màu đỉnh cho phần kiến trúc (AO chân, vệt mưa đen dọc, rêu, giữ vùng chữ sạch)
function toMauKienTruc(geo, fbm, {
  mossAmt = 0.45,
  streakAmt = 0.48,
  tint = [1, 1, 1],
  safeBox = null,
  overhangY = null,
  topDarkY = 1.48,
  seedOff = 0,
  baseMossH = 0.34,
  aoLow = 0.48,
  aoHigh = 0.30,
  skipSafe = false,
  preserveBlack = false,
} = {}) {
  return datMauDinh(geo, (x, y, z, nx, ny, nz, col) => {
    const nLarge = fbm(x * 3.1 + seedOff, y * 3.1 + z * 2.2 + seedOff, 3);
    const nFine = fbm(x * 9.5 + z * 7.1 + seedOff * 1.7, y * 8.2 + seedOff, 2);

    const aoBase = lerp(lerp(aoLow, 0.72, 0.55), 1.0, smoothstep(-0.02, aoHigh, y));
    const sNoise = fbm(x * 7.0 + seedOff * 2.1 + z * 3.5, y * 1.6, 2);
    const fromTop = smoothstep(topDarkY - 0.88, topDarkY, y);
    let streak = smoothstep(0.56, 0.86, sNoise) * (0.20 + 0.80 * fromTop) * streakAmt * 0.36;

    const upBias = smoothstep(0.32, 0.86, ny) * 0.32;
    const baseMoss = smoothstep(baseMossH, -0.02, y) * 0.42;
    const mossMask = fbm(x * 6.0 + seedOff, z * 6.0 + y * 3.0 - seedOff, 3) + upBias + baseMoss;
    let moss = smoothstep(0.68 - mossAmt * 0.20, 1.06, mossMask) * mossAmt;
    moss = clamp(moss, 0, 0.48);

    let overhangAO = 1.0;
    if (overhangY !== null && y < overhangY && y > overhangY - 0.36) {
      overhangAO = lerp(0.72, 1.0, smoothstep(overhangY - 0.01, overhangY - 0.34, y));
    }

    const inSafe =
      !skipSafe && safeBox &&
      z > safeBox.zMin &&
      x >= safeBox.xMin && x <= safeBox.xMax &&
      y >= safeBox.yMin && y <= safeBox.yMax;
    if (inSafe) {
      moss *= 0.12;
      streak *= 0.15;
      overhangAO = lerp(overhangAO, 1.0, 0.75);
    }

    const shade = lerp(0.90, 1.06, nLarge) * lerp(0.95, 1.03, nFine) * aoBase * overhangAO;
    let r = shade * tint[0];
    let g = shade * tint[1];
    let b = shade * tint[2];

    if (!preserveBlack) {
      const st = clamp(streak * 0.35, 0, 0.16);
      r = lerp(r, 0.44, st);
      g = lerp(g, 0.45, st);
      b = lerp(b, 0.42, st);
      r = lerp(r, 0.42, moss * 0.34);
      g = lerp(g, 0.50, moss * 0.34);
      b = lerp(b, 0.34, moss * 0.34);
    } else {
      const st = clamp(streak * 0.24, 0, 0.20);
      r = lerp(r, 0.68, st);
      g = lerp(g, 0.69, st);
      b = lerp(b, 0.67, st);
    }

    col.setRGB(clamp(r, 0.24, 1.12), clamp(g, 0.25, 1.12), clamp(b, 0.24, 1.10));
  });
}

function taoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function taoTexture(canvas, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function heightSangNormalCanvas(hData, w, h, strength = 2.8) {
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    const row = y * w;
    const rowM = ym * w;
    const rowP = yp * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const nx = (hData[row + xm] - hData[row + xp]) * strength;
      const ny = (hData[rowP + x] - hData[rowM + x]) * strength;
      const nz = 1.0;
      const inv = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (row + x) * 4;
      d[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Đóng dấu mảng pixel tuần hoàn CORE×CORE vào ô CELL_SZ×CELL_SZ có biên lặp PAD
function ghiOCell(dstData, dstW, cellIdx, srcData) {
  const colIdx = cellIdx % ATLAS_COLS;
  const rowIdx = Math.floor(cellIdx / ATLAS_COLS);
  const ox = colIdx * CELL_SZ;
  const oy = rowIdx * CELL_SZ;
  for (let dy = 0; dy < CELL_SZ; dy++) {
    const sy = ((dy - CELL_PAD) % CELL_CORE + CELL_CORE) % CELL_CORE;
    const dRow = ((oy + dy) * dstW + ox) * 4;
    const sRow = sy * CELL_CORE * 4;
    for (let dx = 0; dx < CELL_SZ; dx++) {
      const sx = ((dx - CELL_PAD) % CELL_CORE + CELL_CORE) % CELL_CORE;
      const di = dRow + dx * 4;
      const si = sRow + sx * 4;
      dstData[di] = srcData[si];
      dstData[di + 1] = srcData[si + 1];
      dstData[di + 2] = srcData[si + 2];
      dstData[di + 3] = 255;
    }
  }
}

function ghiNormalCell(dstData, dstW, cellIdx, hData, strength) {
  const colIdx = cellIdx % ATLAS_COLS;
  const rowIdx = Math.floor(cellIdx / ATLAS_COLS);
  const ox = colIdx * CELL_SZ;
  const oy = rowIdx * CELL_SZ;
  const w = CELL_CORE;
  const h = CELL_CORE;
  const tmp = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    const r = y * w;
    const rm = ym * w;
    const rp = yp * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const nx = (hData[r + xm] - hData[r + xp]) * strength;
      const ny = (hData[rp + x] - hData[rm + x]) * strength;
      const inv = 1.0 / Math.sqrt(nx * nx + ny * ny + 1.0);
      const idx = (r + x) * 4;
      tmp[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      tmp[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      tmp[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      tmp[idx + 3] = 255;
    }
  }
  ghiOCell(dstData, dstW, cellIdx, tmp);
}

// ---------------------------------------------------------------------------
// 4. Kho vật liệu & Atlas DÙNG CHUNG (1 atlas kiến trúc + 1 đất + 1 gỗ + 1 sắt)
// ---------------------------------------------------------------------------
const KHO = {
  vatLieu: null,
  dat: null,
  go: null,
  sat: null,
};

const _anhMoCache = new Map();
const _moTexLoader = new THREE.TextureLoader();

function taiAnhMo(tenFile, onReady) {
  let entry = _anhMoCache.get(tenFile);
  if (!entry) {
    entry = { tex: null, failed: false, wait: [] };
    _anhMoCache.set(tenFile, entry);
    const url = new URL(`./be_mat/${tenFile}`, import.meta.url).href;
    _moTexLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        entry.tex = tex;
        const cbs = entry.wait.splice(0);
        for (let i = 0; i < cbs.length; i++) cbs[i](tex);
      },
      undefined,
      () => {
        entry.failed = true;
        entry.wait.length = 0;
      }
    );
  }
  if (entry.tex) onReady(entry.tex);
  else if (!entry.failed) entry.wait.push(onReady);
}

function dongDauAnhVaoAtlas(img, imgAData, imgNData, ctxA, ctxN, mat, cellIdx, {
  gain = 1.0,
  bias = 0.0,
  sat = 1.0,
  normalStrength = 2.6,
  soften = 0.0,
} = {}) {
  const N = CELL_CORE;
  const tmp = taoCanvas(N, N);
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, 0, 0, N, N);
  const pix = tctx.getImageData(0, 0, N, N).data;
  const alb = new Uint8ClampedArray(N * N * 4);
  const hgt = new Float32Array(N * N);

  let sumL = 0;
  for (let i = 0; i < N * N; i++) {
    const k = i * 4;
    sumL += 0.299 * pix[k] + 0.587 * pix[k + 1] + 0.114 * pix[k + 2];
  }
  const meanL = sumL / (N * N);

  for (let i = 0; i < N * N; i++) {
    const k = i * 4;
    let r = pix[k];
    let g = pix[k + 1];
    let b = pix[k + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    r = l + (r - l) * sat;
    g = l + (g - l) * sat;
    b = l + (b - l) * sat;
    if (soften > 0) {
      r = lerp(r, meanL, soften);
      g = lerp(g, meanL, soften);
      b = lerp(b, meanL, soften);
    }
    alb[k] = clamp(r * gain + bias, 22, 222);
    alb[k + 1] = clamp(g * gain + bias, 22, 224);
    alb[k + 2] = clamp(b * gain + bias, 20, 218);
    alb[k + 3] = 255;
    hgt[i] = clamp(0.5 + ((l - meanL) / 255) * 1.4, 0, 1);
  }

  ghiOCell(imgAData.data, ATLAS_W, cellIdx, alb);
  ghiNormalCell(imgNData.data, ATLAS_W, cellIdx, hgt, normalStrength);
  ctxA.putImageData(imgAData, 0, 0);
  ctxN.putImageData(imgNData, 0, 0);
  if (mat.map) mat.map.needsUpdate = true;
  if (mat.normalMap) mat.normalMap.needsUpdate = true;
}

function taoO_GachMen({ popMask, tileRGB, groutRGB, p1, p2, rng }) {
  const N = CELL_CORE;
  const alb = new Uint8ClampedArray(N * N * 4);
  const rgh = new Uint8ClampedArray(N * N * 4);
  const hgt = new Float32Array(N * N);
  const grid = 4; // 4x4 viên gạch men trong 1 ô (~12.5 cm/viên khi uSize=0.50 m)

  for (let y = 0; y < N; y++) {
    const v = y / N;
    const gy = v * grid;
    const row = Math.floor(gy);
    const fy = gy - row;
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const gx = u * grid;
      const col = Math.floor(gx);
      const fx = gx - col;
      const tileId = row * grid + col;
      const popped = popMask.has(tileId);
      const nBig = fbmTuanHoan(p1, u, v, 4, 3);
      const nMid = nhieuTuanHoan(p2, u, v, 16);
      const nFine = nhieuTuanHoan(p1, u, v, 48);
      const grit = (rng() - 0.5) * 14;
      const grout = fx < 0.044 || fx > 0.956 || fy < 0.044 || fy > 0.956;
      const bevel = Math.min(fx, 1 - fx, fy, 1 - fy);
      const tVar = (((tileId * 53) % 19) - 9) * 1.4;
      const moss = smoothstep(0.54, 0.78, fbmTuanHoan(p2, u + 0.37, v + 0.19, 8, 3));
      const streak = smoothstep(0.48, 0.80, fbmTuanHoan(p1, u, v * 0.25, 16, 2)) * 0.38;

      let r, g, b, hv, rv;
      if (popped) {
        // Viên gạch đã bong lộ lớp vữa xi măng xám sần có rãnh bay răng cưa!
        const trowel = Math.sin((u * 38 + v * 14) * Math.PI * 2) * 0.5 + 0.5;
        const rimShade = bevel < 0.085 ? 0.56 : 1.0;
        const base = (80 + (nMid - 0.5) * 26 + trowel * 14 + (nFine - 0.5) * 18 + grit) * rimShade;
        r = lerp(base, 50, moss * 0.46);
        g = lerp(base + 2, 58, moss * 0.46);
        b = lerp(base - 2, 44, moss * 0.46);
        hv = 0.20 + trowel * 0.14 + (nFine - 0.5) * 0.14 + (bevel < 0.06 ? -0.06 : 0);
        rv = 246 + (nFine - 0.5) * 8;
      } else if (grout) {
        r = lerp(groutRGB[0] + (nFine - 0.5) * 14, 38, moss * 0.58);
        g = lerp(groutRGB[1] + (nFine - 0.5) * 14, 50, moss * 0.58);
        b = lerp(groutRGB[2] + (nFine - 0.5) * 12, 34, moss * 0.58);
        hv = 0.36 + (nFine - 0.5) * 0.12;
        rv = 244;
      } else {
        const edgeWear = smoothstep(0.044, 0.115, bevel);
        const craze = Math.abs(Math.sin((u * 19 + nBig * 1.4) * Math.PI) * Math.cos((v * 17 - nMid * 1.3) * Math.PI));
        const crack = craze < 0.032 ? 0.18 : 0;
        const shade = (0.86 + (nBig - 0.5) * 0.22 + (nMid - 0.5) * 0.14) * lerp(0.72, 1.0, edgeWear);
        r = tileRGB[0] * shade + tVar + grit * 0.4 - crack * 26;
        g = tileRGB[1] * shade + tVar + grit * 0.4 - crack * 24;
        b = tileRGB[2] * shade + tVar * 0.8 + grit * 0.4 - crack * 22;
        r = lerp(r, 32, streak + crack * 0.32);
        g = lerp(g, 36, streak + crack * 0.32);
        b = lerp(b, 30, streak + crack * 0.32);
        if (moss > 0.34 && bevel < 0.18) {
          r = lerp(r, 42, moss * 0.48);
          g = lerp(g, 56, moss * 0.48);
          b = lerp(b, 34, moss * 0.48);
        }
        hv = 0.74 + edgeWear * 0.12 + (nMid - 0.5) * 0.04 - crack * 0.22;
        rv = 174 + (1 - edgeWear) * 42 + streak * 40 + crack * 36 + (nBig - 0.5) * 18;
      }

      const idx = (y * N + x) * 4;
      alb[idx] = clamp(r, 16, 198);
      alb[idx + 1] = clamp(g, 16, 198);
      alb[idx + 2] = clamp(b, 16, 190);
      alb[idx + 3] = 255;
      const rvc = clamp(rv, 158, 254);
      rgh[idx] = rgh[idx + 1] = rgh[idx + 2] = rvc;
      rgh[idx + 3] = 255;
      hgt[y * N + x] = clamp(hv, 0, 1);
    }
  }
  return { alb, rgh, hgt };
}

function layVatLieuKienTruc() {
  if (KHO.vatLieu) return KHO.vatLieu;
  const cAlb = taoCanvas(ATLAS_W, ATLAS_H);
  const cNorm = taoCanvas(ATLAS_W, ATLAS_H);
  const cRgh = taoCanvas(ATLAS_W, ATLAS_H);
  const ctxA = cAlb.getContext('2d');
  const ctxN = cNorm.getContext('2d');
  const ctxR = cRgh.getContext('2d');
  const imgA = ctxA.createImageData(ATLAS_W, ATLAS_H);
  const imgN = ctxN.createImageData(ATLAS_W, ATLAS_H);
  const imgR = ctxR.createImageData(ATLAS_W, ATLAS_H);
  // Khởi tạo màu xám đá trung tính phòng xa mipmap cực đại
  for (let i = 0; i < imgA.data.length; i += 4) {
    imgA.data[i] = 92; imgA.data[i + 1] = 94; imgA.data[i + 2] = 90; imgA.data[i + 3] = 255;
    imgN.data[i] = 128; imgN.data[i + 1] = 128; imgN.data[i + 2] = 255; imgN.data[i + 3] = 255;
    imgR.data[i] = 236; imgR.data[i + 1] = 236; imgR.data[i + 2] = 236; imgR.data[i + 3] = 255;
  }

  const N = CELL_CORE;
  const p1 = taoBangPerm(101);
  const p2 = taoBangPerm(211);
  const p3 = taoBangPerm(307);
  const p4 = taoBangPerm(431);
  const rng = taoRng(409);

  const alloc = () => ({
    alb: new Uint8ClampedArray(N * N * 4),
    rgh: new Uint8ClampedArray(N * N * 4),
    hgt: new Float32Array(N * N),
  });

  const commit = (cellIdx, buf, nStrength) => {
    ghiOCell(imgA.data, ATLAS_W, cellIdx, buf.alb);
    ghiOCell(imgR.data, ATLAS_W, cellIdx, buf.rgh);
    ghiNormalCell(imgN.data, ATLAS_W, cellIdx, buf.hgt, nStrength);
  };

  // --- 0. VOI: Vôi trắng ố mốc đen (kiểu 0, hạ sáng để ngang độ cũ 5 kiểu kia!) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 4, 3);
        const nMid = nhieuTuanHoan(p2, u, v, 14);
        const nFine = nhieuTuanHoan(p3, u, v, 42);
        const streakCol = fbmTuanHoan(p2, u, v * 0.22, 18, 3);
        const moldStreak = smoothstep(0.40, 0.72, streakCol) * (0.50 + 0.50 * nBig);
        const moldPatch = smoothstep(0.54, 0.76, fbmTuanHoan(p3, u + 0.21, v + 0.52, 8, 3));
        const flake = smoothstep(0.70, 0.84, fbmTuanHoan(p1, u + 0.61, v + 0.31, 6, 3));
        const grit = (rng() - 0.5) * 14;

        // Trắng vôi cổ ngả xám lạnh ố mốc đen đậm hơn (tránh sáng chói/vàng kem)
        let r = 136 + (nBig - 0.5) * 26 + (nMid - 0.5) * 18 + grit;
        let g = 138 + (nBig - 0.5) * 24 + (nMid - 0.5) * 18 + grit;
        let b = 132 + (nBig - 0.5) * 22 + (nMid - 0.5) * 16 + grit;

        if (flake > 0.02) {
          r = lerp(r, 86 + (nFine - 0.5) * 22, flake * 0.80);
          g = lerp(g, 88 + (nFine - 0.5) * 20, flake * 0.80);
          b = lerp(b, 84 + (nFine - 0.5) * 18, flake * 0.80);
        }

        const mold = clamp(moldStreak * 0.72 + moldPatch * 0.42, 0, 0.88);
        r = lerp(r, 26 + nFine * 12, mold * 0.80);
        g = lerp(g, 31 + nFine * 14, mold * 0.80);
        b = lerp(b, 27 + nFine * 12, mold * 0.80);

        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(r, 18, 178);
        buf.alb[idx + 1] = clamp(g, 20, 180);
        buf.alb[idx + 2] = clamp(b, 18, 174);
        buf.alb[idx + 3] = 255;
        const rv = clamp(242 + flake * 10 + (nFine - 0.5) * 10, 224, 254);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.62 + (nMid - 0.5) * 0.14 + (nFine - 0.5) * 0.10 - flake * 0.34, 0, 1);
      }
    }
    commit(CELL.VOI, buf, 3.8);
  }

  // --- 1. NGOI: Ngói âm dương đất nung cũ sẫm rêu mốc (trầm lại, hết cam tươi!) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 5, 3);
        const nMid = nhieuTuanHoan(p2, u, v, 16);
        const nFine = nhieuTuanHoan(p3, u, v, 48);
        const grit = (rng() - 0.5) * 14;
        const courseY = (v * 6) % 1;
        const lap = courseY < 0.10 ? (1 - courseY / 0.10) : 0;
        const moss = smoothstep(0.50, 0.74, fbmTuanHoan(p2, u + 0.44, v + 0.12, 8, 3));
        const soot = smoothstep(0.40, 0.72, fbmTuanHoan(p1, u, v * 0.5, 12, 2)) * 0.58;

        let r = 98 + (nBig - 0.5) * 26 + (nMid - 0.5) * 16 + grit - lap * 28;
        let g = 60 + (nBig - 0.5) * 18 + (nMid - 0.5) * 12 + grit * 0.7 - lap * 18;
        let b = 48 + (nBig - 0.5) * 14 + (nMid - 0.5) * 10 + grit * 0.5 - lap * 14;

        r = lerp(r, 34, soot * 0.72);
        g = lerp(g, 33, soot * 0.72);
        b = lerp(b, 30, soot * 0.72);

        if (moss > 0.05) {
          r = lerp(r, 42, moss * 0.68);
          g = lerp(g, 58, moss * 0.68);
          b = lerp(b, 34, moss * 0.68);
        }

        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(r, 18, 150);
        buf.alb[idx + 1] = clamp(g, 16, 110);
        buf.alb[idx + 2] = clamp(b, 14, 96);
        buf.alb[idx + 3] = 255;
        const rv = clamp(240 + moss * 12 + (nFine - 0.5) * 12, 220, 254);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.55 + (nMid - 0.5) * 0.14 + (nFine - 0.5) * 0.08 - lap * 0.34, 0, 1);
      }
    }
    commit(CELL.NGOI, buf, 4.0);
  }

  // --- 2. GACH_DO: Gạch đỏ rêu xây sole (kiểu 2, trầm màu rêu phong) ---
  {
    const buf = alloc();
    const rows = 8;
    const cols = 3;
    for (let y = 0; y < N; y++) {
      const v = y / N;
      const ry = v * rows;
      const row = Math.floor(ry);
      const fy = ry - row;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const rx = u * cols + (row % 2 === 1 ? 0.5 : 0);
        const col = Math.floor(rx) % cols;
        const fx = rx - Math.floor(rx);
        const id = row * 7 + col * 13;
        const bVar = ((id * 31) % 21) - 10;
        const mortar = fx < 0.055 || fx > 0.945 || fy < 0.09 || fy > 0.91;
        const nMid = nhieuTuanHoan(p2, u, v, 14);
        const nFine = nhieuTuanHoan(p3, u, v, 44);
        const moss = smoothstep(0.46, 0.74, fbmTuanHoan(p2, u + 0.18, v + 0.43, 8, 3));
        const grit = (rng() - 0.5) * 16;

        let r, g, b, hv;
        if (mortar) {
          r = lerp(74 + (nFine - 0.5) * 16, 38, moss * 0.68);
          g = lerp(74 + (nFine - 0.5) * 14, 52, moss * 0.68);
          b = lerp(66 + (nFine - 0.5) * 12, 32, moss * 0.68);
          hv = 0.24 + (nFine - 0.5) * 0.14;
        } else {
          const edge = Math.min(fx, 1 - fx, fy * 0.8, (1 - fy) * 0.8);
          const chip = smoothstep(0.05, 0.14, edge);
          r = (110 + bVar + (nMid - 0.5) * 24 + grit) * lerp(0.76, 1.0, chip);
          g = (62 + bVar * 0.5 + (nMid - 0.5) * 16 + grit * 0.6) * lerp(0.76, 1.0, chip);
          b = (48 + bVar * 0.4 + (nMid - 0.5) * 14 + grit * 0.5) * lerp(0.76, 1.0, chip);
          if (moss > 0.30) {
            const mAmt = moss * lerp(0.76, 0.32, chip);
            r = lerp(r, 40, mAmt);
            g = lerp(g, 56, mAmt);
            b = lerp(b, 32, mAmt);
          }
          hv = 0.68 + chip * 0.14 + (nMid - 0.5) * 0.10 + (nFine - 0.5) * 0.08;
        }
        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(r, 18, 152);
        buf.alb[idx + 1] = clamp(g, 16, 112);
        buf.alb[idx + 2] = clamp(b, 14, 96);
        buf.alb[idx + 3] = 255;
        const rv = clamp(240 + (nFine - 0.5) * 12, 224, 254);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(hv, 0, 1);
      }
    }
    commit(CELL.GACH_DO, buf, 4.4);
  }

  // --- 3 & 4. GACH_MEN_XANH & GACH_MEN_NAU (có viên bong lộ xi măng, nâng nhẹ độ sáng cho đều 6 kiểu) ---
  commit(CELL.GACH_MEN_XANH, taoO_GachMen({
    popMask: new Set([2, 5, 13]),
    tileRGB: [78, 108, 86],
    groutRGB: [48, 52, 46],
    p1, p2, rng,
  }), 4.0);

  commit(CELL.GACH_MEN_NAU, taoO_GachMen({
    popMask: new Set([1, 6, 11]),
    tileRGB: [112, 82, 62],
    groutRGB: [50, 46, 40],
    p1, p2, rng,
  }), 4.0);

  // --- 5. DA_ONG: Đá ong lỗ nhỏ li ti rỗ tổ ong nâu xám đỏ đặc trưng (kiểu 4) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 5, 3);
        const nP1 = nhieuTuanHoan(p2, u, v, 24);
        const nP2 = nhieuTuanHoan(p3, u + 0.37, v + 0.19, 44);
        const nP3 = nhieuTuanHoan(p4, u + 0.13, v + 0.61, 72);
        const nFine = nhieuTuanHoan(p4, u, v, 88);
        // Lỗ xốp đá ong mịn sắc cạnh (không loang đốm to như ngụy trang!)
        const poreA = smoothstep(0.64, 0.72, nP1) * 0.55;
        const poreB = smoothstep(0.60, 0.69, nP2) * 0.72;
        const poreC = smoothstep(0.62, 0.70, nP3) * 0.45;
        const pore = clamp(Math.max(poreA, poreB, poreC * 0.9) + (poreA * poreB) * 0.4, 0, 1);
        const moss = smoothstep(0.56, 0.78, fbmTuanHoan(p2, u + 0.25, v + 0.55, 8, 3));
        const grit = (rng() - 0.5) * 20;

        // Nâu đất sắt xỉn cũ kỹ (bớt cam gắt, nâng nhẹ độ sáng cho cân bằng 6 kiểu!)
        let r = 118 + (nBig - 0.5) * 26 + (nFine - 0.5) * 20 + grit;
        let g = 82 + (nBig - 0.5) * 20 + (nFine - 0.5) * 16 + grit * 0.75;
        let b = 62 + (nBig - 0.5) * 16 + (nFine - 0.5) * 12 + grit * 0.6;

        r = lerp(r, 28, pore * 0.74);
        g = lerp(g, 22, pore * 0.74);
        b = lerp(b, 18, pore * 0.74);

        if (moss > 0.12) {
          const m = moss * (0.30 + pore * 0.45);
          r = lerp(r, 40, m * 0.62);
          g = lerp(g, 52, m * 0.62);
          b = lerp(b, 32, m * 0.62);
        }

        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(r, 18, 152);
        buf.alb[idx + 1] = clamp(g, 16, 118);
        buf.alb[idx + 2] = clamp(b, 14, 96);
        buf.alb[idx + 3] = 255;
        const rv = clamp(244 + pore * 10, 232, 254);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.76 - pore * 0.58 + (nBig - 0.5) * 0.12 + (nFine - 0.5) * 0.10, 0, 1);
      }
    }
    commit(CELL.DA_ONG, buf, 5.2);
  }

  // --- 6. DA_MAI: Đá mài terrazzo cũ lấm tấm hạt đá nhỏ (kiểu 5) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 4, 3);
        const nMid = nhieuTuanHoan(p2, u, v, 14);
        const streak = smoothstep(0.56, 0.86, fbmTuanHoan(p2, u, v * 0.35, 12, 2)) * 0.16;
        const grit = (rng() - 0.5) * 14;
        let r = 128 + (nBig - 0.5) * 24 + (nMid - 0.5) * 16 + grit;
        let g = 130 + (nBig - 0.5) * 24 + (nMid - 0.5) * 16 + grit;
        let b = 124 + (nBig - 0.5) * 22 + (nMid - 0.5) * 14 + grit;
        r = lerp(r, 34, streak * 0.68);
        g = lerp(g, 38, streak * 0.68);
        b = lerp(b, 32, streak * 0.68);
        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(r, 24, 185);
        buf.alb[idx + 1] = clamp(g, 24, 188);
        buf.alb[idx + 2] = clamp(b, 22, 180);
        buf.alb[idx + 3] = 255;
        const rv = clamp(210 + streak * 32 + (nMid - 0.5) * 16, 192, 248); // đá mài cũ hơi lì, không bóng!
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.54 + (nMid - 0.5) * 0.10, 0, 1);
      }
    }
    // Rải hạt đá dăm terrazzo đen / trắng ngà / nâu xám
    const tmpC = taoCanvas(N, N);
    const tCtx = tmpC.getContext('2d');
    const tImg = tCtx.createImageData(N, N);
    tImg.data.set(buf.alb);
    tCtx.putImageData(tImg, 0, 0);
    const tr = taoRng(661);
    for (let i = 0; i < 900; i++) {
      const cx = tr() * N;
      const cy = tr() * N;
      const rad = 1.0 + tr() * 2.1;
      const pick = tr();
      tCtx.fillStyle = pick < 0.44 ? 'rgba(30,32,33,0.82)' : pick < 0.80 ? 'rgba(176,174,162,0.78)' : 'rgba(108,94,78,0.70)';
      tCtx.beginPath();
      const verts = 4 + Math.floor(tr() * 2);
      for (let k = 0; k < verts; k++) {
        const a = (k / verts) * Math.PI * 2 + tr() * 0.4;
        const rr = rad * (0.6 + tr() * 0.5);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (k === 0) tCtx.moveTo(px, py);
        else tCtx.lineTo(px, py);
      }
      tCtx.closePath();
      tCtx.fill();
    }
    buf.alb.set(tCtx.getImageData(0, 0, N, N).data);
    commit(CELL.DA_MAI, buf, 2.2);
  }

  // --- 7. DA_XANH: Đá xanh cổ (kế thừa chất đá cũ, rêu & địa y nhẹ) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 4, 3);
        const nMid = nhieuTuanHoan(p2, u, v, 14);
        const nFine = nhieuTuanHoan(p3, u, v, 42);
        const pit = smoothstep(0.66, 0.85, nhieuTuanHoan(p3, u + 0.31, v + 0.17, 22));
        const streak = smoothstep(0.48, 0.78, fbmTuanHoan(p2, u, v * 0.25, 16, 2)) * 0.42;
        const moss = smoothstep(0.60, 0.78, fbmTuanHoan(p2, u + 0.48, v + 0.29, 8, 3)) * 0.52;
        const speck = (rng() - 0.5) * 16;
        const mica = rng() > 0.965 ? -20 : rng() < 0.03 ? 14 : 0;

        let r = 114 + (nBig - 0.5) * 38 + (nMid - 0.5) * 24 + speck + mica - pit * 22;
        let g = 120 + (nBig - 0.5) * 38 + (nMid - 0.5) * 24 + speck + mica - pit * 22;
        let b = 118 + (nBig - 0.5) * 36 + (nMid - 0.5) * 22 + speck + mica - pit * 20;
        r = lerp(r, 28, streak); g = lerp(g, 32, streak); b = lerp(b, 30, streak);
        r = lerp(r, 48, moss * 0.75); g = lerp(g, 66, moss * 0.75); b = lerp(b, 40, moss * 0.75);

        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(r, 18, 198);
        buf.alb[idx + 1] = clamp(g, 20, 202);
        buf.alb[idx + 2] = clamp(b, 20, 198);
        buf.alb[idx + 3] = 255;
        const rv = clamp(232 + pit * 14 + moss * 16 - streak * 26, 202, 254);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.56 + (nBig - 0.5) * 0.22 + (nMid - 0.5) * 0.18 + (nFine - 0.5) * 0.10 - pit * 0.26, 0, 1);
      }
    }
    commit(CELL.DA_XANH, buf, 4.2);
  }

  // --- 8. DA_DEN: Bia đá đen mờ (kiểu 3, KHÔNG bóng nhựa!) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 5, 3);
        const nFine = nhieuTuanHoan(p3, u, v, 48);
        const grit = (rng() - 0.5) * 8;
        const fleck = rng() > 0.965 ? 14 : 0;
        const base = 24 + (nBig - 0.5) * 10 + (nFine - 0.5) * 8 + grit + fleck;
        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(base, 14, 56);
        buf.alb[idx + 1] = clamp(base + 1, 16, 58);
        buf.alb[idx + 2] = clamp(base + 3, 18, 62);
        buf.alb[idx + 3] = 255;
        const rv = clamp(222 + (nBig - 0.5) * 18 + (nFine - 0.5) * 12, 206, 244);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.5 + (nFine - 0.5) * 0.14 + (nBig - 0.5) * 0.08, 0, 1);
      }
    }
    commit(CELL.DA_DEN, buf, 1.6);
  }

  // --- 9. SANH: Sành / gốm cũ (tô màu đỉnh thành nâu sành, xi măng, men ngà) ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const ring = Math.sin(v * Math.PI * 2 * 22 + fbmTuanHoan(p1, u, v, 4, 2) * 1.4) * 0.5 + 0.5;
        const nMid = nhieuTuanHoan(p2, u, v, 14);
        const grit = (rng() - 0.5) * 12;
        const base = 178 + (ring - 0.5) * 16 + (nMid - 0.5) * 22 + grit;
        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(base, 120, 224);
        buf.alb[idx + 1] = clamp(base - 2, 118, 222);
        buf.alb[idx + 2] = clamp(base - 8, 112, 214);
        buf.alb[idx + 3] = 255;
        const rv = clamp(202 + (nMid - 0.5) * 26, 178, 236);
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = rv;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.5 + (ring - 0.5) * 0.16 + (nMid - 0.5) * 0.12, 0, 1);
      }
    }
    commit(CELL.SANH, buf, 2.2);
  }

  // --- 10. XI_MANG: Xi măng sần thô ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 5, 3);
        const nFine = nhieuTuanHoan(p3, u, v, 44);
        const grit = (rng() - 0.5) * 22;
        const base = 104 + (nBig - 0.5) * 30 + (nFine - 0.5) * 22 + grit;
        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(base, 44, 168);
        buf.alb[idx + 1] = clamp(base + 1, 46, 170);
        buf.alb[idx + 2] = clamp(base - 2, 42, 165);
        buf.alb[idx + 3] = 255;
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = 244;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.5 + (nBig - 0.5) * 0.24 + (nFine - 0.5) * 0.20, 0, 1);
      }
    }
    commit(CELL.XI_MANG, buf, 3.6);
  }

  // --- 11. TRO_VOI: Mặt bia sáng nhẵn hơn để khắc chữ tương phản đọc rõ 2,4 m ---
  {
    const buf = alloc();
    for (let y = 0; y < N; y++) {
      const v = y / N;
      for (let x = 0; x < N; x++) {
        const u = x / N;
        const nBig = fbmTuanHoan(p1, u, v, 4, 3);
        const nMid = nhieuTuanHoan(p2, u, v, 14);
        const grit = (rng() - 0.5) * 10;
        const base = 148 + (nBig - 0.5) * 22 + (nMid - 0.5) * 14 + grit;
        const idx = (y * N + x) * 4;
        buf.alb[idx] = clamp(base, 96, 194);
        buf.alb[idx + 1] = clamp(base + 1, 98, 196);
        buf.alb[idx + 2] = clamp(base - 4, 92, 188);
        buf.alb[idx + 3] = 255;
        buf.rgh[idx] = buf.rgh[idx + 1] = buf.rgh[idx + 2] = 236;
        buf.rgh[idx + 3] = 255;
        buf.hgt[y * N + x] = clamp(0.52 + (nMid - 0.5) * 0.10, 0, 1);
      }
    }
    commit(CELL.TRO_VOI, buf, 1.8);
  }

  ctxA.putImageData(imgA, 0, 0);
  ctxN.putImageData(imgN, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: taoTexture(cAlb, { srgb: true }),
    normalMap: taoTexture(cNorm, { srgb: false }),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: taoTexture(cRgh, { srgb: false }),
    roughness: 1.0,
    metalness: 0.0,
    vertexColors: true,
  });
  mat.userData.loai = 'da';
  KHO.vatLieu = mat;

  // Đóng dấu ảnh bề mặt thật vào các ô Atlas (chưa tải xong/hỏng thì giữ màu cũ, không lỗi)
  taiAnhMo('voi_trang.jpg', (tex) => {
    if (!tex.image) return;
    dongDauAnhVaoAtlas(tex.image, imgA, imgN, ctxA, ctxN, mat, CELL.VOI, {
      gain: 0.94, sat: 0.95, normalStrength: 2.6,
    });
  });
  taiAnhMo('ngoi.jpg', (tex) => {
    if (!tex.image) return;
    dongDauAnhVaoAtlas(tex.image, imgA, imgN, ctxA, ctxN, mat, CELL.NGOI, {
      gain: 0.86, sat: 0.94, normalStrength: 3.0,
    });
  });
  taiAnhMo('gach.jpg', (tex) => {
    if (!tex.image) return;
    dongDauAnhVaoAtlas(tex.image, imgA, imgN, ctxA, ctxN, mat, CELL.GACH_DO, {
      gain: 0.92, sat: 1.04, normalStrength: 3.0,
    });
  });
  taiAnhMo('da.jpg', (tex) => {
    if (!tex.image) return;
    dongDauAnhVaoAtlas(tex.image, imgA, imgN, ctxA, ctxN, mat, CELL.DA_XANH, {
      gain: 0.96, sat: 0.96, normalStrength: 2.6,
    });
    dongDauAnhVaoAtlas(tex.image, imgA, imgN, ctxA, ctxN, mat, CELL.XI_MANG, {
      gain: 0.82, sat: 0.55, normalStrength: 2.4,
    });
    dongDauAnhVaoAtlas(tex.image, imgA, imgN, ctxA, ctxN, mat, CELL.TRO_VOI, {
      gain: 1.18, sat: 0.35, soften: 0.42, normalStrength: 1.1,
    });
  });

  return KHO.vatLieu;
}

function layVatLieuDat() {
  if (KHO.dat) return KHO.dat;
  const sz = 512;
  const cAlb = taoCanvas(sz, sz);
  const ctxA = cAlb.getContext('2d');
  const imgA = ctxA.createImageData(sz, sz);
  const hData = new Float32Array(sz * sz);

  const p1 = taoBangPerm(701);
  const p2 = taoBangPerm(739);
  const rng = taoRng(773);

  // Nền xám ấm trung tính sáng vừa để vertexColors tô đất sét nâu đỏ, đất mùn, rêu, cỏ úa, chân nhang đỏ, hoa héo
  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const n1 = fbmTuanHoan(p1, u, v, 6, 3);
      const n2 = fbmTuanHoan(p2, u, v, 18, 2);
      const grit = (rng() - 0.5) * 30;
      const pebble = rng() > 0.985 ? 40 : rng() < 0.03 ? -28 : 0;

      const base = 176 + (n1 - 0.5) * 48 + (n2 - 0.5) * 36 + grit + pebble;
      const idx = (y * sz + x) * 4;
      imgA.data[idx] = clamp(base, 56, 232);
      imgA.data[idx + 1] = clamp(base * 0.99, 54, 230);
      imgA.data[idx + 2] = clamp(base * 0.97, 52, 226);
      imgA.data[idx + 3] = 255;

      hData[y * sz + x] = clamp(
        0.5 + (n1 - 0.5) * 0.44 + (n2 - 0.5) * 0.36 + (pebble > 0 ? 0.25 : pebble < 0 ? -0.18 : 0),
        0, 1
      );
    }
  }
  ctxA.putImageData(imgA, 0, 0);

  ctxA.strokeStyle = 'rgba(72, 60, 48, 0.32)';
  for (let i = 0; i < 65; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const ang = rng() * Math.PI * 2;
    const len = 5 + rng() * 14;
    ctxA.lineWidth = 0.8 + rng() * 1.2;
    ctxA.beginPath();
    ctxA.moveTo(sx, sy);
    ctxA.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctxA.stroke();
  }

  const cNorm = heightSangNormalCanvas(hData, sz, sz, 3.6);
  const mat = new THREE.MeshStandardMaterial({
    map: taoTexture(cAlb, { repeat: true, srgb: true }),
    normalMap: taoTexture(cNorm, { repeat: true, srgb: false }),
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.99,
    metalness: 0.0,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  mat.userData.loai = 'dat';
  KHO.dat = mat;

  taiAnhMo('dat.jpg', (tex) => {
    if (!tex.image) return;
    const bsz = 512;
    const bc = taoCanvas(bsz, bsz);
    const bctx = bc.getContext('2d');
    bctx.drawImage(tex.image, 0, 0, bsz, bsz);
    const id = bctx.getImageData(0, 0, bsz, bsz);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = clamp(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2], 0, 255);
      d[i] = d[i + 1] = d[i + 2] = l;
      d[i + 3] = 255;
    }
    bctx.putImageData(id, 0, 0);
    const btex = new THREE.CanvasTexture(bc);
    btex.colorSpace = THREE.NoColorSpace;
    btex.wrapS = THREE.RepeatWrapping;
    btex.wrapT = THREE.RepeatWrapping;
    btex.anisotropy = 4;
    btex.needsUpdate = true;

    mat.map = tex;
    mat.normalMap = null;
    mat.bumpMap = btex;
    mat.bumpScale = 0.038;
    mat.color.setRGB(1.16, 1.16, 1.16);
    mat.needsUpdate = true;
  });

  return KHO.dat;
}

function layVatLieuGo() {
  if (KHO.go) return KHO.go;
  const sz = 512;
  const cAlb = taoCanvas(sz, sz);
  const ctxA = cAlb.getContext('2d');
  const imgA = ctxA.createImageData(sz, sz);
  const hData = new Float32Array(sz * sz);
  const p1 = taoBangPerm(809);
  const rng = taoRng(827);

  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    const plank = Math.floor(v * 4);
    const py = (v * 4) % 1;
    const seam = py < 0.018 || py > 0.982 ? 1 : 0;
    const shift = ((plank * 37) % 14) - 7;
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const warp = fbmTuanHoan(p1, u, v, 4, 3) * 0.14;
      const grain = Math.sin((v * 52 + warp * 16) * Math.PI * 2) * 0.5 + 0.5;
      const damp = smoothstep(0.42, 0.82, fbmTuanHoan(p1, u + 0.27, v + 0.61, 6, 3));
      const fine = (rng() - 0.5) * 14;
      let r = (74 + shift + grain * 18 + fine) * (1 - seam * 0.68);
      let g = (55 + shift * 0.8 + grain * 14 + fine * 0.8) * (1 - seam * 0.68);
      let b = (40 + shift * 0.6 + grain * 10 + fine * 0.6) * (1 - seam * 0.68);
      r = lerp(r, 30, damp * 0.58);
      g = lerp(g, 28, damp * 0.58);
      b = lerp(b, 22, damp * 0.58);
      const idx = (y * sz + x) * 4;
      imgA.data[idx] = clamp(r, 14, 132);
      imgA.data[idx + 1] = clamp(g, 12, 110);
      imgA.data[idx + 2] = clamp(b, 10, 90);
      imgA.data[idx + 3] = 255;
      hData[y * sz + x] = clamp(0.55 + grain * 0.18 - seam * 0.42 - damp * 0.10, 0, 1);
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  const cNorm = heightSangNormalCanvas(hData, sz, sz, 2.8);
  const mat = new THREE.MeshStandardMaterial({
    map: taoTexture(cAlb, { repeat: true, srgb: true }),
    normalMap: taoTexture(cNorm, { repeat: true, srgb: false }),
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.94,
    metalness: 0.02,
  });
  mat.userData.loai = 'go';
  KHO.go = mat;
  return KHO.go;
}

function layVatLieuSat() {
  if (KHO.sat) return KHO.sat;
  const sz = 256;
  const cAlb = taoCanvas(sz, sz);
  const cR = taoCanvas(sz, sz);
  const ctxA = cAlb.getContext('2d');
  const ctxR = cR.getContext('2d');
  const imgA = ctxA.createImageData(sz, sz);
  const imgR = ctxR.createImageData(sz, sz);
  const hData = new Float32Array(sz * sz);
  const p1 = taoBangPerm(907);
  const rng = taoRng(941);

  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const n = fbmTuanHoan(p1, u, v, 8, 3);
      const rust = smoothstep(0.50, 0.80, fbmTuanHoan(p1, u + 0.35, v + 0.18, 12, 3));
      const grit = (rng() - 0.5) * 12;
      const r = lerp(42 + n * 18, 86 + n * 24, rust) + grit;
      const g = lerp(44 + n * 16, 52 + n * 16, rust) + grit * 0.7;
      const b = lerp(48 + n * 16, 38 + n * 10, rust) + grit * 0.5;
      const idx = (y * sz + x) * 4;
      imgA.data[idx] = clamp(r, 16, 134);
      imgA.data[idx + 1] = clamp(g, 16, 102);
      imgA.data[idx + 2] = clamp(b, 16, 94);
      imgA.data[idx + 3] = 255;
      const rv = clamp(160 + rust * 84 + (n - 0.5) * 24, 142, 248);
      imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = rv;
      imgR.data[idx + 3] = 255;
      hData[y * sz + x] = clamp(0.5 + (n - 0.5) * 0.25 + rust * 0.20, 0, 1);
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  const cNorm = heightSangNormalCanvas(hData, sz, sz, 2.2);
  const mat = new THREE.MeshStandardMaterial({
    map: taoTexture(cAlb, { repeat: true, srgb: true }),
    normalMap: taoTexture(cNorm, { repeat: true, srgb: false }),
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: taoTexture(cR, { repeat: true, srgb: false }),
    roughness: 1.0,
    metalness: 0.52,
  });
  mat.userData.loai = 'sat';
  KHO.sat = mat;
  return KHO.sat;
}

// ---------------------------------------------------------------------------
// 5. Canvas chữ khắc lõm tiếng Việt (≤ 512x512, hỗ trợ chữ sáng trên bia đen!)
// ---------------------------------------------------------------------------
function taoVatLieuChu({
  chu = [],
  so = '',
  seed = 1,
  panelW = 0.46,
  panelH = 0.48,
  archTop = false,
  lightText = false,
}) {
  const maxDim = 512;
  let w, h;
  if (panelW >= panelH) {
    w = maxDim;
    h = Math.max(256, Math.round((maxDim * panelH) / panelW / 4) * 4);
  } else {
    h = maxDim;
    w = Math.max(256, Math.round((maxDim * panelW) / panelH / 4) * 4);
  }

  const cMap = taoCanvas(w, h);
  const cBump = taoCanvas(w, h);
  const ctx = cMap.getContext('2d');
  const btx = cBump.getContext('2d');
  const rng = taoRng(seed + 4243);

  ctx.clearRect(0, 0, w, h);
  btx.fillStyle = '#e0e0e0';
  btx.fillRect(0, 0, w, h);

  if (!lightText) {
    const gEdge = ctx.createLinearGradient(0, h * 0.86, 0, h);
    gEdge.addColorStop(0, 'rgba(30, 44, 24, 0)');
    gEdge.addColorStop(1, 'rgba(30, 44, 24, 0.24)');
    ctx.fillStyle = gEdge;
    ctx.fillRect(0, h * 0.86, w, h * 0.14);
  }

  const padX = Math.round(w * 0.05);
  const padY = Math.round(h * 0.048);
  const fw = w - padX * 2;
  const fh = h - padY * 2;

  // Khung chỉ hình học Việt Nam (góc cắt vát / vòm mềm, tuyệt đối KHÔNG chữ Hán / biểu tượng tôn giáo!)
  const traceFrame = (target, inset) => {
    const x = padX + inset;
    const y = padY + inset;
    const iw = fw - inset * 2;
    const ih = fh - inset * 2;
    target.beginPath();
    if (archTop) {
      const rx = iw / 2;
      const archY = y + Math.min(iw * 0.34, ih * 0.25);
      target.moveTo(x, y + ih - 10);
      target.lineTo(x, archY);
      target.quadraticCurveTo(x, y, x + rx, y);
      target.quadraticCurveTo(x + iw, y, x + iw, archY);
      target.lineTo(x + iw, y + ih - 10);
      target.lineTo(x + iw - 10, y + ih);
      target.lineTo(x + 10, y + ih);
      target.closePath();
    } else {
      const cut = 12;
      target.moveTo(x + cut, y);
      target.lineTo(x + iw - cut, y);
      target.lineTo(x + iw, y + cut);
      target.lineTo(x + iw, y + ih - cut);
      target.lineTo(x + iw - cut, y + ih);
      target.lineTo(x + cut, y + ih);
      target.lineTo(x, y + ih - cut);
      target.lineTo(x, y + cut);
      target.closePath();
    }
  };

  if (lightText) {
    ctx.strokeStyle = 'rgba(202, 206, 194, 0.52)';
    ctx.lineWidth = 3.0;
    traceFrame(ctx, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(182, 188, 176, 0.34)';
    ctx.lineWidth = 1.5;
    traceFrame(ctx, 9);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 224, 212, 0.36)';
    ctx.lineWidth = 3;
    ctx.translate(1.5, 1.5);
    traceFrame(ctx, 0);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = 'rgba(20, 22, 19, 0.72)';
    ctx.lineWidth = 3.5;
    traceFrame(ctx, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(24, 26, 22, 0.44)';
    ctx.lineWidth = 1.6;
    traceFrame(ctx, 9);
    ctx.stroke();
  }

  btx.strokeStyle = '#1a1a1a';
  btx.lineWidth = 4.5;
  traceFrame(btx, 0);
  btx.stroke();
  btx.lineWidth = 2;
  traceFrame(btx, 9);
  btx.stroke();

  const lines = Array.isArray(chu)
    ? chu.map((s) => String(s).trim()).filter((s) => s.length > 0)
    : [];
  const soStr = so === undefined || so === null ? '' : String(so).trim();

  const fontFamily = 'R, sans-serif';
  const maxTextW = fw - 16;
  const areaTop = padY + (archTop ? Math.round(fh * 0.14) : Math.round(fh * 0.06));
  const areaBot = soStr ? padY + fh - Math.round(fh * 0.19) : padY + fh - Math.round(fh * 0.08);
  const areaH = Math.max(80, areaBot - areaTop);

  if (lines.length > 0) {
    const baseSizes = lines.map((line, idx) => {
      let sz = idx === 0 ? Math.round(Math.min(w, h) * 0.21) : Math.round(Math.min(w, h) * 0.175);
      if (lines.length >= 4 && idx > 0) sz = Math.round(sz * 0.85);
      ctx.font = `${idx === 0 ? '700' : '600'} ${sz}px ${fontFamily}`;
      const mw = ctx.measureText(line).width;
      if (mw > maxTextW) sz = Math.max(18, Math.floor((sz * maxTextW) / mw));
      return sz;
    });

    // Giãn dòng rộng hơn để dấu mũ/móc/nặng tiếng Việt không chạm nhau
    const lineHeights = baseSizes.map((s, idx) => s * (idx === 0 ? 1.44 : 1.28));
    const totalH = lineHeights.reduce((a, b) => a + b, 0);
    const scaleY = totalH > areaH ? areaH / totalH : 1;
    let curY = areaTop + (areaH - totalH * scaleY) / 2;

    lines.forEach((line, idx) => {
      const sz = Math.max(18, Math.floor(baseSizes[idx] * scaleY));
      const lh = lineHeights[idx] * scaleY;
      const font = `${idx === 0 ? '700' : '600'} ${sz}px ${fontFamily}`;
      const cy = curY + lh * 0.58;

      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (lightText) {
        // Bia đá đen mờ: chữ khắc màu ngà sáng ấm mờ cổ kính
        ctx.strokeStyle = 'rgba(8, 10, 10, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.strokeText(line, w / 2 - 0.8, cy - 0.8);
        ctx.fillStyle = 'rgba(222, 224, 212, 0.94)';
        ctx.fillText(line, w / 2, cy);
      } else {
        ctx.fillStyle = 'rgba(226, 230, 216, 0.50)';
        ctx.fillText(line, w / 2 + 1.5, cy + 1.8);
        ctx.strokeStyle = 'rgba(14, 16, 14, 0.44)';
        ctx.lineWidth = 3.2;
        ctx.strokeText(line, w / 2, cy);
        ctx.fillStyle = 'rgba(10, 12, 10, 0.96)';
        ctx.fillText(line, w / 2, cy);
      }

      btx.font = font;
      btx.textAlign = 'center';
      btx.textBaseline = 'middle';
      btx.fillStyle = '#080808';
      btx.fillText(line, w / 2, cy);

      if (idx === 0 && lines.length > 1) {
        const yRule = curY + lh * 0.96;
        const rw = Math.min(fw * 0.46, 150);
        if (lightText) {
          ctx.fillStyle = 'rgba(212, 216, 204, 0.62)';
          ctx.fillRect(w / 2 - rw / 2, yRule, rw, 2.2);
        } else {
          ctx.fillStyle = 'rgba(222, 226, 214, 0.36)';
          ctx.fillRect(w / 2 - rw / 2 + 1, yRule + 1.5, rw, 2.2);
          ctx.fillStyle = 'rgba(16, 18, 15, 0.78)';
          ctx.fillRect(w / 2 - rw / 2, yRule, rw, 2.4);
        }
        btx.fillStyle = '#181818';
        btx.fillRect(w / 2 - rw / 2, yRule, rw, 3);
      }
      curY += lh;
    });
  }

  if (soStr) {
    const sy = padY + fh - Math.round(fh * 0.09);
    const sFont = `600 ${Math.max(18, Math.round(Math.min(w, h) * 0.105))}px ${fontFamily}`;
    ctx.font = sFont;
    const tw = ctx.measureText(soStr).width;
    const bw = Math.max(58, tw + 26);
    const bh = Math.round(Math.min(w, h) * 0.118);

    if (lightText) {
      ctx.strokeStyle = 'rgba(202, 206, 194, 0.54)';
      ctx.lineWidth = 2.0;
      ctx.strokeRect(w / 2 - bw / 2, sy - bh / 2, bw, bh);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(218, 220, 208, 0.90)';
      ctx.fillText(soStr, w / 2, sy + 0.5);
    } else {
      ctx.strokeStyle = 'rgba(216, 220, 208, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w / 2 - bw / 2 + 1, sy - bh / 2 + 1, bw, bh);
      ctx.strokeStyle = 'rgba(18, 20, 17, 0.74)';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(w / 2 - bw / 2, sy - bh / 2, bw, bh);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 224, 212, 0.42)';
      ctx.fillText(soStr, w / 2 + 1.1, sy + 1.3);
      ctx.fillStyle = 'rgba(14, 16, 14, 0.94)';
      ctx.fillText(soStr, w / 2, sy + 0.5);
    }

    btx.strokeStyle = '#1c1c1c';
    btx.lineWidth = 2.5;
    btx.strokeRect(w / 2 - bw / 2, sy - bh / 2, bw, bh);
    btx.font = sFont;
    btx.textAlign = 'center';
    btx.textBaseline = 'middle';
    btx.fillStyle = '#121212';
    btx.fillText(soStr, w / 2, sy + 0.5);
  }

  // Phong hóa rất nhẹ (giữ nguyên độ rõ của dấu tiếng Việt)
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.06 + rng() * 0.16})`;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, 0.6 + rng() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  return new THREE.MeshStandardMaterial({
    map: taoTexture(cMap, { srgb: true }),
    bumpMap: taoTexture(cBump, { srgb: false }),
    bumpScale: lightText ? 0.016 : 0.022,
    roughness: lightText ? 0.92 : 0.96,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

// ---------------------------------------------------------------------------
// 6. Các chi tiết Việt Nam: Bát hương, chén nước, lọ hoa héo, búp sen, mái ngói âm dương
// ---------------------------------------------------------------------------
function taoBupSen(rBase = 0.056, h = 0.14) {
  const pts = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(rBase * 1.12, 0.008),
    new THREE.Vector2(rBase * 0.88, h * 0.18),
    new THREE.Vector2(rBase * 0.66, h * 0.28),
    new THREE.Vector2(rBase * 1.04, h * 0.50),
    new THREE.Vector2(rBase * 0.86, h * 0.72),
    new THREE.Vector2(rBase * 0.42, h * 0.89),
    new THREE.Vector2(0.002, h),
  ];
  const g = new THREE.LatheGeometry(pts, 7);
  return g;
}

// Bát hương sành hoặc xi măng + tro + chân nhang đỏ cụt + chén nước + lọ hoa héo
function taoDoCung({
  xBia = 0,
  zShelf = -0.44,
  yShelf = 0.26,
  rng,
  preferCement = false,
  sideVase = 1,
}) {
  const hardParts = [];
  const orgParts = [];

  const isCement = preferCement ? rng() < 0.72 : rng() < 0.34;
  const bowlCell = isCement ? CELL.XI_MANG : CELL.SANH;

  // --- Bát hương đặt chính giữa sát chân bia (nhận đúng geometry từ ganUVAtlas!) ---
  const bPts = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.048, 0),
    new THREE.Vector2(0.054, 0.016),
    new THREE.Vector2(0.046, 0.026),
    new THREE.Vector2(0.071, 0.056),
    new THREE.Vector2(0.062, 0.088),
    new THREE.Vector2(0.074, 0.101),
    new THREE.Vector2(0.069, 0.111),
    new THREE.Vector2(0.056, 0.108),
    new THREE.Vector2(0.053, 0.076),
    new THREE.Vector2(0.002, 0.074),
  ];
  const bowlRaw = new THREE.LatheGeometry(bPts, 11);
  bowlRaw.translate(xBia, yShelf, zShelf);
  const bowl = ganUVAtlas(bowlRaw, bowlCell, { lathe: true });
  datMauDinh(bowl, (x, y, z, nx, ny, nz, c) => {
    const yn = clamp((y - yShelf) / 0.111, 0, 1);
    const rimBand = smoothstep(0.78, 0.90, yn);
    if (isCement) {
      const m = lerp(0.56, 0.76, yn);
      c.setRGB(m * 0.96, m * 0.97, m * 0.92);
    } else {
      c.setRGB(
        lerp(0.32, 0.48, yn) + rimBand * 0.06,
        lerp(0.20, 0.29, yn) + rimBand * 0.04,
        lerp(0.14, 0.21, yn) + rimBand * 0.03
      );
    }
  });
  hardParts.push(bowl);

  // Tro hương trong bát
  const ash = new THREE.SphereGeometry(0.057, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.52);
  ash.scale(1, 0.36, 1);
  bienDangGeo(ash, (x, y, z) => [x, y + (rng() - 0.5) * 0.005, z]);
  ash.translate(xBia, yShelf + 0.082, zShelf);
  datMauDinh(ash, (x, y, z, nx, ny, nz, c) => {
    const v = 0.42 + (rng() - 0.5) * 0.14;
    c.setRGB(v, v * 0.95, v * 0.87);
  });
  orgParts.push(ash);

  // Chân nhang đỏ cụt (màu đỏ sẫm phong hóa, đầu cháy đen, nghiêng tự nhiên)
  const stickCount = 11 + Math.floor(rng() * 5);
  for (let i = 0; i < stickCount; i++) {
    const hStick = 0.055 + rng() * 0.058;
    const stick = new THREE.CylinderGeometry(0.0022, 0.0026, hStick, 3, 1);
    stick.translate(0, hStick / 2, 0);
    datMauDinh(stick, (x, y, z, nx, ny, nz, c) => {
      const t = clamp(y / hStick, 0, 1);
      if (t > 0.82) c.setRGB(0.12, 0.11, 0.10);
      else c.setRGB(lerp(0.56, 0.70, t), lerp(0.12, 0.16, t), lerp(0.10, 0.13, t));
    });
    const ang = rng() * Math.PI * 2;
    const rad = rng() * 0.028;
    stick.rotateX((rng() - 0.5) * 0.34);
    stick.rotateZ((rng() - 0.5) * 0.34);
    stick.translate(xBia + Math.cos(ang) * rad, yShelf + 0.090, zShelf + Math.sin(ang) * rad);
    orgParts.push(stick);
  }
  for (let i = 0; i < 3; i++) {
    const s = new THREE.CylinderGeometry(0.0020, 0.0022, 0.036, 3, 1);
    s.rotateZ(Math.PI / 2);
    s.rotateY(rng() * Math.PI);
    s.translate(xBia + (rng() - 0.5) * 0.04, yShelf + 0.099, zShelf + (rng() - 0.5) * 0.04);
    datMauDinh(s, (x, y, z, nx, ny, nz, c) => c.setRGB(0.48, 0.13, 0.11));
    orgParts.push(s);
  }

  // --- Chén nước (1 đến 3 chén nhỏ bằng sứ cũ + mặt nước sẫm bên trong!) ---
  const cupCount = rng() < 0.30 ? 1 : 3;
  const cupPts = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.014, 0),
    new THREE.Vector2(0.022, 0.029),
    new THREE.Vector2(0.019, 0.031),
    new THREE.Vector2(0.016, 0.019),
    new THREE.Vector2(0.002, 0.019),
  ];
  const cupOffsets = cupCount === 1
    ? [[-0.125 * sideVase, 0.035]]
    : [[-0.12 * sideVase, 0.048], [-0.18 * sideVase, 0.016], [-0.148 * sideVase, -0.026]];
  for (let i = 0; i < cupOffsets.length; i++) {
    const [cx, cz] = cupOffsets[i];
    const cupRaw = new THREE.LatheGeometry(cupPts, 7);
    cupRaw.translate(xBia + cx, yShelf, zShelf + cz);
    const cup = ganUVAtlas(cupRaw, CELL.SANH, { lathe: true });
    datMauDinh(cup, (x, y, z, nx, ny, nz, c) => {
      const yn = clamp((y - yShelf) / 0.031, 0, 1);
      c.setRGB(lerp(0.62, 0.80, yn), lerp(0.64, 0.80, yn), lerp(0.58, 0.74, yn));
    });
    hardParts.push(cup);

    const wDisc = new THREE.CircleGeometry(0.017, 7);
    wDisc.rotateX(-Math.PI / 2);
    wDisc.translate(xBia + cx, yShelf + 0.024, zShelf + cz);
    const wG = ganUVAtlas(wDisc, CELL.DA_DEN, { lathe: true });
    datMauDinh(wG, (x, y, z, nx, ny, nz, c) => c.setRGB(0.66, 0.78, 0.84));
    hardParts.push(wG);
  }

  // --- Lọ hoa héo (lệch sang 1 bên, chiều cao ≤ 0.56 m, cành cong mềm mại!) ---
  if (rng() < 0.85) {
    const vx = xBia + sideVase * (0.21 + rng() * 0.03);
    const vz = zShelf - 0.01 + (rng() - 0.5) * 0.02;
    const vPts = [
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.029, 0),
      new THREE.Vector2(0.039, 0.042),
      new THREE.Vector2(0.033, 0.084),
      new THREE.Vector2(0.018, 0.114),
      new THREE.Vector2(0.026, 0.134),
      new THREE.Vector2(0.022, 0.138),
      new THREE.Vector2(0.015, 0.108),
      new THREE.Vector2(0.002, 0.106),
    ];
    const vaseRaw = new THREE.LatheGeometry(vPts, 9);
    vaseRaw.translate(vx, yShelf, vz);
    const vase = ganUVAtlas(vaseRaw, CELL.SANH, { lathe: true });
    const celadon = rng() < 0.5;
    datMauDinh(vase, (x, y, z, nx, ny, nz, c) => {
      const yn = clamp((y - yShelf) / 0.138, 0, 1);
      if (celadon) c.setRGB(lerp(0.42, 0.60, yn), lerp(0.50, 0.66, yn), lerp(0.44, 0.58, yn));
      else c.setRGB(lerp(0.32, 0.46, yn), lerp(0.20, 0.30, yn), lerp(0.15, 0.22, yn));
    });
    hardParts.push(vase);

    const stemN = 3;
    for (let i = 0; i < stemN; i++) {
      const outAng = (sideVase > 0 ? 0.15 : Math.PI - 0.15) + (i - 1) * 0.62 + (rng() - 0.5) * 0.20;
      const reach = 0.068 + rng() * 0.036;
      const peakH = 0.088 + rng() * 0.036;
      const dropY = peakH - (0.026 + rng() * 0.028);
      const pts = [
        new THREE.Vector3(vx, yShelf + 0.105, vz),
        new THREE.Vector3(vx + Math.cos(outAng) * reach * 0.28, yShelf + 0.135 + peakH * 0.60, vz + Math.sin(outAng) * reach * 0.28),
        new THREE.Vector3(vx + Math.cos(outAng) * reach * 0.68, yShelf + 0.135 + peakH * 0.90, vz + Math.sin(outAng) * reach * 0.68),
        new THREE.Vector3(vx + Math.cos(outAng) * reach, yShelf + 0.135 + dropY, vz + Math.sin(outAng) * reach),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const st = new THREE.TubeGeometry(curve, 7, 0.0028, 3, false);
      datMauDinh(st, (x, y, z, nx, ny, nz, c) => c.setRGB(0.22, 0.20, 0.12));
      orgParts.push(st);

      const tip = pts[3];
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + rng() * 0.28;
        const pet = new THREE.PlaneGeometry(0.015, 0.027, 1, 1);
        pet.translate(0, 0.013, 0);
        pet.rotateX(1.26 + rng() * 0.22);
        pet.rotateY(pa);
        pet.translate(tip.x, tip.y - 0.002, tip.z);
        const shade = 0.78 + rng() * 0.24;
        datMauDinh(pet, (x, y, z, nx, ny, nz, c) => c.setRGB(0.38 * shade, 0.28 * shade, 0.15 * shade));
        orgParts.push(pet);
      }
      const bud = new THREE.IcosahedronGeometry(0.0080, 0);
      bud.translate(tip.x, tip.y, tip.z);
      datMauDinh(bud, (x, y, z, nx, ny, nz, c) => c.setRGB(0.20, 0.14, 0.08));
      orgParts.push(bud);
    }
  }

  return { hardParts, orgParts };
}

// Mái ngói âm dương nhỏ trên 4 trụ vuông (kiểu 1) — kín khít, dáng Việt Nam hiền hòa, gọn < 2900 tris & cao < 1.68 m
function taoMaiNgoiAmDuong(fbm, seedOff, baseY = 1.29, zCenter = -0.585) {
  const parts = [];
  const halfW = 0.54;
  const halfD = 0.28;
  const ridgeH = 0.25;

  const caoMai = (x, zLocal) => {
    const az = clamp(Math.abs(zLocal) / halfD, 0, 1);
    const ax = clamp(Math.abs(x) / halfW, 0, 1);
    const invZ = Math.max(0, 1 - az);
    const slope = (invZ * 0.78 + invZ * invZ * 0.22) * ridgeH;
    const subtleLift = Math.pow(Math.max(0, (ax - 0.55) / 0.45), 1.8) * 0.022 * az;
    return baseY + slope + subtleLift;
  };

  // Lớp mái đặc khép kín
  const roofDeck = new THREE.BoxGeometry(halfW * 2, 0.042, halfD * 2, 6, 1, 4);
  bienDangGeo(roofDeck, (x, y, z) => {
    const yy = caoMai(x, z);
    const droop = (fbm((x + seedOff) * 7, (z + seedOff) * 7, 2) - 0.5) * 0.008;
    return [x, yy + y - 0.014 + droop, z];
  });
  roofDeck.translate(0, 0, zCenter);
  parts.push(ganUVAtlas(roofDeck, CELL.NGOI, { uSize: 0.42, vSize: 0.42 }));

  // Đầu hồi tam giác hai bên
  for (const sgn of [-1, 1]) {
    const gable = new THREE.Shape();
    gable.moveTo(-halfD + 0.02, baseY - 0.02);
    gable.lineTo(halfD - 0.02, baseY - 0.02);
    gable.lineTo(0, baseY + ridgeH - 0.01);
    gable.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gable, { depth: 0.055, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2);
    gGeo.translate(sgn * (halfW - 0.13) - 0.0275, 0, zCenter);
    parts.push(ganUVAtlas(gGeo, CELL.VOI, { uSize: 0.62, vSize: 0.62 }));
  }

  // 7 hàng sống ngói DƯƠNG + đầu ngói ống tròn dọc riềm mái
  const ribCols = 7;
  for (let i = 0; i < ribCols; i++) {
    const rx = lerp(-halfW + 0.055, halfW - 0.055, i / (ribCols - 1));
    for (const sgn of [-1, 1]) {
      const zMid = sgn * (halfD * 0.50);
      const rib = new THREE.CylinderGeometry(0.022, 0.024, halfD * 1.02, 4, 1);
      rib.rotateX(Math.PI / 2);
      bienDangGeo(rib, (x, y, z) => {
        const zl = zMid + z;
        const yy = caoMai(rx + x, zl);
        return [rx + x, yy + 0.016 + y * 0.72, zl];
      });
      rib.translate(0, 0, zCenter);
      parts.push(ganUVAtlas(rib, CELL.NGOI, { uSize: 0.36, vSize: 0.36 }));

      const cap = new THREE.CylinderGeometry(0.025, 0.025, 0.022, 5);
      cap.rotateX(Math.PI / 2);
      const zCap = sgn * (halfD + 0.004);
      cap.translate(rx, caoMai(rx, sgn * halfD) + 0.010, zCenter + zCap);
      parts.push(ganUVAtlas(cap, CELL.NGOI, { uSize: 0.32, vSize: 0.32 }));
    }
  }

  // Bờ nóc ngang + hai đầu bờ nóc
  const ridge = taoKhoiVat(halfW * 2 + 0.02, 0.064, 0.084, 0.010);
  ridge.translate(0, baseY + ridgeH + 0.026, zCenter);
  parts.push(ganUVAtlas(ridge, CELL.NGOI, { uSize: 0.45, vSize: 0.45 }));

  for (const sgn of [-1, 1]) {
    const endCap = taoKhoiVat(0.064, 0.088, 0.092, 0.010);
    endCap.translate(sgn * (halfW - 0.01), baseY + ridgeH + 0.044, zCenter);
    parts.push(ganUVAtlas(endCap, CELL.NGOI, { uSize: 0.36, vSize: 0.36 }));
  }

  return parts;
}

// Bia đá tự nhiên thô (kiểu 2)
function taoBiaDaTho(fbm, seedOff, panelW, panelH, panelY) {
  const g = new THREE.BoxGeometry(0.76, 1.32, 0.24, 5, 7, 2);
  g.translate(0, 0.62, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const yn = clamp((y + 0.04) / 1.32, 0, 1);
    const skew = (seedOff % 2 > 1 ? 1 : -1) * 0.045 * yn;
    const maxHalfW = lerp(0.38, 0.22, Math.pow(yn, 1.25));
    const edgeN = fbm(y * 3.8 + seedOff, (x > 0 ? 1.5 : 4.8) + seedOff, 3) - 0.5;
    const crownTilt = (seedOff % 2 > 1 ? -1 : 1) * x * 0.28;
    const crownJag = (fbm(x * 6.5 + seedOff, 8.2 + seedOff, 2) - 0.5) * 0.14;

    x = (x / 0.38) * (maxHalfW + edgeN * 0.14) + skew;
    if (yn > 0.72) y += (crownTilt + crownJag) * ((yn - 0.72) / 0.28);

    const strata = Math.sin(y * 15.0 + fbm(x * 4, y * 4, 2) * 3.0) * 0.014;
    const zNoise = (fbm(x * 5.2 + seedOff, y * 4.5 + 1.3, 3) - 0.5) * 0.068;
    const topThin = lerp(1.06, 0.62, Math.pow(yn, 1.3));
    z = z * topThin + (z > 0 ? zNoise + strata : -zNoise * 0.8 + strata);
    if (yn < 0.06) y = -0.04;

    if (z > 0 && Math.abs(x) < panelW * 0.64 && y > panelY - panelH * 0.64 && y < panelY + panelH * 0.64) {
      const fx = 1 - smoothstep(panelW * 0.48, panelW * 0.64, Math.abs(x));
      const fy = 1 - smoothstep(panelH * 0.48, panelH * 0.64, Math.abs(y - panelY));
      z = lerp(z, 0.102, fx * fy);
    }
    p.setXYZ(i, x, y, z);
  }
  p.needsUpdate = true;
  const ni = g.index ? g.toNonIndexed() : g;
  ni.computeVertexNormals();
  return ni;
}

// Bia đầu mộ hình cuốn thư (kiểu 0)
function taoBiaCuonThu(fbm, seedOff, zBia) {
  const parts = [];
  const add = (g, cell, uS = 0.62, vS = 0.62, tint = [1, 1, 1], skipSafe = false, moss = 0.44, streak = 0.52) => {
    const uvd = ganUVAtlas(g, cell, { uSize: uS, vSize: vS, offU: (seedOff * 0.13) % 1, offV: (seedOff * 0.09) % 1 });
    toMauKienTruc(uvd, fbm, {
      tint, mossAmt: moss, streakAmt: streak, topDarkY: 1.48, seedOff,
      skipSafe,
      safeBox: { zMin: zBia + 0.04, xMin: -0.27, xMax: 0.27, yMin: 0.63, yMax: 1.19 },
    });
    parts.push(uvd);
  };

  // Bệ đá vôi trắng nhiều cấp
  const b1 = taoKhoiVat(0.96, 0.14, 0.40, 0.016);
  b1.translate(0, 0.07, zBia);
  add(b1, CELL.VOI, 0.64, 0.64, [0.96, 0.96, 0.94]);

  const b2 = taoKhoiVat(0.84, 0.12, 0.34, 0.014);
  b2.translate(0, 0.20, zBia);
  add(b2, CELL.VOI, 0.64, 0.64, [0.98, 0.98, 0.96]);

  const b3 = taoKhoiVat(0.76, 0.22, 0.26, 0.014);
  b3.translate(0, 0.37, zBia);
  add(b3, CELL.VOI, 0.64, 0.64, [0.98, 0.98, 0.96]);

  // Vai mộ cong (hai cánh thấp ôm sang hai bên thành mộ — KHÔNG dùng scale(-1,1,1) để khỏi lật mặt!)
  for (const sgn of [-1, 1]) {
    const sh = new THREE.Shape();
    if (sgn > 0) {
      sh.moveTo(0, 0.22);
      sh.lineTo(0.20, 0.22);
      sh.lineTo(0.20, 0.30);
      sh.bezierCurveTo(0.14, 0.38, 0.08, 0.56, 0, 0.62);
    } else {
      sh.moveTo(0, 0.22);
      sh.lineTo(0, 0.62);
      sh.bezierCurveTo(-0.08, 0.56, -0.14, 0.38, -0.20, 0.30);
      sh.lineTo(-0.20, 0.22);
    }
    sh.closePath();
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 5 });
    wg.translate(sgn * 0.34, 0, zBia - 0.08);
    add(wg, CELL.VOI, 0.58, 0.58, [0.95, 0.95, 0.93]);
  }

  // Thân bia hình cuốn thư (giữa vòm cao, hai mép uốn ngang)
  const scroll = new THREE.Shape();
  scroll.moveTo(-0.37, 0.46);
  scroll.lineTo(0.37, 0.46);
  scroll.lineTo(0.37, 1.24);
  scroll.quadraticCurveTo(0.28, 1.24, 0.22, 1.32);
  scroll.quadraticCurveTo(0.12, 1.44, 0, 1.45);
  scroll.quadraticCurveTo(-0.12, 1.44, -0.22, 1.32);
  scroll.quadraticCurveTo(-0.28, 1.24, -0.37, 1.24);
  scroll.closePath();
  const body = new THREE.ExtrudeGeometry(scroll, {
    depth: 0.15, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6,
  });
  body.translate(0, 0, zBia - 0.075);
  add(body, CELL.VOI, 0.66, 0.66, [0.96, 0.96, 0.94], false, 0.42, 0.58);

  // Gờ viền cong liền mạch ôm theo sống đỉnh cuốn thư (hết cái mũ hộp cứng!)
  const crest = new THREE.Shape();
  crest.moveTo(-0.38, 1.21);
  crest.quadraticCurveTo(-0.28, 1.21, -0.22, 1.29);
  crest.quadraticCurveTo(-0.12, 1.41, 0, 1.42);
  crest.quadraticCurveTo(0.12, 1.41, 0.22, 1.29);
  crest.quadraticCurveTo(0.28, 1.21, 0.38, 1.21);
  crest.lineTo(0.38, 1.265);
  crest.quadraticCurveTo(0.29, 1.265, 0.23, 1.345);
  crest.quadraticCurveTo(0.13, 1.465, 0, 1.475);
  crest.quadraticCurveTo(-0.13, 1.465, -0.23, 1.345);
  crest.quadraticCurveTo(-0.29, 1.265, -0.38, 1.265);
  crest.closePath();
  const crestGeo = new THREE.ExtrudeGeometry(crest, {
    depth: 0.19, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6,
  });
  crestGeo.translate(0, 0, zBia - 0.095);
  add(crestGeo, CELL.VOI, 0.62, 0.42, [0.90, 0.90, 0.87], false, 0.52, 0.58);

  // Hai cuộn giấy tròn hai bên (đặc trưng bia cuốn thư Việt Nam!)
  for (const sgn of [-1, 1]) {
    const roll = new THREE.CylinderGeometry(0.056, 0.056, 0.72, 8);
    roll.translate(sgn * 0.385, 0.88, zBia + 0.025);
    add(roll, CELL.VOI, 0.42, 0.66, [0.94, 0.94, 0.91]);
    for (const ry of [0.52, 1.24]) {
      const cap = new THREE.CylinderGeometry(0.068, 0.068, 0.048, 8);
      cap.translate(sgn * 0.385, ry, zBia + 0.025);
      add(cap, CELL.VOI, 0.38, 0.38, [0.90, 0.90, 0.87]);
    }
  }

  // Tấm mặt bia sáng phẳng hơn để khắc chữ tương phản rõ ở 2,4 m
  const face = taoKhoiVat(0.54, 0.56, 0.036, 0.008);
  face.translate(0, 0.92, zBia + 0.088);
  add(face, CELL.TRO_VOI, 0.58, 0.58, [0.96, 0.96, 0.93], false, 0.12, 0.22);

  return {
    parts,
    panel: { w: 0.48, h: 0.49, y: 0.92, z: zBia + 0.109, archTop: false, lightText: false },
  };
}

// ---------------------------------------------------------------------------
// 7. Hàm phụ trợ nấm đất, cỏ úa, lá mục, dây leo, hố đào & đống đất
// ---------------------------------------------------------------------------
function taoChieuCaoNamDat(w, l, h, fbm) {
  return (x, z) => {
    const nx = x / (w * 0.5);
    const nz = z / (l * 0.5);
    const ex = Math.max(0, 1 - Math.pow(Math.abs(nx), 2.8));
    const ez = Math.max(0, 1 - Math.pow(Math.abs(nz), 3.0));
    const edge = ex * ez;
    const headBias = lerp(1.06, 0.84, (nz + 1) * 0.5);
    const slump = 1.0 - 0.18 * Math.exp(-((nx * nx) / 0.34 + (nz * nz) / 0.28));
    const n1 = (fbm(x * 5.2 + 2.3, z * 4.8 + 5.1, 3) - 0.46) * 0.095;
    const n2 = (fbm(x * 13.0 + 7.1, z * 12.0 + 1.4, 2) - 0.5) * 0.04;
    const raw = Math.pow(Math.max(0, edge), 0.45) * h * headBias * slump + (n1 + n2) * (0.28 + 0.72 * edge);
    return Math.max(0.036, 0.08 + raw * 0.86);
  };
}

function taoNamMoDat(w, l, h, fbm, seedOff, clay = false) {
  const geo = new THREE.PlaneGeometry(w, l, 8, 10);
  geo.rotateX(-Math.PI / 2);
  const hFn = taoChieuCaoNamDat(w, l, h, fbm);

  bienDangGeo(geo, (x, y, z) => {
    const onRim = Math.abs(x) >= w * 0.48 || Math.abs(z) >= l * 0.48;
    return [x, onRim ? 0.025 : hFn(x, z), z];
  });

  datMauDinh(geo, (x, y, z, nx, ny, nz, col) => {
    const t = clamp((y - 0.04) / Math.max(0.08, h), 0, 1);
    const n = fbm(x * 6.5 + seedOff, z * 6.5 - seedOff, 3);
    const rim = Math.max(Math.abs(x) / (w * 0.5), Math.abs(z) / (l * 0.5));
    const moss = smoothstep(0.50, 0.92, rim) * 0.62 + smoothstep(0.56, 0.84, n) * 0.34;
    let r, g, b;
    if (clay) {
      // Đất sét nâu đỏ ẩm vùng đồi làng quê Việt (nâng nhẹ cho hợp albedo dat.jpg)
      r = lerp(0.32, 0.52, t) * lerp(0.78, 1.12, n);
      g = lerp(0.22, 0.34, t) * lerp(0.78, 1.10, n);
      b = lerp(0.16, 0.24, t) * lerp(0.78, 1.08, n);
    } else {
      // Đất nghĩa trang ẩm tối lạnh (không vàng cát!)
      r = lerp(0.24, 0.38, t) * lerp(0.78, 1.12, n);
      g = lerp(0.23, 0.36, t) * lerp(0.78, 1.12, n);
      b = lerp(0.19, 0.30, t) * lerp(0.78, 1.08, n);
    }
    r = lerp(r, 0.28, clamp(moss, 0, 0.58));
    g = lerp(g, 0.38, clamp(moss, 0, 0.58));
    b = lerp(b, 0.22, clamp(moss, 0, 0.58));
    col.setRGB(r, g, b);
  });
  return { geo, hFn };
}

function taoCumCoUa(x, y, z, rng, scale = 1.0) {
  const parts = [];
  const count = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.7;
    const h = (0.08 + rng() * 0.12) * scale;
    const bw = (0.0085 + rng() * 0.004) * scale;
    const bend = (0.055 + rng() * 0.08) * scale;
    const geo = new THREE.PlaneGeometry(bw, h, 1, 2);
    geo.translate(0, h / 2, 0);
    bienDangGeo(geo, (gx, gy, gz) => {
      const t = clamp(gy / h, 0, 1);
      return [gx * (1 - t * 0.9), gy - t * t * t * 0.028 * scale, gz + t * t * bend];
    });
    const dryTone = 0.72 + rng() * 0.35;
    datMauDinh(geo, (gx, gy, gz, nx, ny, nz, col) => {
      const t = clamp(gy / h, 0, 1);
      // Cỏ úa vàng nâu rêu khô
      col.setRGB(lerp(0.16, 0.42 * dryTone, t), lerp(0.16, 0.36 * dryTone, t), lerp(0.09, 0.18 * dryTone, t));
    });
    geo.rotateY(ang);
    geo.translate(x + Math.cos(ang) * 0.015, y - 0.012, z + Math.sin(ang) * 0.015);
    parts.push(geo);
  }
  return gopHinhKhoi(parts, true);
}

function taoLaMuc(x, y, z, rng) {
  const len = 0.052 + rng() * 0.036;
  const wid = len * (0.48 + rng() * 0.2);
  const g = new THREE.PlaneGeometry(wid, len, 1, 2);
  g.rotateX(-Math.PI / 2);
  bienDangGeo(g, (lx, ly, lz) => {
    const curl = Math.abs(lx) / (wid * 0.5);
    const tip = Math.abs(lz) / (len * 0.5);
    return [lx * (1 - tip * 0.45), ly + curl * 0.009 + tip * tip * 0.006, lz];
  });
  const tone = rng();
  datMauDinh(g, (lx, ly, lz, nx, ny, nz, col) => {
    if (tone < 0.45) col.setRGB(0.24, 0.16, 0.10);
    else if (tone < 0.8) col.setRGB(0.20, 0.16, 0.11);
    else col.setRGB(0.30, 0.22, 0.13);
  });
  g.rotateY(rng() * Math.PI * 2);
  g.rotateX((rng() - 0.5) * 0.18);
  g.rotateZ((rng() - 0.5) * 0.18);
  g.translate(x, y + 0.007, z);
  return g;
}

function taoDayLeoKho(pts, rStart, rEnd) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = Math.max(8, pts.length * 3);
  const radSeg = 4;
  const geo = new THREE.TubeGeometry(curve, segs, rStart, radSeg, false);
  const p = geo.attributes.position;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const center = curve.getPointAt(t);
    const sc = lerp(1.0, rEnd / rStart, t);
    for (let j = 0; j <= radSeg; j++) {
      const idx = i * (radSeg + 1) + j;
      p.setXYZ(
        idx,
        center.x + (p.getX(idx) - center.x) * sc,
        center.y + (p.getY(idx) - center.y) * sc,
        center.z + (p.getZ(idx) - center.z) * sc
      );
    }
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  datMauDinh(geo, (x, y, z, nx, ny, nz, col) => {
    const t = clamp(y / 1.2, 0, 1);
    col.setRGB(lerp(0.14, 0.24, t), lerp(0.13, 0.20, t), lerp(0.09, 0.14, t));
  });
  return geo;
}

function taoDongDat(rx, rz, h, seed, clayMode = false) {
  const aSeg = 22;
  const rSeg = 7;
  const fbm = taoNoise2D(seed);
  const fbm2 = taoNoise2D(seed + 59);
  const pos = [];
  const uv = [];
  const col = [];
  const indices = [];

  for (let ri = 0; ri <= rSeg; ri++) {
    const rNorm = ri / rSeg;
    for (let ai = 0; ai < aSeg; ai++) {
      const ang = (ai / aSeg) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const edgeWob = 0.80 + 0.32 * fbm(ca * 2.2 + 3.1, sa * 2.2 + 2.4, 3);
      const rEff = rNorm * edgeWob;
      const x = ca * rx * rEff;
      const z = sa * rz * rEff;
      const d = Math.min(1, rNorm);
      // Bầu đỉnh tròn tù & sườn lổn nhổn hơn (hết dáng chóp nón mịn!)
      const ridge = Math.pow(Math.max(0, 1 - d * d), 0.78);
      const l1 = (fbm(x * 5.2 + 1.3, z * 5.2 + 2.7, 3) - 0.38) * h * 0.78;
      const l2 = (fbm2(x * 13.0 + 4.1, z * 13.0 + 0.8, 2) - 0.5) * 0.085;
      const y = rNorm >= 0.99 ? -0.06 : Math.max(-0.04, ridge * h + (l1 + l2) * Math.max(0, 1 - d * 0.78));
      pos.push(x, y, z);
      uv.push(x * 1.4, z * 1.4);
      const t = clamp(y / Math.max(0.05, h), 0, 1);
      const blotch = fbm2(x * 7.2 + 2, z * 7.2 + 1, 2);
      if (clayMode) {
        // Đất sét nâu đỏ ẩm sẫm Việt Nam (nâng nhẹ cho hợp albedo dat.jpg)
        const rC = lerp(0.28, 0.54, t) * (0.72 + blotch * 0.50);
        const gC = lerp(0.16, 0.30, t) * (0.72 + blotch * 0.46);
        const bC = lerp(0.10, 0.20, t) * (0.72 + blotch * 0.42);
        col.push(rC, gC, bC);
      } else {
        // Đất nghĩa trang ẩm tối lạnh
        const br = lerp(0.20, 0.38, t) * (0.74 + blotch * 0.48);
        col.push(br * 1.02, br * 0.88, br * 0.74);
      }
    }
  }
  for (let ri = 0; ri < rSeg; ri++) {
    for (let ai = 0; ai < aSeg; ai++) {
      const a0 = ri * aSeg + ai;
      const a1 = ri * aSeg + ((ai + 1) % aSeg);
      const b0 = (ri + 1) * aSeg + ai;
      const b1 = (ri + 1) * aSeg + ((ai + 1) % aSeg);
      indices.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function taoKhoangHuyetGeo(innerW, innerL, lipH, seed, outerSpread = 0.28, clayMode = false) {
  const fbm = taoNoise2D(seed);
  const hw = innerW / 2;
  const hl = innerL / 2;
  const perimSeg = 36;
  const samplePerim = (t) => {
    const ang = t * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    return [Math.sign(ca) * Math.pow(Math.abs(ca), 0.30), Math.sign(sa) * Math.pow(Math.abs(sa), 0.30)];
  };
  const profile = outerSpread <= 0.005
    ? [
        // Dùng trong lòng thành mộ: tuyệt đối không tràn xuyên thành đá!
        { off: -0.05, hFrac: 0.0, ao: 0.11 },
        { off: -0.02, hFrac: 0.72, ao: 0.20 },
        { off: 0.0, hFrac: 0.90, ao: 0.26 },
        { off: 0.01, hFrac: 0.12, ao: 0.14 },
      ]
    : [
        // Dùng cho huyệt trống ngoài bãi: mép cắt xén sắc, dốc ngoài cắm xuống y=-0.06
        { off: -0.02, hFrac: 0.0, ao: 0.10 },
        { off: 0.005, hFrac: 0.86, ao: 0.21 },
        { off: 0.045, hFrac: 1.0, ao: 0.34 },
        { off: 0.13, hFrac: 0.66, ao: 0.28 },
        { off: outerSpread * 0.78, hFrac: 0.22, ao: 0.20 },
        { off: outerSpread, hFrac: -0.22, ao: 0.14 },
      ];
  const pos = [];
  const uv = [];
  const col = [];
  const indices = [];
  const rCount = profile.length;

  for (let i = 0; i < perimSeg; i++) {
    const [ex, ez] = samplePerim(i / perimSeg);
    const wob = outerSpread <= 0.005 ? 0 : (fbm(ex * 2.8 + 1.5, ez * 2.8 + 4.1, 3) - 0.5) * 0.10;
    const hWob = 0.82 + fbm(ex * 3.5 + 7.2, ez * 3.5 + 2.3, 3) * 0.38;
    const lenDir = Math.max(0.001, Math.hypot(ex, ez));
    const dx = ex / lenDir;
    const dz = ez / lenDir;

    for (let j = 0; j < rCount; j++) {
      const pf = profile[j];
      const dOff = pf.off + (j === 0 ? 0 : wob * (j < 4 ? 0.55 : 1.0));
      const x = ex * hw + dx * dOff;
      const z = ez * hl + dz * dOff;
      let y;
      if (j === 0) y = 0.015;
      else if (j === rCount - 1) y = outerSpread <= 0.005 ? 0.015 : -0.06;
      else y = Math.max(0.015, lipH * pf.hFrac * hWob + (fbm(x * 7.5, z * 7.5, 2) - 0.5) * (outerSpread <= 0.005 ? 0.018 : 0.042));
      pos.push(x, y, z);
      uv.push(x * 1.3, z * 1.3);
      const nCol = 0.78 + fbm(x * 6.0, z * 6.0, 2) * 0.42;
      const ao = pf.ao * nCol;
      if (clayMode) col.push(ao * 1.22, ao * 0.56, ao * 0.34);
      else col.push(ao * 0.96, ao * 0.78, ao * 0.62);
    }
  }
  for (let i = 0; i < perimSeg; i++) {
    const ni = (i + 1) % perimSeg;
    for (let j = 0; j < rCount - 1; j++) {
      const a0 = i * rCount + j;
      const a1 = ni * rCount + j;
      const b0 = i * rCount + (j + 1);
      const b1 = ni * rCount + (j + 1);
      indices.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ringGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ringGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ringGeo.setIndex(indices);
  ringGeo.computeVertexNormals();

  const floorW = outerSpread <= 0.005 ? innerW - 0.02 : innerW + 0.14;
  const floorL = outerSpread <= 0.005 ? innerL - 0.02 : innerL + 0.14;
  const floor = new THREE.PlaneGeometry(floorW, floorL, 5, 7);
  floor.rotateX(-Math.PI / 2);
  bienDangGeo(floor, (x, y, z) => [x, 0.018 + (fbm(x * 5, z * 5, 2) - 0.5) * 0.014, z]);
  datMauDinh(floor, (x, y, z, nx, ny, nz, c) => {
    const edge = Math.max(Math.abs(x) / (hw + 0.04), Math.abs(z) / (hl + 0.04));
    const v = lerp(clayMode ? 0.16 : 0.11, clayMode ? 0.07 : 0.05, smoothstep(0.35, 1.0, edge));
    if (clayMode) c.setRGB(v * 1.18, v * 0.54, v * 0.32);
    else c.setRGB(v, v * 0.80, v * 0.64);
  });
  return gopHinhKhoi([ringGeo, floor], true);
}

// ---------------------------------------------------------------------------
// 8. Hộp gỗ đai sắt (lộ ra khi dao(t)) + Xẻng & Cuốc Việt Nam
// ---------------------------------------------------------------------------
function taoHopGo(rong = 0.48, cao = 0.20, dai = 0.80) {
  const group = new THREE.Group();
  const body = [];
  const straps = [];
  const bH = cao * 0.72;
  const b1 = taoKhoiVat(rong, bH, dai, 0.012);
  b1.translate(0, bH / 2, 0);
  body.push(ganUVGoDoc(b1, 1.15, 1.65, 'z'));

  for (const zz of [-dai * 0.36, 0, dai * 0.36]) {
    const sBot = taoKhoiVat(rong + 0.026, bH + 0.010, 0.036, 0.004);
    sBot.translate(0, bH / 2, zz);
    straps.push(ganUVTriplanar(sBot, 2.0));
  }

  const lidH = cao * 0.28;
  const lenNap = (geo) => {
    geo.rotateY(0.052);
    geo.translate(0.026, bH + lidH / 2 + 0.006, 0.014);
    return geo;
  };
  body.push(ganUVGoDoc(lenNap(taoKhoiVat(rong + 0.026, lidH, dai + 0.026, 0.012)), 1.15, 1.65, 'z'));

  for (const zz of [-dai * 0.36, 0, dai * 0.36]) {
    const sTop = taoKhoiVat(rong + 0.044, lidH + 0.016, 0.036, 0.004);
    sTop.translate(0, 0, zz);
    straps.push(ganUVTriplanar(lenNap(sTop), 2.0));
    for (const rx of [-rong * 0.36, rong * 0.36]) {
      const rv = new THREE.BoxGeometry(0.016, 0.012, 0.016);
      rv.translate(rx, lidH / 2 + 0.010, zz);
      straps.push(ganUVTriplanar(lenNap(rv), 2.0));
    }
  }

  const clasp = taoKhoiVat(0.026, 0.060, 0.054, 0.004);
  clasp.translate(rong * 0.5 + 0.020, bH * 0.86, 0);
  straps.push(ganUVTriplanar(clasp, 2.0));

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cnr = taoKhoiVat(0.036, bH * 0.82, 0.036, 0.004);
      cnr.translate(sx * (rong * 0.5 - 0.004), bH * 0.44, sz * (dai * 0.5 - 0.004));
      straps.push(ganUVTriplanar(cnr, 2.0));
    }
  }

  const mBody = new THREE.Mesh(gopHinhKhoi(body), layVatLieuGo());
  mBody.castShadow = true;
  mBody.receiveShadow = true;
  const mStrap = new THREE.Mesh(gopHinhKhoi(straps), layVatLieuSat());
  mStrap.castShadow = true;
  mStrap.receiveShadow = true;
  group.add(mBody, mStrap);
  return group;
}

// Xẻng Việt Nam: cán gỗ/tre tròn thẳng dài (KHÔNG tay cầm chữ D phương Tây!)
function taoXengViet() {
  const g = new THREE.Group();
  const woodParts = [];
  const ironParts = [];

  const blade = new THREE.BoxGeometry(0.22, 0.30, 0.012, 4, 5, 1);
  bienDangGeo(blade, (x, y, z) => {
    const yn = clamp((y + 0.15) / 0.30, 0, 1);
    const halfW = yn < 0.52 ? lerp(0.46, 1.0, Math.pow(Math.max(0, yn / 0.52), 0.68)) : 1.0;
    const xn = clamp(x / 0.11, -1, 1);
    const cup = (1 - xn * xn) * -0.022;
    const tipBend = yn < 0.22 ? (0.22 - yn) * 0.028 : 0;
    return [x * halfW, y + 0.15, z + cup + tipBend];
  });
  ironParts.push(ganUVTriplanar(blade, 3.0));

  // Gờ đạp chân gập mép trên lưỡi xẻng
  const lipL = taoKhoiVat(0.086, 0.018, 0.032, 0.003);
  lipL.translate(-0.070, 0.296, 0.012);
  ironParts.push(ganUVTriplanar(lipL, 3.0));
  const lipR = taoKhoiVat(0.086, 0.018, 0.032, 0.003);
  lipR.translate(0.070, 0.296, 0.012);
  ironParts.push(ganUVTriplanar(lipR, 3.0));

  // Ống tra cán sắt côn
  const socket = new THREE.CylinderGeometry(0.022, 0.028, 0.18, 7);
  socket.translate(0, 0.375, 0.004);
  ironParts.push(ganUVTriplanar(socket, 3.0));

  // Cán gỗ tròn thẳng dài truyền thống Việt Nam (tỉ lệ gọn cân đối 0.86 m)
  const handle = new THREE.CylinderGeometry(0.020, 0.022, 0.86, 8, 3);
  bienDangGeo(handle, (x, y, z) => {
    const t = clamp((y + 0.43) / 0.86, 0, 1);
    return [x + Math.sin(t * Math.PI) * 0.006, y + 0.86, z];
  });
  woodParts.push(ganUVGoDoc(handle, 1.4, 1.0, 'y'));

  const cap = new THREE.SphereGeometry(0.021, 7, 5);
  cap.translate(0, 1.29, 0);
  woodParts.push(ganUVGoDoc(cap, 1.4, 1.0, 'y'));

  const mIron = new THREE.Mesh(gopHinhKhoi(ironParts), layVatLieuSat());
  mIron.castShadow = true; mIron.receiveShadow = true;
  const mWood = new THREE.Mesh(gopHinhKhoi(woodParts), layVatLieuGo());
  mWood.castShadow = true; mWood.receiveShadow = true;
  g.add(mIron, mWood);
  return g;
}

// Cuốc Việt Nam: cán gỗ thẳng dài, khâu sắt, lưỡi cuốc bản rộng gập ~78°
function taoCuocViet() {
  const g = new THREE.Group();
  const woodParts = [];
  const ironParts = [];

  // Cán gỗ thẳng dọc trục Y (tỉ lệ gọn 0.86 m)
  const handle = new THREE.CylinderGeometry(0.019, 0.021, 0.86, 8, 3);
  handle.translate(0, 0.43, 0);
  woodParts.push(ganUVGoDoc(handle, 1.4, 1.0, 'y'));

  const cap = new THREE.SphereGeometry(0.020, 7, 5);
  cap.translate(0, 0.86, 0);
  woodParts.push(ganUVGoDoc(cap, 1.4, 1.0, 'y'));

  // Khâu cuốc (mắt sắt ôm đầu cán + nêm gỗ nhỏ)
  const eye = new THREE.CylinderGeometry(0.032, 0.030, 0.072, 8);
  eye.translate(0, 0.04, 0);
  ironParts.push(ganUVTriplanar(eye, 3.0));

  const neck = taoKhoiVat(0.088, 0.052, 0.032, 0.005);
  neck.translate(0, 0.04, 0.032);
  ironParts.push(ganUVTriplanar(neck, 3.0));

  // Lưỡi cuốc bản rộng hơi cong (rộng 0.19 m, dài 0.23 m) hướng ra phía +Z gập xuống 76°
  const blade = new THREE.BoxGeometry(0.19, 0.23, 0.012, 4, 4, 1);
  bienDangGeo(blade, (x, y, z) => {
    const yn = clamp((y + 0.115) / 0.23, 0, 1); // 0 = mũi lưỡi, 1 = cổ khâu
    const wScale = lerp(1.06, 0.56, yn * yn);
    const curve = Math.sin(yn * Math.PI) * 0.016;
    return [x * wScale, y, z + curve];
  });
  blade.rotateX(-1.32); // ~76° so với cán Y
  blade.translate(0, 0.020, 0.145);
  ironParts.push(ganUVTriplanar(blade, 3.0));

  const mIron = new THREE.Mesh(gopHinhKhoi(ironParts), layVatLieuSat());
  mIron.castShadow = true; mIron.receiveShadow = true;
  const mWood = new THREE.Mesh(gopHinhKhoi(woodParts), layVatLieuGo());
  mWood.castShadow = true; mWood.receiveShadow = true;
  g.add(mIron, mWood);
  return g;
}

// ---------------------------------------------------------------------------
// 9. HÀM XUẤT 1: taoMo({ kieu, chu, so })
// ---------------------------------------------------------------------------
export function taoMo({ kieu = 0, chu = ['VÔ DANH'], so = '' } = {}) {
  const styleIdx = ((Math.floor(kieu) % 6) + 6) % 6;
  const chuArr = Array.isArray(chu) ? chu : [String(chu)];
  const seed = bamChuoi(`${styleIdx}|${chuArr.join('|')}|${so}`);
  const rng = taoRng(seed);
  const fbm = taoNoise2D(seed + 17);
  const seedOff = rng() * 50 + 1.3;

  const group = new THREE.Group();
  group.name = `Mo_Kieu${styleIdx}_${so}`;

  const uvOffU = rng();
  const uvOffV = rng();
  const mossAmt = 0.42 + rng() * 0.24;
  const streakAmt = 0.42 + rng() * 0.26;
  const baseShade = 0.90 + rng() * 0.12;
  const tintBase = [baseShade, baseShade * (0.98 + rng() * 0.03), baseShade * (0.96 + rng() * 0.04)];
  const isSunkSide = rng() < 0.32;
  const hasVine = rng() < 0.50;

  const hardParts = [];
  const orgParts = [];
  const zBia = -0.66;

  // Tiện ích thêm một khối đã map Atlas + tô màu đỉnh AO/rêu/vệt mưa
  // LƯU Ý: luôn nhận giá trị trả về của ganUVAtlas() để không bị mất UV khi toNonIndexed()!
  const themKhoi = (geo, cell, {
    uSize = 0.62,
    vSize = 0.62,
    tint = tintBase,
    moss = mossAmt,
    streak = streakAmt,
    overhangY = null,
    topDarkY = 1.50,
    baseMossH = 0.32,
    aoLow = 0.50,
    safeBox = null,
    skipSafe = false,
    preserveBlack = false,
    offU = uvOffU,
    offV = uvOffV,
  } = {}) => {
    const mapped = ganUVAtlas(geo, cell, { uSize, vSize, offU, offV });
    toMauKienTruc(mapped, fbm, {
      mossAmt: moss, streakAmt: streak, tint, safeBox, overhangY, topDarkY,
      seedOff, baseMossH, aoLow, skipSafe, preserveBlack,
    });
    hardParts.push(mapped);
  };

  let panel = { w: 0.44, h: 0.48, y: 0.92, z: zBia + 0.10, archTop: false, lightText: false };
  let pitW = 0.68;
  let pitZMin = -0.30;
  let pitZMax = 0.72;
  let yAlt = 0.26;
  let zShelf = -0.45;
  let preferCementBowl = false;
  let moundH = 0.20 + rng() * 0.04;
  let moundClay = false;

  switch (styleIdx) {
    // -----------------------------------------------------------------------
    // KIỂU 0: Mộ xây trát vôi trắng ố mốc đen, bia đầu mộ hình cuốn thư
    // -----------------------------------------------------------------------
    case 0: {
      yAlt = 0.26;
      zShelf = -0.45;
      pitW = 0.70; pitZMin = -0.30; pitZMax = 0.72;

      const cuon = taoBiaCuonThu(fbm, seedOff, zBia);
      hardParts.push(...cuon.parts);
      panel = cuon.panel;

      // Bậc chân mộ + thành vôi trắng ố mốc (chừa ô đất giữa mộ!)
      const skirt = taoKhoiVat(1.06, 0.09, 1.72, 0.014);
      skirt.translate(0, 0.035, 0.01);
      themKhoi(skirt, CELL.VOI, { uSize: 0.64, vSize: 0.44, tint: [0.90, 0.90, 0.88], moss: 0.62 });

      // Thành trái/phải/trước (dài dọc Z có chia segment để không giãn vân)
      for (const sgn of [-1, 1]) {
        const wall = new THREE.BoxGeometry(0.13, 0.20, 1.20, 1, 1, 2);
        lamSutMep(wall, fbm, { amp: 0.004, freq: 9, offX: sgn * 3 + seedOff });
        wall.translate(sgn * 0.435, 0.145, 0.22);
        themKhoi(wall, CELL.VOI, { uSize: 0.62, vSize: 0.40, tint: [0.96, 0.95, 0.92] });

        // Gờ bo đỉnh thành mộ kiểu xây vôi quê
        const lip = taoKhoiVat(0.155, 0.048, 1.22, 0.012);
        lip.translate(sgn * 0.435, 0.252, 0.22);
        themKhoi(lip, CELL.VOI, { uSize: 0.62, vSize: 0.40, tint: [0.98, 0.97, 0.94] });
      }
      const frontW = taoKhoiVat(1.02, 0.20, 0.14, 0.014);
      frontW.translate(0, 0.145, 0.77);
      themKhoi(frontW, CELL.VOI, { uSize: 0.64, vSize: 0.40, tint: [0.96, 0.95, 0.92] });
      const frontLip = taoKhoiVat(1.06, 0.048, 0.16, 0.012);
      frontLip.translate(0, 0.252, 0.77);
      themKhoi(frontLip, CELL.VOI, { uSize: 0.64, vSize: 0.40, tint: [0.98, 0.97, 0.94] });

      // Bệ đặt bát hương sát chân bia
      const shelf = taoKhoiVat(0.84, 0.27, 0.28, 0.012);
      shelf.translate(0, 0.125, -0.45);
      themKhoi(shelf, CELL.VOI, { uSize: 0.60, vSize: 0.40, tint: [0.95, 0.94, 0.91] });
      break;
    }

    // -----------------------------------------------------------------------
    // KIỂU 1: Mộ có mái che nhỏ lợp ngói âm dương, bốn trụ vuông, bia dưới mái
    // -----------------------------------------------------------------------
    case 1: {
      yAlt = 0.26;
      zShelf = -0.48;
      pitW = 0.70; pitZMin = -0.28; pitZMax = 0.72;

      // Nền & bệ dưới mái
      const plat = taoKhoiVat(1.04, 0.27, 0.60, 0.014);
      plat.translate(0, 0.125, -0.59);
      themKhoi(plat, CELL.XI_MANG, { uSize: 0.56, vSize: 0.42, moss: 0.56 });

      // Thành mộ thấp phía trước
      for (const sgn of [-1, 1]) {
        const wall = new THREE.BoxGeometry(0.12, 0.23, 1.06, 1, 1, 2);
        wall.translate(sgn * 0.43, 0.115, 0.24);
        themKhoi(wall, CELL.VOI, { uSize: 0.62, vSize: 0.42, tint: [0.88, 0.87, 0.84] });
        const cap = taoKhoiVat(0.14, 0.04, 1.08, 0.010);
        cap.translate(sgn * 0.43, 0.235, 0.24);
        themKhoi(cap, CELL.DA_XANH, { uSize: 0.56, vSize: 0.42 });
      }
      const fWall = taoKhoiVat(1.00, 0.23, 0.13, 0.012);
      fWall.translate(0, 0.115, 0.77);
      themKhoi(fWall, CELL.VOI, { uSize: 0.62, vSize: 0.42, tint: [0.88, 0.87, 0.84] });
      const fCap = taoKhoiVat(1.02, 0.04, 0.15, 0.010);
      fCap.translate(0, 0.235, 0.77);
      themKhoi(fCap, CELL.DA_XANH, { uSize: 0.56, vSize: 0.42 });

      // 4 trụ vuông (2 trước, 2 sau) đỡ mái ngói âm dương, hạ chiều cao an toàn dưới 1.68 m!
      const pxArr = [-0.41, 0.41];
      const pzArr = [-0.80, -0.37];
      for (const px of pxArr) {
        for (const pz of pzArr) {
          const base = taoKhoiVat(0.125, 0.10, 0.125, 0.010);
          base.translate(px, 0.30, pz);
          themKhoi(base, CELL.DA_XANH, { uSize: 0.40, vSize: 0.40 });
          const col = taoKhoiVat(0.088, 0.89, 0.088, 0.008);
          col.translate(px, 0.785, pz);
          themKhoi(col, CELL.VOI, { uSize: 0.42, vSize: 0.62, tint: [0.90, 0.89, 0.86], overhangY: 1.25 });
          const capi = taoKhoiVat(0.125, 0.064, 0.125, 0.008);
          capi.translate(px, 1.24, pz);
          themKhoi(capi, CELL.DA_XANH, { uSize: 0.40, vSize: 0.40 });
        }
      }
      // Xà ngang nối 4 trụ
      for (const pz of pzArr) {
        const beam = taoKhoiVat(0.95, 0.068, 0.090, 0.008);
        beam.translate(0, 1.275, pz);
        themKhoi(beam, CELL.XI_MANG, { uSize: 0.56, vSize: 0.34, overhangY: 1.31 });
      }
      for (const px of pxArr) {
        const sBeam = taoKhoiVat(0.090, 0.068, 0.52, 0.008);
        sBeam.translate(px, 1.275, -0.585);
        themKhoi(sBeam, CELL.XI_MANG, { uSize: 0.56, vSize: 0.34, overhangY: 1.31 });
      }

      // Mái ngói âm dương đất nung cũ rêu (đỉnh ~1.62 m, zMin ~ -0.89 m!)
      const roofGeos = taoMaiNgoiAmDuong(fbm, seedOff, 1.29, -0.585);
      for (const rg of roofGeos) {
        toMauKienTruc(rg, fbm, { mossAmt: 0.58, streakAmt: 0.48, tint: [0.92, 0.90, 0.86], topDarkY: 1.60, seedOff, aoLow: 0.80 });
        hardParts.push(rg);
      }

      // Bia đá đặt gọn dưới mái che
      const biaBase = taoKhoiVat(0.64, 0.15, 0.22, 0.012);
      biaBase.translate(0, 0.325, zBia);
      themKhoi(biaBase, CELL.DA_XANH, { uSize: 0.52, vSize: 0.40 });

      const biaShape = new THREE.Shape();
      biaShape.moveTo(-0.27, 0.40);
      biaShape.lineTo(0.27, 0.40);
      biaShape.lineTo(0.27, 1.07);
      biaShape.quadraticCurveTo(0.27, 1.19, 0, 1.20);
      biaShape.quadraticCurveTo(-0.27, 1.19, -0.27, 1.07);
      biaShape.closePath();
      const biaBody = new THREE.ExtrudeGeometry(biaShape, {
        depth: 0.12, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 1, curveSegments: 8,
      });
      biaBody.translate(0, 0, zBia - 0.06);
      themKhoi(biaBody, CELL.DA_XANH, { uSize: 0.56, vSize: 0.56, overhangY: 1.25, safeBox: { zMin: zBia + 0.02, xMin: -0.25, xMax: 0.25, yMin: 0.62, yMax: 1.16 } });

      const biaFace = taoKhoiVat(0.47, 0.51, 0.028, 0.006);
      biaFace.translate(0, 0.89, zBia + 0.072);
      themKhoi(biaFace, CELL.TRO_VOI, { uSize: 0.56, vSize: 0.56, tint: [1.02, 1.01, 0.97], moss: 0.10, streak: 0.16 });

      panel = { w: 0.43, h: 0.47, y: 0.89, z: zBia + 0.090, archTop: false, lightText: false };
      break;
    }

    // -----------------------------------------------------------------------
    // KIỂU 2: Nấm đất cỏ úa viền gạch đỏ rêu, bia đá thô
    // -----------------------------------------------------------------------
    case 2: {
      yAlt = 0.19;
      zShelf = -0.44;
      pitW = 0.72; pitZMin = -0.32; pitZMax = 0.70;
      moundH = 0.28 + rng() * 0.04;
      moundClay = true;
      preferCementBowl = true;

      // Viền gạch đỏ rêu xây quanh nấm đất
      for (const sgn of [-1, 1]) {
        const core = new THREE.BoxGeometry(0.115, 0.16, 1.44, 1, 1, 3);
        core.translate(sgn * 0.44, 0.07, 0.06);
        themKhoi(core, CELL.GACH_DO, { uSize: 0.48, vSize: 0.34, moss: 0.62 });

        // Hàng gạch chỉ đội trên mặt viền (có vài viên lệch nhẹ/lún tự nhiên)
        for (let b = 0; b < 7; b++) {
          const bz = -0.58 + b * 0.21;
          const brk = taoKhoiVat(0.125, 0.056, 0.195, 0.006);
          brk.rotateZ((rng() - 0.5) * 0.045);
          brk.rotateY((rng() - 0.5) * 0.04);
          brk.translate(sgn * 0.44 + (rng() - 0.5) * 0.01, 0.16 + (rng() - 0.5) * 0.014, bz);
          themKhoi(brk, CELL.GACH_DO, { uSize: 0.48, vSize: 0.34, moss: 0.60, offU: (b * 0.27) % 1 });
        }
      }
      // Viền gạch trước & sau
      for (const [cz, len] of [[0.78, 1.00], [-0.66, 0.96]]) {
        const core = new THREE.BoxGeometry(len, 0.16, 0.12, 2, 1, 1);
        core.translate(0, 0.07, cz);
        themKhoi(core, CELL.GACH_DO, { uSize: 0.48, vSize: 0.34, moss: 0.64 });
        if (cz > 0) {
          for (let b = 0; b < 5; b++) {
            const bx = -0.40 + b * 0.20;
            const brk = taoKhoiVat(0.188, 0.056, 0.13, 0.006);
            brk.rotateX((rng() - 0.5) * 0.04);
            brk.translate(bx, 0.16 + (rng() - 0.5) * 0.012, cz);
            themKhoi(brk, CELL.GACH_DO, { uSize: 0.48, vSize: 0.34, moss: 0.60, offU: (b * 0.31) % 1 });
          }
        }
      }

      // Bia đá thô tự nhiên cắm trực tiếp vào đầu nấm đất + ô đá đẽo phẳng sạch hơn để chữ rõ 2,4 m!
      panel = { w: 0.41, h: 0.46, y: 0.88, z: zBia + 0.122, archTop: false, lightText: false };
      const boulder = taoBiaDaTho(fbm, seedOff, panel.w, panel.h, panel.y);
      boulder.translate(0, 0, zBia);
      themKhoi(boulder, CELL.DA_XANH, {
        uSize: 0.72, vSize: 0.72, moss: 0.52,
        safeBox: { zMin: zBia + 0.04, xMin: -0.24, xMax: 0.24, yMin: 0.62, yMax: 1.15 },
      });

      const chiseled = taoKhoiVat(0.44, 0.50, 0.028, 0.008);
      chiseled.translate(0, 0.88, zBia + 0.104);
      themKhoi(chiseled, CELL.TRO_VOI, {
        uSize: 0.56, vSize: 0.56, tint: [0.95, 0.97, 0.93], moss: 0.14, streak: 0.16,
      });

      // Vài hòn đá thô chèn quanh chân bia
      for (const [bx, bz, bw, bh, bd] of [
        [-0.31, zBia + 0.12, 0.20, 0.15, 0.18],
        [0.30, zBia + 0.11, 0.22, 0.17, 0.19],
      ]) {
        const rock = new THREE.BoxGeometry(bw, bh, bd, 2, 2, 2);
        lamSutMep(rock, fbm, { amp: 0.02, freq: 8, offX: bx * 5 + seedOff });
        rock.translate(bx, bh * 0.4, bz);
        themKhoi(rock, CELL.DA_XANH, { uSize: 0.56, vSize: 0.56, moss: 0.64 });
      }

      // Tấm đá thô phẳng đặt sát chân bia làm bệ bát hương
      const slab = taoKhoiVat(0.68, 0.12, 0.28, 0.012);
      lamSutMep(slab, fbm, { amp: 0.005, freq: 10, offX: seedOff + 4 });
      slab.translate(0, 0.13, zShelf);
      themKhoi(slab, CELL.DA_XANH, { uSize: 0.56, vSize: 0.40, moss: 0.56 });
      break;
    }

    // -----------------------------------------------------------------------
    // KIỂU 3: Mộ ốp gạch men cũ xanh rêu hoặc nâu, vài viên bong lộ xi măng, bia đá đen mờ
    // -----------------------------------------------------------------------
    case 3: {
      yAlt = 0.27;
      zShelf = -0.44;
      pitW = 0.70; pitZMin = -0.30; pitZMax = 0.72;
      const tileCell = (seed & 1) === 0 ? CELL.GACH_MEN_XANH : CELL.GACH_MEN_NAU;

      // Cấp đế xi măng sát đất
      const base = taoKhoiVat(1.06, 0.09, 1.68, 0.010);
      base.translate(0, 0.035, 0.02);
      themKhoi(base, CELL.XI_MANG, { uSize: 0.56, vSize: 0.40, moss: 0.52 });

      // Thành mộ ốp gạch men cũ (tiling đúng cỡ viên gạch 12,5 cm khi uSize=0.50!)
      for (const sgn of [-1, 1]) {
        const wall = new THREE.BoxGeometry(0.14, 0.20, 1.50, 1, 1, 3);
        wall.translate(sgn * 0.43, 0.17, 0.06);
        themKhoi(wall, tileCell, { uSize: 0.50, vSize: 0.50, offU: sgn > 0 ? 0.25 : 0.0, offV: 0.0, moss: 0.28, streak: 0.34 });
      }
      const frontW = new THREE.BoxGeometry(1.00, 0.20, 0.14, 2, 1, 1);
      frontW.translate(0, 0.17, 0.76);
      themKhoi(frontW, tileCell, { uSize: 0.50, vSize: 0.50, offU: 0.50, offV: 0.0, moss: 0.30, streak: 0.36 });

      // Bệ bát hương ốp gạch men
      const shelf = new THREE.BoxGeometry(0.84, 0.20, 0.28, 2, 1, 1);
      shelf.translate(0, 0.17, -0.45);
      themKhoi(shelf, tileCell, { uSize: 0.50, vSize: 0.50, offU: 0.25, offV: 0.25, moss: 0.22, streak: 0.24 });

      // Đầu mộ ốp gạch men chia ô 2x2 khớp đúng 100% mạch gạch 4x4 (neo đúng biên 0..1!)
      const headMain = new THREE.BoxGeometry(0.92, 0.98, 0.22, 2, 2, 1);
      headMain.translate(0, 0.75, zBia - 0.02);
      themKhoi(headMain, tileCell, { uSize: 0.46, vSize: 0.49, offU: 0.0, offV: -(0.26 / 0.49), moss: 0.26, streak: 0.32 });

      const headArch = new THREE.Shape();
      headArch.moveTo(-0.46, 1.24);
      headArch.lineTo(0.46, 1.24);
      headArch.quadraticCurveTo(0.40, 1.32, 0.30, 1.40);
      headArch.quadraticCurveTo(0.16, 1.47, 0, 1.47);
      headArch.quadraticCurveTo(-0.16, 1.47, -0.30, 1.40);
      headArch.quadraticCurveTo(-0.40, 1.32, -0.46, 1.24);
      headArch.closePath();
      const headGeo = new THREE.ExtrudeGeometry(headArch, {
        depth: 0.22, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.008, bevelSegments: 1, curveSegments: 8,
      });
      headGeo.translate(0, 0, zBia - 0.13);
      themKhoi(headGeo, CELL.XI_MANG, { uSize: 0.52, vSize: 0.38, moss: 0.44, streak: 0.42 });

      // Vai mộ ốp gạch men thấp ôm xuống hai thành
      for (const sgn of [-1, 1]) {
        const wing = new THREE.Shape();
        wing.moveTo(0, 0.26);
        wing.lineTo(0.22, 0.26);
        wing.lineTo(0.22, 0.32);
        wing.quadraticCurveTo(0.10, 0.42, 0, 0.56);
        wing.closePath();
        const wg = new THREE.ExtrudeGeometry(wing, { depth: 0.12, bevelEnabled: false });
        wg.rotateY(Math.PI / 2);
        wg.translate(sgn * 0.43 - 0.06, 0, -0.58);
        themKhoi(wg, tileCell, { uSize: 0.50, vSize: 0.50, moss: 0.30 });
      }

      // 2 mảng gạch bị bong lộ rãnh vữa xi măng xám rõ nét
      const patch1 = new THREE.BoxGeometry(0.12, 0.12, 0.012);
      patch1.translate(0.32, 0.175, 0.832);
      themKhoi(patch1, CELL.XI_MANG, { uSize: 0.42, vSize: 0.42, moss: 0.26 });

      const patch2 = new THREE.BoxGeometry(0.012, 0.12, 0.12);
      patch2.translate(-0.502, 0.18, 0.32);
      themKhoi(patch2, CELL.XI_MANG, { uSize: 0.42, vSize: 0.42, moss: 0.30 });

      const patch3 = new THREE.BoxGeometry(0.12, 0.12, 0.012);
      patch3.translate(-0.34, 0.68, zBia + 0.092);
      themKhoi(patch3, CELL.XI_MANG, { uSize: 0.42, vSize: 0.42, moss: 0.24 });

      // Bia đá đen mờ (KHÔNG bóng nhựa!), chữ khắc màu sáng ngà
      const biaFrame = taoKhoiVat(0.56, 0.62, 0.044, 0.008);
      biaFrame.translate(0, 0.93, zBia + 0.098);
      themKhoi(biaFrame, CELL.XI_MANG, { uSize: 0.48, vSize: 0.48, moss: 0.20, streak: 0.20 });

      const biaBlack = taoKhoiVat(0.50, 0.56, 0.032, 0.005);
      biaBlack.translate(0, 0.93, zBia + 0.122);
      themKhoi(biaBlack, CELL.DA_DEN, {
        uSize: 0.54, vSize: 0.54, moss: 0.0, streak: 0.16,
        tint: [0.92, 0.92, 0.96], preserveBlack: true,
      });

      panel = { w: 0.45, h: 0.51, y: 0.93, z: zBia + 0.141, archTop: false, lightText: true };
      break;
    }

    // -----------------------------------------------------------------------
    // KIỂU 4: Mộ đá ong thấp rộng, bia đá (CÓ ô đất giữa mộ để đào bằng tay!)
    // -----------------------------------------------------------------------
    case 4: {
      yAlt = 0.24;
      zShelf = -0.44;
      pitW = 0.72; pitZMin = -0.28; pitZMax = 0.68;
      preferCementBowl = true;
      moundH = 0.16 + rng() * 0.04;

      // Đế đá ong thấp rộng (x ±0.57 <= ±0.62)
      const base = taoKhoiVat(1.14, 0.09, 1.72, 0.012);
      base.translate(0, 0.035, 0.02);
      themKhoi(base, CELL.DA_ONG, { uSize: 0.54, vSize: 0.42, moss: 0.62, topDarkY: 1.26 });

      // Các khối đá ong dày xếp 2 hàng tạo thành mộ thấp rộng
      for (const sgn of [-1, 1]) {
        for (let b = 0; b < 4; b++) {
          const bz = -0.40 + b * 0.36;
          const blk = taoKhoiVat(0.19, 0.18, 0.345, 0.012);
          lamSutMep(blk, fbm, { amp: 0.006, freq: 9, offX: b * 4 + sgn * 7 + seedOff });
          blk.translate(sgn * 0.465, 0.165, bz);
          themKhoi(blk, CELL.DA_ONG, { uSize: 0.48, vSize: 0.42, moss: 0.52, offU: (b * 0.31) % 1 });
        }
      }
      // Hàng khối đá ong mặt trước
      for (let b = 0; b < 3; b++) {
        const bx = -0.35 + b * 0.35;
        const blk = taoKhoiVat(0.335, 0.18, 0.19, 0.012);
        lamSutMep(blk, fbm, { amp: 0.006, freq: 9, offX: b * 5 + seedOff });
        blk.translate(bx, 0.165, 0.77);
        themKhoi(blk, CELL.DA_ONG, { uSize: 0.48, vSize: 0.42, moss: 0.52, offU: (b * 0.27) % 1 });
      }

      // Bệ bát hương đá ong rộng thấp
      const shelf = taoKhoiVat(0.92, 0.17, 0.28, 0.012);
      shelf.translate(0, 0.155, -0.44);
      themKhoi(shelf, CELL.DA_ONG, { uSize: 0.52, vSize: 0.40, moss: 0.48 });

      // Tường đầu mộ đá ong thấp rộng, hai cánh bậc cấp chắc chắn
      const backW = taoKhoiVat(1.10, 0.88, 0.24, 0.014);
      lamSutMep(backW, fbm, { amp: 0.005, freq: 8, offX: seedOff + 3 });
      backW.translate(0, 0.68, zBia - 0.02);
      themKhoi(backW, CELL.DA_ONG, { uSize: 0.52, vSize: 0.46, topDarkY: 1.26, moss: 0.48 });

      const capW = taoKhoiVat(1.14, 0.10, 0.28, 0.014);
      capW.translate(0, 1.15, zBia - 0.02);
      themKhoi(capW, CELL.DA_ONG, { uSize: 0.52, vSize: 0.36, topDarkY: 1.26, moss: 0.56 });

      const capTop = taoKhoiVat(0.84, 0.08, 0.24, 0.012);
      capTop.translate(0, 1.23, zBia - 0.02);
      themKhoi(capTop, CELL.DA_ONG, { uSize: 0.48, vSize: 0.36, topDarkY: 1.28, moss: 0.58 });

      // Khối bia đá xanh sáng gài chìm vào tường đá ong rộng thấp
      const biaStone = taoKhoiVat(0.62, 0.52, 0.056, 0.010);
      biaStone.translate(0, 0.86, zBia + 0.102);
      themKhoi(biaStone, CELL.TRO_VOI, {
        uSize: 0.58, vSize: 0.52, tint: [1.02, 1.01, 0.96], moss: 0.14, streak: 0.18,
      });

      panel = { w: 0.52, h: 0.44, y: 0.86, z: zBia + 0.133, archTop: false, lightText: false };
      break;
    }

    // -----------------------------------------------------------------------
    // KIỂU 5: Mộ hai cấp trát đá mài, trụ góc búp sen, bia vòm
    // -----------------------------------------------------------------------
    case 5:
    default: {
      yAlt = 0.28;
      zShelf = -0.45;
      pitW = 0.66; pitZMin = -0.30; pitZMax = 0.66;

      // CẤP 1 (bệ dưới rộng sát đất)
      const tier1 = taoKhoiVat(1.10, 0.13, 1.72, 0.012);
      tier1.translate(0, 0.055, 0.01);
      themKhoi(tier1, CELL.DA_MAI, { uSize: 0.62, vSize: 0.52, moss: 0.56, tint: [0.92, 0.92, 0.90] });

      // CẤP 2 (thành trên thu gọn chừa ô đất giữa mộ!)
      for (const sgn of [-1, 1]) {
        const wall = new THREE.BoxGeometry(0.135, 0.18, 1.54, 1, 1, 3);
        wall.translate(sgn * 0.405, 0.205, 0.01);
        themKhoi(wall, CELL.DA_MAI, { uSize: 0.60, vSize: 0.44 });
      }
      const fWall = taoKhoiVat(0.94, 0.18, 0.14, 0.012);
      fWall.translate(0, 0.205, 0.72);
      themKhoi(fWall, CELL.DA_MAI, { uSize: 0.60, vSize: 0.44 });

      // Bệ đặt bát hương đá mài
      const shelf = taoKhoiVat(0.82, 0.19, 0.28, 0.010);
      shelf.translate(0, 0.19, -0.45);
      themKhoi(shelf, CELL.DA_MAI, { uSize: 0.58, vSize: 0.44 });

      // 4 TRỤ GÓC BÚP SEN (đặc trưng mộ đá mài Việt Nam!)
      const pillars = [
        [-0.415, 0.72, 0.46],
        [0.415, 0.72, 0.46],
        [-0.425, -0.60, 0.68],
        [0.425, -0.60, 0.68],
      ];
      for (const [px, pz, topY] of pillars) {
        const hP = topY - 0.12;
        const pCol = taoKhoiVat(0.13, hP, 0.13, 0.010);
        pCol.translate(px, 0.12 + hP / 2, pz);
        themKhoi(pCol, CELL.DA_MAI, { uSize: 0.42, vSize: 0.52 });
        const pCap = taoKhoiVat(0.16, 0.04, 0.16, 0.008);
        pCap.translate(px, topY + 0.015, pz);
        themKhoi(pCap, CELL.DA_MAI, { uSize: 0.42, vSize: 0.42 });

        const senRaw = taoBupSen(0.058, 0.155);
        senRaw.translate(px, topY + 0.032, pz);
        const sen = ganUVAtlas(senRaw, CELL.DA_MAI, { lathe: true });
        toMauKienTruc(sen, fbm, { mossAmt: 0.36, streakAmt: 0.32, tint: [1.0, 1.0, 0.96], topDarkY: topY + 0.19, seedOff, aoLow: 0.85 });
        hardParts.push(sen);
      }

      // Tay ngai nối mượt từ đầu mộ xuống thành bên
      for (const sgn of [-1, 1]) {
        const arm = new THREE.Shape();
        arm.moveTo(0, 0.28);
        arm.lineTo(0.24, 0.28);
        arm.lineTo(0.24, 0.34);
        arm.quadraticCurveTo(0.12, 0.40, 0, 0.54);
        arm.closePath();
        const ag = new THREE.ExtrudeGeometry(arm, { depth: 0.11, bevelEnabled: false });
        ag.rotateY(Math.PI / 2);
        ag.translate(sgn * 0.41 - 0.055, 0, -0.58);
        themKhoi(ag, CELL.DA_MAI, { uSize: 0.52, vSize: 0.44 });
      }

      // Bia vòm đá mài
      const arch = new THREE.Shape();
      arch.moveTo(-0.34, 0.26);
      arch.lineTo(0.34, 0.26);
      arch.lineTo(0.34, 1.18);
      arch.absarc(0, 1.18, 0.34, 0, Math.PI, false);
      arch.closePath();
      const head = new THREE.ExtrudeGeometry(arch, {
        depth: 0.16, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 1, curveSegments: 8,
      });
      head.translate(0, 0, zBia - 0.08);
      themKhoi(head, CELL.DA_MAI, { uSize: 0.62, vSize: 0.62, topDarkY: 1.54 });

      // Gờ vòm bao ngoài
      const rim = new THREE.Shape();
      rim.moveTo(-0.38, 0.26);
      rim.lineTo(-0.32, 0.26);
      rim.lineTo(-0.32, 1.17);
      rim.absarc(0, 1.17, 0.32, Math.PI, 0, true);
      rim.lineTo(0.32, 0.26);
      rim.lineTo(0.38, 0.26);
      rim.lineTo(0.38, 1.18);
      rim.absarc(0, 1.18, 0.38, 0, Math.PI, false);
      rim.closePath();
      const rimGeo = new THREE.ExtrudeGeometry(rim, {
        depth: 0.048, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1, curveSegments: 8,
      });
      rimGeo.translate(0, 0, zBia + 0.072);
      themKhoi(rimGeo, CELL.DA_MAI, { uSize: 0.62, vSize: 0.62, topDarkY: 1.56 });

      // Mặt bia vòm sáng hơn (mở rộng nhẹ để chữ rõ hơn ở 2,4 m)
      const faceSh = new THREE.Shape();
      faceSh.moveTo(-0.275, 0.64);
      faceSh.lineTo(0.275, 0.64);
      faceSh.lineTo(0.275, 1.06);
      faceSh.absarc(0, 1.06, 0.275, 0, Math.PI, false);
      faceSh.closePath();
      const faceGeo = new THREE.ExtrudeGeometry(faceSh, { depth: 0.022, bevelEnabled: false, curveSegments: 6 });
      faceGeo.translate(0, 0, zBia + 0.088);
      themKhoi(faceGeo, CELL.TRO_VOI, { uSize: 0.58, vSize: 0.58, tint: [1.0, 0.99, 0.95], moss: 0.10, streak: 0.16 });

      panel = { w: 0.47, h: 0.51, y: 0.935, z: zBia + 0.114, archTop: true, lightText: false };
      break;
    }
  }

  // --- ĐỒ CÚNG TRƯỚC MỖI BIA (gộp vào Draw Call 1 & 3 -> giữ đúng ≤ 3 draw call!) ---
  const doCung = taoDoCung({
    xBia: 0,
    zShelf,
    yShelf: yAlt,
    rng,
    preferCement: preferCementBowl,
    sideVase: rng() < 0.5 ? 1 : -1,
  });
  hardParts.push(...doCung.hardParts);
  orgParts.push(...doCung.orgParts);

  // Nhóm nghiêng nhẹ tự nhiên do thời gian (giữ chặt trong giới hạn x ±0,62, z ±0,95!)
  const tiltGroup = new THREE.Group();
  const leanZ = isSunkSide
    ? (rng() < 0.5 ? -1 : 1) * (0.012 + rng() * 0.008)
    : (rng() - 0.5) * 0.014;
  const leanX = (rng() - 0.5) * 0.010;
  const sinkY = isSunkSide ? -0.010 - rng() * 0.006 : -0.004;
  tiltGroup.rotation.set(leanX, (rng() - 0.5) * 0.014, leanZ);
  tiltGroup.position.set(0, sinkY, 0);
  group.add(tiltGroup);

  // DRAW CALL 1: Toàn bộ kiến trúc + bát hương + chén nước + lọ hoa
  const hardGeo = gopHinhKhoi(hardParts, true);
  const meshHard = new THREE.Mesh(hardGeo, layVatLieuKienTruc());
  meshHard.castShadow = true;
  meshHard.receiveShadow = true;
  tiltGroup.add(meshHard);

  // DRAW CALL 2: Bảng chữ khắc tiếng Việt (≤ 512)
  const matChu = taoVatLieuChu({
    chu: chuArr,
    so,
    seed,
    panelW: panel.w,
    panelH: panel.h,
    archTop: panel.archTop,
    lightText: panel.lightText,
  });
  const meshChu = new THREE.Mesh(new THREE.PlaneGeometry(panel.w, panel.h), matChu);
  meshChu.position.set(0, panel.y, panel.z);
  meshChu.receiveShadow = true;
  tiltGroup.add(meshChu);

  // DRAW CALL 3: Nấm đất + cỏ úa + lá mục + dây leo khô + tro hương + chân nhang + hoa héo
  const pitLen = pitZMax - pitZMin;
  const pitCenterZ = (pitZMin + pitZMax) / 2;
  const { geo: moundGeo, hFn } = taoNamMoDat(pitW + 0.06, pitLen + 0.06, moundH, fbm, seedOff, moundClay);
  moundGeo.translate(0, 0, pitCenterZ);
  orgParts.push(moundGeo);

  // Cỏ úa mọc sát khe viền (kiểu 2 nhiều cỏ úa trên nấm đất đúng mô tả!)
  const tuftSpots = styleIdx === 2
    ? [
        [-0.24, pitCenterZ - 0.28], [0.22, pitCenterZ - 0.22],
        [-0.20, pitCenterZ + 0.02], [0.18, pitCenterZ + 0.08],
        [-0.26, pitCenterZ + 0.28], [0.24, pitCenterZ + 0.30],
        [-0.02, pitCenterZ + 0.38], [0.06, pitCenterZ - 0.14],
        [-0.32, pitCenterZ - 0.04], [0.32, pitCenterZ - 0.10],
      ]
    : [
        [-pitW * 0.44, pitCenterZ - pitLen * 0.36],
        [pitW * 0.44, pitCenterZ - pitLen * 0.26],
        [-pitW * 0.42, pitCenterZ + pitLen * 0.20],
        [pitW * 0.42, pitCenterZ + pitLen * 0.32],
        [-pitW * 0.34, pitCenterZ + pitLen * 0.42],
        [pitW * 0.30, pitCenterZ + pitLen * 0.40],
      ];
  for (let i = 0; i < tuftSpots.length; i++) {
    if (styleIdx !== 2 && rng() > 0.72) continue;
    const [bx, bz] = tuftSpots[i];
    const tx = bx + (rng() - 0.5) * 0.04;
    const tz = bz + (rng() - 0.5) * 0.05;
    const ty = hFn(tx, tz - pitCenterZ);
    orgParts.push(taoCumCoUa(tx, ty, tz, rng, styleIdx === 2 ? 0.92 + rng() * 0.45 : 0.65 + rng() * 0.38));
  }

  // Lá mục tụ quanh khe mộ
  const leafCount = 9 + Math.floor(rng() * 6);
  for (let i = 0; i < leafCount; i++) {
    const lx = (rng() < 0.7 ? (rng() < 0.5 ? -1 : 1) * (pitW * 0.22 + rng() * pitW * 0.22) : (rng() - 0.5) * pitW * 0.7);
    const lzLocal = (rng() - 0.5) * pitLen * 0.84;
    orgParts.push(taoLaMuc(lx, hFn(lx, lzLocal), lzLocal + pitCenterZ, rng));
  }

  // Dây leo khô mảnh uốn ôm mép bên đầu mộ (tránh hoàn toàn vùng chữ!)
  if (hasVine && styleIdx !== 1) {
    const sgn = rng() < 0.5 ? -1 : 1;
    const edgeX = styleIdx === 4 ? sgn * 0.46 : styleIdx === 2 ? sgn * 0.28 : sgn * 0.38;
    const zSurf = zBia + 0.088;
    const pts = [
      new THREE.Vector3(edgeX + sgn * 0.05, 0.06, zSurf + 0.14),
      new THREE.Vector3(edgeX - sgn * 0.01, 0.28, zSurf + 0.06),
      new THREE.Vector3(edgeX + sgn * 0.04, 0.54, zSurf + 0.02),
      new THREE.Vector3(edgeX - sgn * 0.02, 0.78, zSurf + 0.008),
      new THREE.Vector3(edgeX + sgn * 0.02, 1.00, zSurf - 0.005),
      new THREE.Vector3(edgeX - sgn * 0.07, 1.14, zSurf - 0.012),
    ];
    orgParts.push(taoDayLeoKho(pts, 0.0085, 0.0024));
  }

  // Lưới động (nấm đất + cỏ + lá) tách riêng phần đồ cúng để khi dao(t),
  // BÁT HƯƠNG / TRO / CHÂN NHANG / LỌ HOA VẪN NẰM NGUYÊN YÊN TRÊN BỆ ĐÁ!
  // -> Chờ chút: để giữ ĐÚNG 3 DRAW CALL khi chưa đào, gộp chúng lúc chưa đào;
  //    khi đào (dugGroup.visible = true), ẩn nấm đất bằng cách đặt meshOrg tĩnh riêng đồ cúng?
  //    Không! Nếu muốn bát hương giữ nguyên khi dao(1), ta có 2 cách:
  //    Cách hay nhất: dùng 1 BufferGeometry duy nhất cho Draw Call 3 với biến `dugOrgMesh` chỉ bật khi dao(t>0)!
  //    Khi k === 0: hiển thị `meshOrgFull` (gồm nấm đất + đồ cúng -> ĐÚNG 3 draw call!).
  //    Khi k > 0: ẩn `meshOrgFull`, bật `meshOrgOffer` (chỉ phần đồ cúng cố định) + `meshNamDatDong` (nấm đất lún)!
  const offerCount = doCung.orgParts.length;
  const offerGeoOnly = gopHinhKhoi(doCung.orgParts.map((g) => g.clone()), true);
  ganUVTriplanar(offerGeoOnly, 1.85, uvOffU, uvOffV);
  const moundAndWeedsGeo = gopHinhKhoi(orgParts.slice(offerCount).map((g) => g.clone()), true);
  ganUVTriplanar(moundAndWeedsGeo, 1.85, uvOffU, uvOffV);

  const orgFullGeo = gopHinhKhoi(orgParts, true);
  ganUVTriplanar(orgFullGeo, 1.85, uvOffU, uvOffV);
  const meshOrgFull = new THREE.Mesh(orgFullGeo, layVatLieuDat());
  meshOrgFull.castShadow = false;
  meshOrgFull.receiveShadow = true;
  tiltGroup.add(meshOrgFull);

  // Phần khi đào (ẩn mặc định -> 0 draw call khi chưa đào!)
  const meshOrgOffer = new THREE.Mesh(offerGeoOnly, layVatLieuDat());
  meshOrgOffer.visible = false;
  meshOrgOffer.receiveShadow = true;
  tiltGroup.add(meshOrgOffer);

  const meshNamDatDong = new THREE.Mesh(moundAndWeedsGeo, layVatLieuDat());
  meshNamDatDong.visible = false;
  meshNamDatDong.receiveShadow = true;
  tiltGroup.add(meshNamDatDong);

  // --- NHÓM dao(t): ô đất giữa mộ lún, lộ hộp gỗ đai sắt, đất vun hai bên (x <= ±1,05!) ---
  const dugGroup = new THREE.Group();
  dugGroup.visible = false;
  group.add(dugGroup);

  const dugParts = [];
  // Hố đất nằm gọn BÊN TRONG thành đá (outerSpread = 0 -> KHÔNG BAO GIỜ lòi đất xuyên mặt trước!)
  const cavity = taoKhoangHuyetGeo(pitW - 0.04, pitLen - 0.04, 0.16, seed + 43, 0.0, moundClay);
  cavity.translate(0, 0, pitCenterZ);
  dugParts.push(cavity);

  // Đất đào vun hai bên — đống thấp bè tự nhiên, tối ẩm, GIỮ NGHIÊM trong x ±1.02!
  const hLeft = taoDongDat(0.27, 0.52, 0.19, seed + 71, moundClay);
  hLeft.translate(-0.73, 0, pitCenterZ - 0.02);
  dugParts.push(hLeft);

  const hRight = taoDongDat(0.27, 0.48, 0.17, seed + 89, moundClay);
  hRight.translate(0.73, 0, pitCenterZ + 0.04);
  dugParts.push(hRight);

  for (let i = 0; i < 14; i++) {
    const cl = new THREE.DodecahedronGeometry(0.032 + rng() * 0.026, 0);
    cl.scale(1.25, 0.54, 0.92);
    const side = i % 2 === 0 ? -1 : 1;
    cl.translate(side * (0.60 + rng() * 0.28), 0.018 + rng() * 0.018, pitCenterZ + (rng() - 0.5) * 0.74);
    datMauDinh(cl, (x, y, z, nx, ny, nz, col) => {
      const s = 0.76 + rng() * 0.36;
      if (moundClay) col.setRGB(0.22 * s, 0.11 * s, 0.07 * s);
      else col.setRGB(0.13 * s, 0.10 * s, 0.07 * s);
    });
    dugParts.push(cl);
  }

  const gDug = gopHinhKhoi(dugParts, true);
  ganUVTriplanar(gDug, 1.5);
  const meshDug = new THREE.Mesh(gDug, layVatLieuDat());
  meshDug.receiveShadow = true;
  dugGroup.add(meshDug);

  const hopGo = taoHopGo(0.46, 0.20, Math.min(0.80, pitLen - 0.16));
  hopGo.position.set(0, 0.022, pitCenterZ);
  hopGo.rotation.y = (rng() - 0.5) * 0.08;
  dugGroup.add(hopGo);

  const { geo: plugGeo } = taoNamMoDat(pitW + 0.02, pitLen + 0.02, 0.16, fbm, seedOff + 131, moundClay);
  plugGeo.translate(0, 0, pitCenterZ);
  ganUVTriplanar(plugGeo, 1.6);
  const meshPlug = new THREE.Mesh(plugGeo, layVatLieuDat());
  meshPlug.receiveShadow = true;
  dugGroup.add(meshPlug);

  function dao(t = 0) {
    const k = clamp(Number(t) || 0, 0, 1);
    if (k <= 0.001) {
      dugGroup.visible = false;
      meshOrgFull.visible = true;
      meshOrgOffer.visible = false;
      meshNamDatDong.visible = false;
      meshNamDatDong.scale.set(1, 1, 1);
      return;
    }

    dugGroup.visible = true;
    meshOrgFull.visible = false;
    meshOrgOffer.visible = true;

    const heapScale = smoothstep(0.05, 0.95, k);
    meshDug.scale.set(1, lerp(0.18, 1.0, heapScale), 1);

    if (k > 0.42) {
      meshNamDatDong.visible = false;
    } else {
      meshNamDatDong.visible = true;
      meshNamDatDong.scale.set(1, lerp(1.0, 0.10, k / 0.42), 1);
    }

    const reveal = smoothstep(0.20, 1.0, k);
    meshPlug.visible = reveal < 0.98;
    meshPlug.scale.set(1, lerp(1.05, 0.12, reveal), 1);
    meshPlug.position.y = lerp(0.06, -0.08, reveal);

    hopGo.visible = k >= 0.22;
  }

  dao(0);
  group.userData.dao = dao;
  return group;
}

// ---------------------------------------------------------------------------
// 10. HÀM XUẤT 2: taoHuyet() — huyệt trống đất sét nâu đỏ, đống đất, cuốc & xẻng VN
// ---------------------------------------------------------------------------
export function taoHuyet() {
  const group = new THREE.Group();
  group.name = 'HuyetTrong';
  const rng = taoRng(1021);
  const parts = [];

  const cavity = taoKhoangHuyetGeo(0.92, 1.86, 0.26, 977, 0.32, true);
  parts.push(cavity);

  // Đống đất sét nâu đỏ nhiều thùy lổn nhổn mới xới sát bên +X
  const moundMain = taoDongDat(0.68, 0.92, 0.50, 991, true);
  moundMain.translate(1.06, 0, -0.06);
  parts.push(moundMain);

  const moundShoulder = taoDongDat(0.46, 0.60, 0.36, 997, true);
  moundShoulder.translate(0.98, 0, 0.42);
  parts.push(moundShoulder);

  // Gờ đất phụ nhỏ bên -X
  const moundSub = taoDongDat(0.36, 0.62, 0.20, 1009, true);
  moundSub.translate(-0.82, 0, -0.14);
  parts.push(moundSub);

  // Cục đất sét nâu đỏ rời rải tự nhiên quanh miệng huyệt & chân đống đất
  for (let i = 0; i < 32; i++) {
    const cl = new THREE.DodecahedronGeometry(0.040 + rng() * 0.048, 0);
    cl.scale(1.25, 0.56 + rng() * 0.22, 0.92);
    const onMound = i >= 18;
    if (onMound) {
      const lx = 0.62 + rng() * 0.82;
      const lz = -0.68 + rng() * 1.48;
      cl.translate(lx, 0.04 + rng() * 0.14, lz);
    } else {
      const a = (i / 18) * Math.PI * 2 + rng() * 0.35;
      const rx = 0.66 + rng() * 0.56;
      const rz = 1.12 + rng() * 0.44;
      cl.translate(Math.cos(a) * rx, 0.018 + rng() * 0.024, Math.sin(a) * rz);
    }
    const t = 0.72 + rng() * 0.46;
    datMauDinh(cl, (x, y, z, nx, ny, nz, col) => col.setRGB(0.28 * t, 0.13 * t, 0.08 * t));
    parts.push(cl);
  }

  // Rễ cây đất đứt lòi ở vách huyệt
  for (const [rx, ry, rz, dx, dy, dz] of [
    [-0.45, 0.20, -0.44, 0.12, -0.05, 0.04],
    [0.45, 0.21, 0.25, -0.11, -0.06, -0.03],
    [-0.45, 0.16, 0.52, 0.09, -0.03, -0.06],
  ]) {
    parts.push(taoDayLeoKho([
      new THREE.Vector3(rx, ry, rz),
      new THREE.Vector3(rx + dx * 0.55, ry + dy * 0.4, rz + dz * 0.55),
      new THREE.Vector3(rx + dx, ry + dy, rz + dz),
    ], 0.015, 0.004));
  }

  const geo = gopHinhKhoi(parts, true);
  ganUVTriplanar(geo, 1.35);
  const mesh = new THREE.Mesh(geo, layVatLieuDat());
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Xẻng Việt Nam (cán gỗ thẳng gọn gàng) cắm nghiêng tự nhiên vào mặt trước-phải đống đất
  const xeng = taoXengViet();
  xeng.position.set(0.88, 0.20, 0.56);
  xeng.rotation.set(0.36, -0.72, -0.44);
  group.add(xeng);

  // Cuốc Việt Nam: lưỡi cuốc bản rộng găm rõ trên mặt dốc hướng về máy quay, cán ngả tự nhiên!
  const cuoc = taoCuocViet();
  cuoc.position.set(0.72, 0.38, -0.18);
  cuoc.rotation.set(-0.40, -0.88, 0.38);
  group.add(cuoc);

  return group;
}
