import * as THREE from 'three';

// Hướng trăng mặc định (giữ nguyên như bản cũ để khớp hệ đèn của game)
export const HUONG_TRANG = new THREE.Vector3(12, 11.5, -24).normalize();

// ---------------------------------------------------------------------------
// Tiện ích ngẫu nhiên có hạt giống & nhiễu 2D (FBM)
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

function taoNoise2D(seed) {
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

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const hash = (x, y) => perm[(perm[x & 255] + (y & 255)) & 255] / 255;

  function value(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }

  return function fbm(x, y, octaves = 4) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += value(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  };
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// Tiện ích hình học: gộp BufferGeometry, chiếu UV, vát cạnh, biến dạng, màu đỉnh
// ---------------------------------------------------------------------------
function gopHinhKhoi(dsGeo, giuColor = false) {
  const phan = [];
  let coColor = giuColor;
  let tongDinh = 0;

  for (let i = 0; i < dsGeo.length; i++) {
    const goc = dsGeo[i];
    if (!goc) continue;
    const g = goc.index ? goc.toNonIndexed() : goc.clone();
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
      if (g.attributes.color) {
        col.set(g.attributes.color.array, o3);
      } else {
        for (let k = 0; k < pArr.length; k++) col[o3 + k] = 1;
      }
    }
    o3 += pArr.length;
    o2 += uArr.length;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (coColor) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function ganUVHop(geo, tiLe = 1.0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) {
      uv[i * 2] = x * tiLe;
      uv[i * 2 + 1] = z * tiLe;
    } else if (ax >= az) {
      uv[i * 2] = z * tiLe;
      uv[i * 2 + 1] = y * tiLe;
    } else {
      uv[i * 2] = x * tiLe;
      uv[i * 2 + 1] = y * tiLe;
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
    c.setRGB(1, 1, 1);
    const nx = n ? n.getX(i) : 0;
    const ny = n ? n.getY(i) : 1;
    const nz = n ? n.getZ(i) : 0;
    fn(p.getX(i), p.getY(i), p.getZ(i), c, nx, ny, nz, i);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function taoKhoiHop(w, h, d, uvTiLe = 0.72) {
  const g = new THREE.BoxGeometry(w, h, d);
  return ganUVHop(g, uvTiLe);
}

function taoKhoiVat(w, h, d, b = 0.022, uvTiLe = 0.75, mepMe = 0, seed = 0) {
  const bv = Math.min(b, w * 0.22, h * 0.22, d * 0.22);
  const iw = Math.max(0.005, w - 2 * bv);
  const ih = Math.max(0.005, h - 2 * bv);
  const id = Math.max(0.005, d - 2 * bv);

  const shape = new THREE.Shape();
  const hw = iw / 2;
  const hh = ih / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  let geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -id / 2);

  if (mepMe > 0) {
    const fbm = taoNoise2D(seed + 73);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const ex = Math.abs(x) / (w * 0.5);
      const ey = Math.abs(y) / (h * 0.5);
      const ez = Math.abs(z) / (d * 0.5);
      const corner = smoothstep(0.76, 1.0, Math.min(ex, ey) + ez * 0.35);
      const n = fbm(x * 4.3 + y * 3.1, z * 4.7 + seed * 0.13, 2);
      const chip = n > 0.62 ? (n - 0.62) * 2.5 * mepMe * (0.45 + corner * 0.9) : 0;
      p.setXYZ(
        i,
        x - Math.sign(x || 1) * chip,
        y - Math.sign(y || 1) * chip * 0.5,
        z - Math.sign(z || 1) * chip
      );
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return ganUVHop(geo, uvTiLe);
}

function bienDangGeo(geo, fn) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const res = fn(p.getX(i), p.getY(i), p.getZ(i), i);
    if (res) p.setXYZ(i, res[0], res[1], res[2]);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function taoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function taoTexture(canvas, { repeat = false, rx = 1, ry = 1, srgb = true, mipmaps = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.generateMipmaps = mipmaps;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Kho vật liệu & vân bề mặt dùng chung
// ---------------------------------------------------------------------------
const KHO = {
  envNuoc: null,
  voiGach: null,
  daXanh: null,
  gachDo: null,
  ngoi: null,
  goMuc: null,
  sat: null,
  voCay: null,
  coCutout: null,
  laMucCutout: null,
  laDaCutout: null,
  laDaiCutout: null,
  laTreCutout: null,
  laCauCutout: null,
  luyTreXa: null,
  nuocVung: null,
  datNgoai: null,
  suongTex: null,
  denHalo: null,
  beTong: null,
  gocRa: null,
  hoaGao: null,
  rePhu: null,
};

// Bộ tải ảnh bề mặt thật dùng chung (chưa tải xong hoặc hỏng thì giữ màu cũ, không lỗi)
const _anhCache = new Map();
const _bumpCache = new Map();
const _texLoader = new THREE.TextureLoader();

function taoBumpXamTuAnh(img, key, { repeat = true, rx = 1, ry = 1, contrast = 1.4, size = 512 } = {}) {
  let baseCanvas = _bumpCache.get(key);
  if (!baseCanvas) {
    baseCanvas = taoCanvas(size, size);
    const ctx = baseCanvas.getContext('2d');
    ctx.drawImage(img, 0, 0, size, size);
    const id = ctx.getImageData(0, 0, size, size);
    const d = id.data;
    const lum = new Float32Array(size * size);
    let sum = 0;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      lum[p] = l;
      sum += l;
    }
    const mean = sum / (size * size);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const v = clamp(128 + (lum[p] - mean) * contrast, 8, 248);
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    _bumpCache.set(key, baseCanvas);
  }
  const btex = new THREE.CanvasTexture(baseCanvas);
  btex.colorSpace = THREE.NoColorSpace;
  btex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  btex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) btex.repeat.set(rx, ry);
  btex.anisotropy = 4;
  btex.needsUpdate = true;
  return btex;
}

function taiAnhBeMat(tenFile, onReady) {
  let entry = _anhCache.get(tenFile);
  if (!entry) {
    entry = { tex: null, failed: false, wait: [] };
    _anhCache.set(tenFile, entry);
    const url = new URL(`./be_mat/${tenFile}`, import.meta.url).href;
    _texLoader.load(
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

function ganAnhBeMat(mat, tenFile, {
  rx = 1,
  ry = 1,
  repeat = true,
  bumpScale = 0.032,
  bumpContrast = 1.4,
  bumpSize = 512,
  tintLoaded = 0xffffff,
  onLoaded = null,
} = {}) {
  taiAnhBeMat(tenFile, (srcTex) => {
    const tex = (rx === 1 && ry === 1 && repeat) ? srcTex : srcTex.clone();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeat) tex.repeat.set(rx, ry);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    mat.map = tex;
    mat.color.setHex(tintLoaded);
    if (bumpScale > 0 && srcTex.image) {
      mat.bumpMap = taoBumpXamTuAnh(srcTex.image, tenFile, { repeat, rx, ry, contrast: bumpContrast, size: bumpSize });
      mat.bumpScale = bumpScale;
    }
    mat.roughnessMap = null;
    mat.needsUpdate = true;
    if (onLoaded) onLoaded(srcTex);
  });
}

// Bản đồ phản chiếu rất dịu để vũng nước TỐI, không loá trắng thành mảng
function layEnvNuoc() {
  if (KHO.envNuoc) return KHO.envNuoc;
  const w = 128;
  const h = 64;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#04070a');
  g.addColorStop(0.40, '#081018');
  g.addColorStop(0.50, '#0e1922');
  g.addColorStop(0.56, '#050809');
  g.addColorStop(1.0, '#020304');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const uMoon = (Math.atan2(HUONG_TRANG.z, HUONG_TRANG.x) / (Math.PI * 2) + 0.5) * w;
  const vMoon = (0.5 - Math.asin(clamp(HUONG_TRANG.y, -1, 1)) / Math.PI) * h;
  const halo = ctx.createRadialGradient(uMoon, vMoon, 0.5, uMoon, vMoon, 9);
  halo.addColorStop(0.0, 'rgba(92, 114, 136, 0.28)');
  halo.addColorStop(0.5, 'rgba(34, 48, 64, 0.10)');
  halo.addColorStop(1.0, 'rgba(10, 18, 26, 0.0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(uMoon, vMoon, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  KHO.envNuoc = tex;
  return KHO.envNuoc;
}

// Vẽ vân đá xanh Việt Nam cũ có rêu mốc và vệt nước mưa
function veDaXanhLenCanvas(ctx, ctxBump, ctxRough, w, h, seed, {
  baseRGB = [122, 128, 122],
  mossAmt = 0.28,
  crackCount = 8,
  streakAmt = 0.45,
  mossBottom = false,
} = {}) {
  const fbm = taoNoise2D(seed);
  const fbm2 = taoNoise2D(seed + 137);
  const rng = taoRng(seed + 911);
  const imgC = ctx.createImageData(w, h);
  const imgB = ctxBump ? ctxBump.createImageData(w, h) : null;
  const imgR = ctxRough ? ctxRough.createImageData(w, h) : null;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n1 = fbm(u * 5.6, v * 5.6, 3);
      const n2 = fbm2(u * 18.0, v * 18.0, 2);
      const grit = (rng() - 0.5) * 18;

      const wobbleU = u + (n2 - 0.5) * 0.04;
      const drip = fbm(wobbleU * 12.0 + 1.1, v * 2.0, 3);
      const streak = streakAmt * smoothstep(0.48, 0.80, drip) * smoothstep(0.95, 0.08, v);

      const lum = (n1 - 0.5) * 34 + (n2 - 0.5) * 24 + grit - streak * 32;
      let r = baseRGB[0] + lum;
      let g = baseRGB[1] + lum * 1.02;
      let b = baseRGB[2] + lum * 0.98;

      let mossMask = fbm2(u * 9.5 + 3.2, v * 9.5 + 1.6, 3);
      if (mossBottom) mossMask += smoothstep(0.58, 1.0, v) * 0.34;
      const moss = clamp(smoothstep(0.64 - mossAmt * 0.14, 0.84, mossMask) * mossAmt * 1.35, 0, 0.72);
      if (moss > 0.01) {
        r = lerp(r, 64 + n2 * 18, moss);
        g = lerp(g, 76 + n2 * 20, moss);
        b = lerp(b, 50 + n2 * 12, moss);
      }

      const idx = (y * w + x) * 4;
      imgC.data[idx] = clamp(r, 24, 210);
      imgC.data[idx + 1] = clamp(g, 26, 214);
      imgC.data[idx + 2] = clamp(b, 24, 206);
      imgC.data[idx + 3] = 255;

      if (imgB) {
        const bh = clamp(132 + (n1 - 0.5) * 64 + (n2 - 0.5) * 58 + grit * 1.4, 12, 246);
        imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bh;
        imgB.data[idx + 3] = 255;
      }
      if (imgR) {
        const rv = clamp(222 + (n2 - 0.5) * 26 + moss * 22 - streak * 28, 155, 252);
        imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = rv;
        imgR.data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(imgC, 0, 0);
  if (ctxBump) ctxBump.putImageData(imgB, 0, 0);
  if (ctxRough) ctxRough.putImageData(imgR, 0, 0);

  for (let c = 0; c < crackCount; c++) {
    let cx = w * (0.12 + rng() * 0.76);
    let cy = h * (0.12 + rng() * 0.76);
    let ang = rng() * Math.PI * 2;
    const steps = 6 + Math.floor(rng() * 8);
    ctx.save();
    ctx.strokeStyle = 'rgba(38, 40, 34, 0.30)';
    ctx.lineWidth = 0.8 + rng() * 0.7;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    if (ctxBump) {
      ctxBump.save();
      ctxBump.strokeStyle = 'rgba(28, 28, 28, 0.55)';
      ctxBump.lineWidth = 1.4;
      ctxBump.beginPath();
      ctxBump.moveTo(cx, cy);
    }
    for (let s = 0; s < steps; s++) {
      ang += (rng() - 0.5) * 1.15;
      cx = clamp(cx + Math.cos(ang) * (4 + rng() * 7), 8, w - 8);
      cy = clamp(cy + Math.sin(ang) * (4 + rng() * 7), 8, h - 8);
      ctx.lineTo(cx, cy);
      if (ctxBump) ctxBump.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.restore();
    if (ctxBump) {
      ctxBump.stroke();
      ctxBump.restore();
    }
  }
}

// Tường vôi vàng nhạt ố mốc, vài chỗ tróc lộ gạch (dùng ảnh thật be_mat/voi.jpg)
function layVatLieuVoiGach() {
  if (KHO.voiGach) return KHO.voiGach;
  KHO.voiGach = new THREE.MeshPhysicalMaterial({
    color: 0xa29472,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.10,
    vertexColors: true,
  });
  ganAnhBeMat(KHO.voiGach, 'voi.jpg', {
    bumpScale: 0.028,
    bumpContrast: 1.5,
  });
  return KHO.voiGach;
}

// Vật liệu gạch Bát Tràng đỏ mòn (dùng ảnh thật be_mat/gach.jpg)
function layVatLieuGachDo() {
  if (KHO.gachDo) return KHO.gachDo;
  KHO.gachDo = new THREE.MeshPhysicalMaterial({
    color: 0x764334,
    roughness: 0.94,
    metalness: 0.0,
    specularIntensity: 0.13,
    vertexColors: false,
  });
  ganAnhBeMat(KHO.gachDo, 'gach.jpg', {
    bumpScale: 0.028,
    bumpContrast: 1.55,
  });
  return KHO.gachDo;
}

// Vật liệu ngói âm dương / mũi hài đất nung cũ rêu (dùng ảnh thật be_mat/ngoi.jpg)
function layVatLieuNgoi() {
  if (KHO.ngoi) return KHO.ngoi;
  KHO.ngoi = new THREE.MeshPhysicalMaterial({
    color: 0x7c4635,
    roughness: 0.92,
    metalness: 0.0,
    specularIntensity: 0.15,
  });
  ganAnhBeMat(KHO.ngoi, 'ngoi.jpg', {
    bumpScale: 0.032,
    bumpContrast: 1.5,
  });
  return KHO.ngoi;
}

// Đá xanh Ninh Bình / đá xám cũ cho bia lớn, bệ, bát hương (dùng ảnh thật be_mat/da.jpg)
function layVatLieuDaXanh() {
  if (KHO.daXanh) return KHO.daXanh;
  KHO.daXanh = new THREE.MeshPhysicalMaterial({
    color: 0x828882,
    roughness: 0.93,
    metalness: 0.0,
    specularIntensity: 0.15,
    vertexColors: true,
  });
  ganAnhBeMat(KHO.daXanh, 'da.jpg', {
    bumpScale: 0.030,
    bumpContrast: 1.45,
  });
  return KHO.daXanh;
}

// Gỗ lim cũ mục (cửa bức bàn miếu, kèo mái)
function layVatLieuGoMuc() {
  if (KHO.goMuc) return KHO.goMuc;
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const cb = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const btx = cb.getContext('2d');
  const fbm = taoNoise2D(727);
  const imgC = ctx.createImageData(sz, sz);
  const imgB = btx.createImageData(sz, sz);

  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const grain = fbm(u * 26 + fbm(u * 4, v * 4, 2) * 1.4, v * 3.2, 3);
      const rot = smoothstep(0.66, 0.95, v) * fbm(u * 9 + 1.1, v * 5 + 2.3, 2);
      const r = lerp(84 + (grain - 0.5) * 34, 48, rot * 0.7);
      const g = lerp(56 + (grain - 0.5) * 24, 44, rot * 0.7);
      const b = lerp(38 + (grain - 0.5) * 18, 34, rot * 0.7);
      const i = (y * sz + x) * 4;
      imgC.data[i] = clamp(r, 16, 138);
      imgC.data[i + 1] = clamp(g, 14, 108);
      imgC.data[i + 2] = clamp(b, 12, 84);
      imgC.data[i + 3] = 255;

      const bv = clamp(128 + (grain - 0.5) * 110 - rot * 45, 10, 248);
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = bv;
      imgB.data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgC, 0, 0);
  btx.putImageData(imgB, 0, 0);

  KHO.goMuc = new THREE.MeshPhysicalMaterial({
    map: taoTexture(cc, { repeat: true, srgb: true }),
    bumpMap: taoTexture(cb, { repeat: true, srgb: false }),
    bumpScale: 0.036,
    roughness: 0.95,
    metalness: 0.0,
    specularIntensity: 0.12,
    vertexColors: true,
  });
  return KHO.goMuc;
}

// Sắt cũ rỉ sét (cánh cổng, song rào, thân đèn bão)
function layVatLieuSat() {
  if (KHO.sat) return KHO.sat;
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const cb = taoCanvas(sz, sz);
  const cr = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const btx = cb.getContext('2d');
  const rtx = cr.getContext('2d');
  const fbm = taoNoise2D(709);
  const fbm2 = taoNoise2D(761);

  const imgC = ctx.createImageData(sz, sz);
  const imgB = btx.createImageData(sz, sz);
  const imgR = rtx.createImageData(sz, sz);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const v = y / sz;
      const n = fbm(u * 10, v * 10, 4);
      const streak = fbm2(u * 18 + 2.4, v * 4.2 + 1.1, 3);
      const rust = clamp(smoothstep(0.42, 0.78, streak * 0.62 + n * 0.45), 0, 1);
      const r = lerp(48 + n * 22, 108 + n * 32, rust);
      const g = lerp(52 + n * 22, 56 + n * 18, rust);
      const b = lerp(56 + n * 24, 38 + n * 14, rust);
      const i = (y * sz + x) * 4;
      imgC.data[i] = clamp(r, 22, 165);
      imgC.data[i + 1] = clamp(g, 22, 118);
      imgC.data[i + 2] = clamp(b, 20, 104);
      imgC.data[i + 3] = 255;
      const bv = clamp(120 + (n - 0.5) * 65 + rust * 75, 10, 248);
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = bv;
      imgB.data[i + 3] = 255;
      const rv = clamp(150 + rust * 88 + (n - 0.5) * 28, 120, 250);
      imgR.data[i] = imgR.data[i + 1] = imgR.data[i + 2] = rv;
      imgR.data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgC, 0, 0);
  btx.putImageData(imgB, 0, 0);
  rtx.putImageData(imgR, 0, 0);

  KHO.sat = new THREE.MeshStandardMaterial({
    map: taoTexture(cc, { repeat: true, rx: 1, ry: 2, srgb: true }),
    bumpMap: taoTexture(cb, { repeat: true, rx: 1, ry: 2, srgb: false }),
    bumpScale: 0.024,
    roughnessMap: taoTexture(cr, { repeat: true, rx: 1, ry: 2, srgb: false }),
    roughness: 0.80,
    metalness: 0.48,
    envMap: layEnvNuoc(),
    envMapIntensity: 0.25,
  });
  return KHO.sat;
}

// Vỏ cây nứt trung tính (pha màu đỉnh để tách cây gạo xám gai, cây đại trắng mốc, cây đa nâu thẫm, thân tre xanh ô-liu, thân cau bạc!)
function layVatLieuVoCay() {
  if (KHO.voCay) return KHO.voCay;
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const cb = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const btx = cb.getContext('2d');
  const fbm = taoNoise2D(821);
  const fbm2 = taoNoise2D(877);

  const imgC = ctx.createImageData(sz, sz);
  const imgB = btx.createImageData(sz, sz);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const v = y / sz;
      const warp = fbm(u * 4.0, v * 1.8, 2) * 0.15;
      const nLong = fbm(u * 20.0 + warp * 6.0, v * 2.8 + warp * 1.5, 2);
      const nCrack = fbm2(u * 30.0 + warp * 7.0, v * 3.6, 2);
      const fissure = smoothstep(0.42, 0.20, nCrack);

      const lum = (132 + nLong * 58) * (1 - fissure * 0.48);
      const i = (y * sz + x) * 4;
      imgC.data[i] = clamp(lum * 1.02, 34, 224);
      imgC.data[i + 1] = clamp(lum * 0.99, 32, 220);
      imgC.data[i + 2] = clamp(lum * 0.94, 28, 212);
      imgC.data[i + 3] = 255;

      const bv = clamp(128 + (nLong - 0.5) * 98 - fissure * 108, 12, 248);
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = bv;
      imgB.data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgC, 0, 0);
  btx.putImageData(imgB, 0, 0);

  KHO.voCay = new THREE.MeshPhysicalMaterial({
    map: taoTexture(cc, { repeat: true, rx: 1, ry: 2, srgb: true }),
    bumpMap: taoTexture(cb, { repeat: true, rx: 1, ry: 2, srgb: false }),
    bumpScale: 0.062,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.10,
    vertexColors: true,
    side: THREE.FrontSide,
  });
  return KHO.voCay;
}

// Bê tông cũ xám mốc cho cột điện nông thôn
function layVatLieuBeTong() {
  if (KHO.beTong) return KHO.beTong;
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const fbm = taoNoise2D(1031);
  const img = ctx.createImageData(sz, sz);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const n = fbm((x / sz) * 10, (y / sz) * 6, 3);
      const streak = fbm((x / sz) * 16, (y / sz) * 2.5, 2);
      const lum = clamp(142 + (n - 0.5) * 28 - smoothstep(0.55, 0.88, streak) * 14, 82, 192);
      const i = (y * sz + x) * 4;
      img.data[i] = lum;
      img.data[i + 1] = lum * 1.01;
      img.data[i + 2] = lum * 0.97;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  KHO.beTong = new THREE.MeshStandardMaterial({
    map: taoTexture(cc, { repeat: true, srgb: true }),
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  });
  return KHO.beTong;
}

// Cỏ may & cỏ gà úa (alpha cutout, sáng vừa để nhìn rõ từng khóm dưới trăng)
function layVatLieuCoCutout() {
  if (KHO.coCutout) return KHO.coCutout;
  const w = 256;
  const h = 256;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rng = taoRng(1303);

  // Lá cỏ gà úa rủ mềm
  for (let i = 0; i < 34; i++) {
    const bx = w * (0.08 + rng() * 0.84);
    const by = h;
    const bh = h * (0.30 + rng() * 0.54);
    const bend = (rng() - 0.5) * 120 + (bx - w / 2) * 0.36;
    const bw = 5 + rng() * 7;
    const dry = rng() > 0.36;

    const grad = ctx.createLinearGradient(bx, by, bx + bend * 0.8, by - bh);
    if (dry) {
      grad.addColorStop(0, 'rgba(72, 58, 36, 1)');
      grad.addColorStop(0.50, 'rgba(138, 114, 68, 1)');
      grad.addColorStop(1, 'rgba(176, 148, 92, 1)');
    } else {
      grad.addColorStop(0, 'rgba(48, 58, 34, 1)');
      grad.addColorStop(0.52, 'rgba(92, 108, 62, 1)');
      grad.addColorStop(1, 'rgba(126, 134, 78, 1)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.55, by);
    ctx.quadraticCurveTo(bx + bend * 0.28 - bw * 0.35, by - bh * 0.58, bx + bend, by - bh);
    ctx.quadraticCurveTo(bx + bend * 0.28 + bw * 0.35, by - bh * 0.58, bx + bw * 0.55, by);
    ctx.closePath();
    ctx.fill();
  }

  // Bông cỏ may mảnh màu nâu tím úa vươn cao đặc trưng bờ đê/nghĩa trang Việt Nam
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.22 + rng() * 0.56);
    const bh = h * (0.76 + rng() * 0.20);
    const tx = bx + (rng() - 0.5) * 44;
    ctx.strokeStyle = 'rgba(138, 114, 78, 0.96)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(bx, h);
    ctx.quadraticCurveTo((bx + tx) * 0.5, h - bh * 0.55, tx, h - bh);
    ctx.stroke();

    // Cụm gai hạt cỏ may mảnh đầu ngọn
    ctx.fillStyle = 'rgba(118, 86, 62, 0.96)';
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI * 0.5 + (k - 2) * 0.32;
      ctx.beginPath();
      ctx.ellipse(tx + Math.cos(a) * 10, h - bh + Math.sin(a) * 8, 9, 2.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  KHO.coCutout = new THREE.MeshPhysicalMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.34,
    side: THREE.FrontSide,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.06,
    color: 0xd0d0b2,
  });
  return KHO.coCutout;
}

// Gốc rạ ruộng lúa đã gặt
function layVatLieuGocRa() {
  if (KHO.gocRa) return KHO.gocRa;
  const w = 128;
  const h = 128;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rng = taoRng(1381);

  for (let i = 0; i < 16; i++) {
    const bx = w * (0.18 + rng() * 0.64);
    const bh = h * (0.34 + rng() * 0.36);
    const tilt = (rng() - 0.5) * 32;
    ctx.strokeStyle = rng() > 0.4 ? 'rgba(164, 134, 78, 1)' : 'rgba(128, 102, 58, 1)';
    ctx.lineWidth = 4.5 + rng() * 2.5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(bx, h);
    ctx.lineTo(bx + tilt, h - bh);
    ctx.stroke();
  }

  KHO.gocRa = new THREE.MeshStandardMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.36,
    side: THREE.FrontSide,
    roughness: 0.96,
    metalness: 0.0,
    color: 0xd6c69c,
  });
  return KHO.gocRa;
}

// Lá mục rụng trên nền sân
function layVatLieuLaMucCutout() {
  if (KHO.laMucCutout) return KHO.laMucCutout;
  const w = 256;
  const h = 256;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rng = taoRng(1429);

  for (let i = 0; i < 9; i++) {
    const lx = w * (0.20 + rng() * 0.60);
    const ly = h * (0.20 + rng() * 0.60);
    const ang = rng() * Math.PI * 2;
    const len = 34 + rng() * 44;
    const wid = len * (0.32 + rng() * 0.16);
    const tone = rng();
    const col = tone < 0.33 ? '#6b4929' : tone < 0.66 ? '#856034' : '#735a34';

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(38, 24, 14, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, 0);
    ctx.lineTo(len * 0.45, 0);
    ctx.stroke();
    ctx.restore();
  }

  KHO.laMucCutout = new THREE.MeshStandardMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.40,
    side: THREE.DoubleSide,
    roughness: 0.94,
    metalness: 0.0,
    color: 0xd4c4a8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return KHO.laMucCutout;
}

// Tán lá tre mảnh bay lả tả đặc trưng Việt Nam
function layVatLieuLaTreCutout() {
  if (KHO.laTreCutout) return KHO.laTreCutout;
  const w = 256;
  const h = 256;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rng = taoRng(1517);

  // Vài nhánh nhỏ mang chùm lá tre nhọn thon rủ xuống
  const veChum = (ox, oy, dirAng, n) => {
    ctx.strokeStyle = 'rgba(72, 82, 50, 0.96)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(dirAng) * 62, oy + Math.sin(dirAng) * 62);
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const a = dirAng + (rng() - 0.5) * 1.45;
      const t = 0.25 + rng() * 0.78;
      const lx = ox + Math.cos(dirAng) * (62 * t);
      const ly = oy + Math.sin(dirAng) * (62 * t);
      const len = 34 + rng() * 34;
      const wid = 4.5 + rng() * 3.5;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a);
      ctx.fillStyle = rng() > 0.28 ? 'rgba(76, 98, 56, 0.98)' : 'rgba(108, 112, 62, 0.96)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  };

  veChum(128, 224, -Math.PI * 0.52, 16);
  veChum(110, 178, -Math.PI * 0.76, 14);
  veChum(146, 176, -Math.PI * 0.24, 14);
  veChum(92, 134, -Math.PI * 0.88, 11);
  veChum(162, 130, -Math.PI * 0.14, 11);

  KHO.laTreCutout = new THREE.MeshStandardMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.0,
    color: 0xc2d0a8,
  });
  return KHO.laTreCutout;
}

// Tàu cau hình lông chim mảnh thanh thoát (sáng vừa đủ để không chìm vào trời đêm!)
function layVatLieuLaCauCutout() {
  if (KHO.laCauCutout) return KHO.laCauCutout;
  const w = 128;
  const h = 384;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(116, 138, 84, 0.98)';
  ctx.lineWidth = 6.0;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.lineTo(w / 2, 10);
  ctx.stroke();

  const pairs = 20;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = lerp(h - 28, 20, t);
    const len = Math.sin(t * Math.PI * 0.92 + 0.16) * 56 + 10;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(w / 2, y);
      ctx.rotate(s * (-0.50 - t * 0.22));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(98, 128, 72, 0.98)' : 'rgba(122, 148, 86, 0.98)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * len * 0.5, -7.2, s * len, 2.2);
      ctx.quadraticCurveTo(s * len * 0.5, 5.8, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  KHO.laCauCutout = new THREE.MeshStandardMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.30,
    side: THREE.DoubleSide,
    roughness: 0.90,
    metalness: 0.0,
    color: 0xd8e8bc,
  });
  return KHO.laCauCutout;
}

// Chùm lá cây đa (bầu dục nhỏ dày vừa, thoáng ánh trăng xuyên qua)
function layVatLieuLaDaCutout() {
  if (KHO.laDaCutout) return KHO.laDaCutout;
  const w = 256;
  const h = 256;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rng = taoRng(1621);

  for (let i = 0; i < 36; i++) {
    const rad = Math.pow(rng(), 0.7) * 96;
    const ang = rng() * Math.PI * 2;
    const lx = w / 2 + Math.cos(ang) * rad;
    const ly = h / 2 + Math.sin(ang) * rad * 0.78;
    const la = ang + (rng() - 0.5) * 1.1;
    const len = 26 + rng() * 24;
    const wid = 10 + rng() * 8;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(la);
    ctx.fillStyle = rng() > 0.3 ? 'rgba(56, 74, 42, 0.98)' : 'rgba(78, 86, 48, 0.96)';
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.5, wid * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  KHO.laDaCutout = new THREE.MeshStandardMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.0,
    color: 0xbac69e,
  });
  return KHO.laDaCutout;
}

// Chùm lá cây đại thưa đầu cành (lá dài thuôn mọc xoè hoa thị đặc trưng)
function layVatLieuLaDaiCutout() {
  if (KHO.laDaiCutout) return KHO.laDaiCutout;
  const w = 256;
  const h = 256;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const count = 8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2;
    const len = 92 + (i % 2) * 16;
    const wid = 18;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(a);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(78, 88, 52, 0.98)' : 'rgba(64, 78, 46, 0.98)';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.quadraticCurveTo(len * 0.58, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.58, wid, 10, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 134, 96, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(len * 0.9, 0);
    ctx.stroke();
    ctx.restore();
  }

  KHO.laDaiCutout = new THREE.MeshStandardMaterial({
    map: taoTexture(c, { srgb: true }),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
    color: 0xbcc49c,
  });
  return KHO.laDaiCutout;
}

// Dải luỹ tre làng, hàng cau và mái nhà quê Bắc Bộ mờ dần ở chân trời (thay thế bìa cắt tam giác bản cũ!)
function layVatLieuLuyTreXa() {
  if (KHO.luyTreXa) return KHO.luyTreXa;
  const w = 1024;
  const h = 256;
  const c = taoCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rng = taoRng(1877);

  // Dải sương chân trời đồng bằng phẳng nhẹ (màu xanh xám đêm hòa FogExp2(0x16222f))
  const bg = ctx.createLinearGradient(0, h - 78, 0, h);
  bg.addColorStop(0.0, 'rgba(20, 30, 42, 0.0)');
  bg.addColorStop(0.35, 'rgba(16, 25, 35, 0.85)');
  bg.addColorStop(1.0, 'rgba(18, 28, 38, 1.0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h - 78, w, 78);

  // Vẽ lặp tuần hoàn cả ở x-w và x+w để nối liền 360° không vết ghép
  const veBuiTre = (cx, scaleH, alpha) => {
    for (const shift of [0, -w, w]) {
      const bx = cx + shift;
      if (bx < -160 || bx > w + 160) continue;
      // Thân tre mảnh cong ngả sang hai bên
      const culms = 9 + Math.floor(rng() * 5);
      for (let i = 0; i < culms; i++) {
        const lean = (i / (culms - 1) - 0.5) * 1.1 + (rng() - 0.5) * 0.25;
        const ch = (95 + rng() * 90) * scaleH;
        const tx = bx + lean * ch * 0.55;
        const ty = h - 18 - ch;
        ctx.strokeStyle = `rgba(14, 22, 30, ${(alpha * 0.88).toFixed(2)})`;
        ctx.lineWidth = 2.0 + rng() * 1.4;
        ctx.beginPath();
        ctx.moveTo(bx + (rng() - 0.5) * 18, h - 12);
        ctx.quadraticCurveTo(bx + lean * ch * 0.22, h - 16 - ch * 0.6, tx, ty);
        ctx.stroke();

        // Tán lá tre mềm lông chim mờ dần (nhiều nét mảnh rủ, KHÔNG bầu dục đặc!)
        const plumes = 7 + Math.floor(rng() * 6);
        for (let p = 0; p < plumes; p++) {
          const t = 0.42 + rng() * 0.58;
          const px = lerp(bx, tx, t * t);
          const py = h - 16 - ch * t;
          const pr = 16 + rng() * 24;
          const pa = lean >= 0 ? 0.1 + rng() * 0.7 : Math.PI - 0.1 - rng() * 0.7;
          ctx.fillStyle = `rgba(15, 24, 33, ${(alpha * (0.42 + rng() * 0.34)).toFixed(2)})`;
          for (let f = 0; f < 4; f++) {
            const fa = pa + (rng() - 0.5) * 1.1;
            ctx.save();
            ctx.translate(px + (rng() - 0.5) * 14, py + (rng() - 0.5) * 10);
            ctx.rotate(fa);
            ctx.beginPath();
            ctx.ellipse(pr * 0.4, 0, pr * 0.6, 3.2 + rng() * 3.0, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }
  };

  const veCau = (cx, ch, alpha) => {
    for (const shift of [0, -w, w]) {
      const bx = cx + shift;
      if (bx < -80 || bx > w + 80) continue;
      const curve = (rng() - 0.5) * 18;
      const tx = bx + curve;
      const ty = h - 18 - ch;
      ctx.strokeStyle = `rgba(14, 21, 29, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(bx, h - 12);
      ctx.quadraticCurveTo(bx + curve * 0.35, h - 16 - ch * 0.55, tx, ty);
      ctx.stroke();

      // 7 tàu cau xoè mảnh cong rủ
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI + (k / 6) * Math.PI * 1.25 - 0.15;
        const fl = 22 + rng() * 14;
        const ex = tx + Math.cos(a) * fl;
        const ey = ty + Math.sin(a) * fl * 0.65 + 10;
        ctx.strokeStyle = `rgba(15, 23, 31, ${(alpha * 0.92).toFixed(2)})`;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + ex) * 0.5, ty + Math.sin(a) * fl * 0.5 - 8, ex, ey);
        ctx.stroke();
      }
    }
  };

  const veMaiNha = (cx, mw, mh, alpha) => {
    for (const shift of [0, -w, w]) {
      const bx = cx + shift;
      if (bx < -120 || bx > w + 120) continue;
      // Thân tường thấp + mái ngói dốc hơi cong nhẹ kiểu nhà quê Bắc Bộ
      ctx.fillStyle = `rgba(16, 25, 34, ${(alpha * 0.85).toFixed(2)})`;
      ctx.fillRect(bx - mw * 0.42, h - 22 - mh * 0.48, mw * 0.84, mh * 0.48);
      ctx.fillStyle = `rgba(13, 20, 28, ${(alpha * 0.95).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(bx - mw * 0.54, h - 22 - mh * 0.45);
      ctx.lineTo(bx - mw * 0.34, h - 22 - mh);
      ctx.lineTo(bx + mw * 0.34, h - 22 - mh);
      ctx.lineTo(bx + mw * 0.54, h - 22 - mh * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  };

  // Lớp bụi tre xa mờ + mái nhà làng ẩn hiện + vài cụm gần hơn + hàng cau điểm xuyết
  for (let i = 0; i < 16; i++) veBuiTre(i * (w / 16) + rng() * 30, 0.65 + rng() * 0.30, 0.45 + rng() * 0.22);
  for (let i = 0; i < 7; i++) veMaiNha(70 + i * 145 + (rng() - 0.5) * 45, 38 + rng() * 22, 24 + rng() * 14, 0.78);
  for (let i = 0; i < 12; i++) veBuiTre(rng() * w, 0.78 + rng() * 0.34, 0.65 + rng() * 0.22);
  for (let i = 0; i < 12; i++) veCau(rng() * w, 105 + rng() * 68, 0.72 + rng() * 0.20);

  // Làm mờ dịu dần xuống sương chân trời
  KHO.luyTreXa = new THREE.MeshBasicMaterial({
    map: taoTexture(c, { repeat: true, rx: 4, ry: 1, srgb: true }),
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    color: 0xd0dcec,
  });
  return KHO.luyTreXa;
}

// Vũng nước TỐI và NHỎ (KHÔNG loá trắng/xám sữa thành mảng!)
function layVatLieuNuocVung() {
  if (KHO.nuocVung) return KHO.nuocVung;
  const sz = 128;
  const ca = taoCanvas(sz, sz);
  const cb = taoCanvas(sz, sz);
  const actx = ca.getContext('2d');
  const bctx = cb.getContext('2d');
  const fbm = taoNoise2D(1801);
  const fbm2 = taoNoise2D(1847);

  const imgA = actx.createImageData(sz, sz);
  const imgB = bctx.createImageData(sz, sz);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const v = y / sz;
      const r = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2);
      const edgeN = (fbm(u * 4.5 + 1.2, v * 4.5 + 3.4, 2) - 0.5) * 0.52;
      const a = smoothstep(0.94, 0.44, r + edgeN);
      const ripple = fbm2(u * 12.0, v * 12.0, 2);
      const i = (y * sz + x) * 4;
      const av = Math.round(clamp(a * 175, 0, 255));
      imgA.data[i] = imgA.data[i + 1] = imgA.data[i + 2] = av;
      imgA.data[i + 3] = 255;
      const bv = Math.round(clamp(128 + (ripple - 0.5) * 28, 80, 180));
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = bv;
      imgB.data[i + 3] = 255;
    }
  }
  actx.putImageData(imgA, 0, 0);
  bctx.putImageData(imgB, 0, 0);

  KHO.nuocVung = new THREE.MeshPhysicalMaterial({
    color: 0x05080b,
    alphaMap: taoTexture(ca, { srgb: false }),
    bumpMap: taoTexture(cb, { repeat: true, rx: 2, ry: 2, srgb: false }),
    bumpScale: 0.005,
    roughness: 0.58,
    metalness: 0.0,
    specularIntensity: 0.08,
    envMap: layEnvNuoc(),
    envMapIntensity: 0.08,
    transparent: true,
    opacity: 0.50,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return KHO.nuocVung;
}

// Vật liệu đất/cỏ/ruộng lặp chi tiết cho ngoài cổng (dùng ảnh thật be_mat/dat.jpg)
function layVatLieuDatNgoai() {
  if (KHO.datNgoai) return KHO.datNgoai;
  KHO.datNgoai = new THREE.MeshPhysicalMaterial({
    color: 0xd8d6ce,
    roughness: 0.97,
    metalness: 0.0,
    specularIntensity: 0.06,
    vertexColors: true,
  });
  ganAnhBeMat(KHO.datNgoai, 'dat.jpg', {
    rx: 76,
    ry: 76,
    bumpScale: 0.048,
    bumpContrast: 1.4,
  });
  return KHO.datNgoai;
}

// ---------------------------------------------------------------------------
// Hàm tạo mái ngói âm dương cong nhẹ (đầu đao gọn, ngói ống bịt đầu đặc chắc!)
// ---------------------------------------------------------------------------
function taoMaiNgoiVietNam({
  rongX = 4.0,
  sauZ = 3.8,
  caoMai = 1.05,
  doVong = 0.14,
  nangGoc = 0.12,
  caoDay = 2.4,
  soCotNgoi = 20,
  laCong = false,
} = {}) {
  const halfX = rongX / 2;
  const halfZ = sauZ / 2;
  const ridgeHalfX = laCong ? halfX * 0.96 : Math.max(0.28, halfX - halfZ * 0.56);

  const heightAt = (x, z) => {
    const az = Math.abs(z);
    const ax = Math.abs(x);
    let tSlope;
    if (laCong) {
      tSlope = clamp(az / halfZ, 0, 1);
    } else {
      const tz = az / halfZ;
      const tx = ax > ridgeHalfX ? (ax - ridgeHalfX) / Math.max(0.01, halfX - ridgeHalfX) : 0;
      tSlope = clamp(Math.max(tz, tx), 0, 1);
    }
    const sag = Math.pow(1 - tSlope, 1.38) * caoMai - Math.sin(tSlope * Math.PI) * doVong * caoMai;
    const cornerX = smoothstep(0.66, 1.0, ax / halfX);
    const cornerZ = smoothstep(0.66, 1.0, az / halfZ);
    return caoDay + sag + cornerX * cornerZ * nangGoc;
  };

  // Nền ván mái ôm khít đúng dưới lớp ngói (không chìa ván rộng như mũi thuyền!)
  const deckGeo = new THREE.PlaneGeometry(rongX - 0.04, sauZ - 0.04, 14, 10);
  deckGeo.rotateX(-Math.PI / 2);
  bienDangGeo(deckGeo, (x, y, z) => [x, heightAt(x, z) - 0.025, z]);

  const underGeo = new THREE.PlaneGeometry(rongX - 0.06, sauZ - 0.06, 10, 8);
  underGeo.rotateX(Math.PI / 2);
  bienDangGeo(underGeo, (x, y, z) => [x, heightAt(x, z) - 0.08, z]);

  // Bờ nóc ngồi khít sát đỉnh mái (không hở lơ lửng kiểu quả chuối!)
  const ridgePts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const rx = lerp(-ridgeHalfX, ridgeHalfX, t);
    const endLift = Math.pow(Math.max(0, Math.abs(t - 0.5) * 2), 3.0) * (laCong ? 0.065 : 0.035);
    ridgePts.push(new THREE.Vector3(rx, heightAt(rx, 0) + 0.025 + endLift, 0));
  }
  const ridgeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridgePts), 10, 0.072, 6, false);

  const hipParts = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const px = laCong ? sx * (halfX - 0.02) : lerp(sx * ridgeHalfX, sx * halfX, t);
        const pz = lerp(0, sz * halfZ, t);
        pts.push(new THREE.Vector3(px, heightAt(px, pz) + 0.015, pz));
      }
      hipParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.044, 5, false));

      // Đầu đao ngắn cong vểnh tinh tế (không quá đà như sừng thuyền)
      const ex = sx * halfX;
      const ez = sz * halfZ;
      const ey = heightAt(ex, ez);
      const daoPts = [
        new THREE.Vector3(ex - sx * 0.12, ey - 0.01, ez - sz * 0.10),
        new THREE.Vector3(ex + sx * 0.04, ey + 0.03, ez + sz * 0.04),
        new THREE.Vector3(ex + sx * 0.09, ey + 0.11, ez + sz * 0.09),
      ];
      hipParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(daoPts), 4, 0.026, 4, false));
    }
  }

  const baseGeo = gopHinhKhoi([deckGeo, underGeo, ridgeGeo, ...hipParts]);
  deckGeo.dispose();
  underGeo.dispose();
  ridgeGeo.dispose();
  hipParts.forEach((g) => g.dispose());

  // Ngói ống âm dương BỊT ĐẦU 4 cạnh (siêu nhẹ, không hở răng cưa!)
  const tileR = Math.max(0.056, (rongX / Math.max(10, soCotNgoi)) * 0.44);
  const tileRibGeo = new THREE.CylinderGeometry(tileR * 0.92, tileR, 1.0, 4, 1, false, 0, Math.PI);
  tileRibGeo.rotateZ(Math.PI / 2);
  tileRibGeo.rotateY(Math.PI / 2);

  const instances = [];
  const dummy = new THREE.Object3D();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  const stepsZ = laCong || sauZ < 2.2 ? 2 : 3;
  for (const side of [-1, 1]) {
    for (let c = 0; c < soCotNgoi; c++) {
      const tx = soCotNgoi === 1 ? 0 : (c / (soCotNgoi - 1) - 0.5) * 2;
      const x = tx * (halfX - tileR * 1.1);
      const zMax = halfZ - 0.01;
      let zMin = 0.02;
      if (!laCong && Math.abs(x) > ridgeHalfX) {
        const ratio = (Math.abs(x) - ridgeHalfX) / Math.max(0.01, halfX - ridgeHalfX);
        zMin = lerp(0.02, halfZ - 0.10, ratio);
      }
      if (zMax - zMin < 0.14) continue;
      for (let s = 0; s < stepsZ; s++) {
        const z0 = side * lerp(zMin, zMax, s / stepsZ);
        const z1 = side * lerp(zMin, zMax, (s + 1) / stepsZ);
        vA.set(x, heightAt(x, z0) + 0.004, z0);
        vB.set(x, heightAt(x, z1) + 0.004, z1);
        dir.subVectors(vB, vA);
        const segLen = dir.length();
        if (segLen < 0.04) continue;
        dummy.position.addVectors(vA, vB).multiplyScalar(0.5);
        quat.setFromUnitVectors(zAxis, dir.normalize());
        dummy.quaternion.copy(quat);
        dummy.scale.set(1.0, 0.86, segLen * 1.07);
        dummy.updateMatrix();
        instances.push(dummy.matrix.clone());
      }
    }
  }

  if (!laCong) {
    const sideCols = Math.max(6, Math.round(soCotNgoi * (sauZ / rongX)));
    for (const sx of [-1, 1]) {
      for (let c = 0; c < sideCols; c++) {
        const tz = (c / (sideCols - 1) - 0.5) * 2;
        const z = tz * (halfZ - 0.12);
        const ratio = Math.abs(z) / halfZ;
        const xStart = lerp(ridgeHalfX + 0.03, halfX - 0.10, ratio);
        const xEnd = halfX - 0.01;
        if (xEnd - xStart < 0.12) continue;
        for (let s = 0; s < 2; s++) {
          const x0 = sx * lerp(xStart, xEnd, s / 2);
          const x1 = sx * lerp(xStart, xEnd, (s + 1) / 2);
          vA.set(x0, heightAt(x0, z) + 0.004, z);
          vB.set(x1, heightAt(x1, z) + 0.004, z);
          dir.subVectors(vB, vA);
          const segLen = dir.length();
          if (segLen < 0.04) continue;
          dummy.position.addVectors(vA, vB).multiplyScalar(0.5);
          dummy.quaternion.setFromUnitVectors(zAxis, dir.normalize());
          dummy.scale.set(1.0, 0.86, segLen * 1.07);
          dummy.updateMatrix();
          instances.push(dummy.matrix.clone());
        }
      }
    }
  }

  const instTiles = new THREE.InstancedMesh(tileRibGeo, layVatLieuNgoi(), instances.length);
  const rngTile = taoRng(Math.round(rongX * 100 + sauZ * 37 + caoDay * 19));
  const cTile = new THREE.Color();
  for (let i = 0; i < instances.length; i++) {
    instTiles.setMatrixAt(i, instances[i]);
    const t = 0.78 + rngTile() * 0.28;
    const moss = rngTile() < 0.26 ? 0.88 : 1.0;
    cTile.setRGB(t * moss, t * (moss < 1 ? 1.06 : 0.96), t * (moss < 1 ? 0.90 : 0.92));
    instTiles.setColorAt(i, cTile);
  }
  instTiles.instanceMatrix.needsUpdate = true;
  if (instTiles.instanceColor) instTiles.instanceColor.needsUpdate = true;
  instTiles.castShadow = true;
  instTiles.receiveShadow = true;

  return { baseGeo, instTiles };
}

// ---------------------------------------------------------------------------
// Hàm tính độ cao mặt nền trong sân (tối đa +5,5 cm, PHẲNG quanh ô mộ & lối đi)
// ---------------------------------------------------------------------------
const heightNoise = taoNoise2D(41);
const heightNoise2 = taoNoise2D(97);

function tinhDoCaoNen(x, z, rong, dai) {
  const nuaX = rong / 2;
  const nuaZ = dai / 2;
  const nearEdge = Math.max(
    smoothstep(nuaX - 1.9, nuaX - 0.6, Math.abs(x)),
    smoothstep(nuaZ - 1.9, nuaZ - 0.6, Math.abs(z))
  );
  const onNS = 1 - smoothstep(1.6, 2.55, Math.abs(x));
  const onEW = (Math.abs(x) < 16.5 ? 1 : 0) * (1 - smoothstep(1.4, 2.35, Math.abs(z)));
  const onPlaza = 1 - smoothstep(3.3, 4.4, Math.hypot(x, z + 0.28));
  const onMaus = (1 - smoothstep(2.4, 3.6, Math.abs(x))) * (1 - smoothstep(2.6, 3.8, Math.abs(z + 12.6)));
  // Phẳng vùng ô mộ |x| 5.4..12.4 và |z| 5.2..13.2
  const inGraveX = smoothstep(4.7, 5.35, Math.abs(x)) * (1 - smoothstep(12.45, 13.15, Math.abs(x)));
  const inGraveZ = smoothstep(4.5, 5.15, Math.abs(z)) * (1 - smoothstep(13.25, 13.95, Math.abs(z)));
  const onGravePlot = inGraveX * inGraveZ;

  const dampMask = Math.max(onNS, onEW, onPlaza, onMaus, nearEdge, onGravePlot);
  const weight = 1 - clamp(dampMask, 0, 1);
  if (weight <= 0.001) return 0;

  const n1 = heightNoise(x * 0.28 + 3.1, z * 0.28 + 1.7, 3);
  const n2 = heightNoise2(x * 0.65 + 7.2, z * 0.65 + 5.4, 2);
  return clamp(((n1 - 0.36) * 0.070 + (n2 - 0.5) * 0.024) * weight, -0.02, 0.055);
}

// Khóm cỏ chéo FrontSide với pháp tuyến hướng lên (bắt ánh trăng đều, không đen ngược mặt)
function taoHinhKhoiKhoiCo(rong = 0.68, cao = 0.44) {
  const parts = [];
  for (let i = 0; i < 2; i++) {
    const yaw = i * (Math.PI * 0.5) + 0.35;
    for (let f = 0; f < 2; f++) {
      const g = new THREE.PlaneGeometry(rong, cao, 1, 1);
      g.translate(0, cao * 0.48, 0);
      g.rotateY(yaw + f * Math.PI);
      const n = g.attributes.normal;
      for (let k = 0; k < n.count; k++) {
        n.setXYZ(k, n.getX(k) * 0.16, 0.97, n.getZ(k) * 0.16);
      }
      n.needsUpdate = true;
      parts.push(g);
    }
  }
  const merged = gopHinhKhoi(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

// ---------------------------------------------------------------------------
// 1. taoNen(rong, dai): đất sét nâu, cỏ may, cỏ gà úa, gạch Bát Tràng đỏ lún vỡ,
//    vũng nước tối và nhỏ, lá mục dồn góc tường
// ---------------------------------------------------------------------------
export function taoNen(rong = 32, dai = 36) {
  const group = new THREE.Group();
  group.name = 'NenNghiaTrang';

  const fbm = taoNoise2D(17);
  const fbm2 = taoNoise2D(83);
  const rng = taoRng(199);

  const nuaX = rong / 2;
  const nuaZ = dai / 2;

  // Vũng nước TỐI và NHỎ hơn bản cũ, nằm ven lối đi
  const puddles = [
    { x: -1.55, z: 9.2, rx: 0.62, rz: 0.85, rot: 0.25 },
    { x: 1.48, z: 4.5, rx: 0.54, rz: 0.72, rot: -0.32 },
    { x: 2.35, z: -2.4, rx: 0.58, rz: 0.66, rot: 0.52 },
    { x: -2.65, z: -4.2, rx: 0.52, rz: 0.70, rot: -0.20 },
  ].filter((p) => Math.abs(p.x) < nuaX - 2 && Math.abs(p.z) < nuaZ - 2);

  // Nền đất dùng ảnh thật be_mat/dat.jpg lặp ~1,65 m/ảnh, pha màu vùng theo đỉnh (0 thêm tam giác / draw call)
  const matGround = new THREE.MeshPhysicalMaterial({
    color: 0x624e38,
    roughness: 0.98,
    metalness: 0.0,
    specularIntensity: 0.05,
    vertexColors: true,
  });
  ganAnhBeMat(matGround, 'dat.jpg', {
    rx: rong / 1.65,
    ry: dai / 1.65,
    bumpScale: 0.062,
    bumpContrast: 1.5,
  });

  const geoGround = new THREE.PlaneGeometry(rong, dai, 56, 56);
  geoGround.rotateX(-Math.PI / 2);
  bienDangGeo(geoGround, (x, y, z) => [x, tinhDoCaoNen(x, z, rong, dai), z]);
  datMauDinh(geoGround, (wx, wy, wz, col) => {
    const u = wx / rong + 0.5;
    const v = wz / dai + 0.5;
    const n1 = fbm(u * 9.5, v * 9.5, 3);
    const n2 = fbm2(u * 20.0, v * 20.0, 2);
    const warp = (n1 - 0.5) * 0.68 + (n2 - 0.5) * 0.26;

    const dPathNS = Math.abs(wx + warp * 0.30);
    const dPathEW = Math.abs(wz + warp * 0.30);
    const inPlaza = Math.hypot(wx + warp * 0.20, wz + 0.28 + warp * 0.20);

    const maskNS = (wz > -13.6 ? 1 : 0) * (1 - smoothstep(1.08, 2.02, dPathNS));
    const maskEW = (Math.abs(wx) < 16.0 ? 1 : 0) * (1 - smoothstep(0.95, 1.82, dPathEW));
    const maskPlaza = 1 - smoothstep(2.90, 3.85, inPlaza);
    const pathMask = clamp(Math.max(maskNS, maskEW, maskPlaza), 0, 1);

    const grassPatch = smoothstep(0.34, 0.74, fbm(u * 8.0 + 1.4, v * 8.0 + 4.1, 3));
    const deadStraw = smoothstep(0.40, 0.76, fbm2(u * 13.0 + 6.2, v * 13.0 + 0.9, 2));
    const macroMottle = fbm(u * 4.5 + 3.1, v * 4.5 + 8.3, 2);

    // Đất ẩm trung tính sáng vừa để không tối hơn bản cũ khi nhân với dat.jpg
    let r = lerp(0.96, 0.72, grassPatch * 0.65);
    let g = lerp(0.92, 0.92, grassPatch * 0.65);
    let b = lerp(0.86, 0.56, grassPatch * 0.65);

    r = lerp(r, 1.04, grassPatch * deadStraw * 0.52);
    g = lerp(g, 0.96, grassPatch * deadStraw * 0.52);
    b = lerp(b, 0.68, grassPatch * deadStraw * 0.52);

    const mScale = 0.80 + macroMottle * 0.36;
    r *= mScale; g *= mScale; b *= mScale;

    // Dọc lối đi & sân bia hơi ấm đất sét đỏ
    r = lerp(r, 1.12, pathMask * 0.85);
    g = lerp(g, 0.90, pathMask * 0.85);
    b = lerp(b, 0.78, pathMask * 0.85);

    let wet = 0;
    for (let pi = 0; pi < puddles.length; pi++) {
      const pd = puddles[pi];
      const d = Math.hypot((wx - pd.x) / (pd.rx * 1.45), (wz - pd.z) / (pd.rz * 1.45));
      if (d < 1.15) wet = Math.max(wet, smoothstep(1.15, 0.35, d) * 0.85);
    }

    const fenceRim = Math.max(smoothstep(nuaX - 2.6, nuaX, Math.abs(wx)), smoothstep(nuaZ - 2.6, nuaZ, Math.abs(wz)));
    const cornerPile = smoothstep(nuaX - 5.5, nuaX, Math.abs(wx)) * smoothstep(nuaZ - 5.5, nuaZ, Math.abs(wz));
    const darkMul = (1 - wet * 0.34) * (1 - fenceRim * 0.22) * (1 - cornerPile * 0.24);
    col.setRGB(clamp(r * darkMul, 0.32, 1.15), clamp(g * darkMul, 0.32, 1.08), clamp(b * darkMul, 0.28, 1.02));
  });
  const meshGround = new THREE.Mesh(geoGround, matGround);
  meshGround.receiveShadow = true;
  meshGround.castShadow = false;
  group.add(meshGround);

  // Vũng nước tối nhỏ (1 draw call)
  if (puddles.length > 0) {
    const pudParts = [];
    for (let i = 0; i < puddles.length; i++) {
      const pd = puddles[i];
      const pg = new THREE.PlaneGeometry(pd.rx * 2, pd.rz * 2, 1, 1);
      pg.rotateX(-Math.PI / 2);
      pg.rotateY(pd.rot);
      pg.translate(pd.x, tinhDoCaoNen(pd.x, pd.z, rong, dai) + 0.008, pd.z);
      pudParts.push(pg);
    }
    const gPud = gopHinhKhoi(pudParts);
    pudParts.forEach((p) => p.dispose());
    const mPud = new THREE.Mesh(gPud, layVatLieuNuocVung());
    mPud.receiveShadow = true;
    group.add(mPud);
  }

  // Lối đi gạch Bát Tràng đỏ cũ (xếp khít hơn, màu đất nung trầm rêu mốc)
  const brickGeo = taoHinhVienGach5Mat(0.35, 0.048, 0.35);
  const brickPos = [];
  const zEnd = nuaZ - 0.52;

  for (let z = -10.3; z <= zEnd; z += 0.39) {
    if (Math.abs(z + 0.28) < 2.95) continue;
    for (let col = -1.5; col <= 1.5; col += 1.0) {
      const isEdge = Math.abs(col) > 1.0;
      if (isEdge && rng() < 0.20) continue;
      if (!isEdge && rng() < 0.06) continue;
      const sx = rng() < 0.14 ? 0.66 + rng() * 0.24 : 0.96 + rng() * 0.06;
      const sz = rng() < 0.14 ? 0.66 + rng() * 0.24 : 0.96 + rng() * 0.06;
      brickPos.push({
        x: col * 0.39 + (rng() - 0.5) * 0.036,
        z: z + (rng() - 0.5) * 0.036,
        sx,
        sz,
        rot: (rng() - 0.5) * 0.13,
        sink: -0.024 + rng() * 0.015,
      });
    }
  }
  // Lối ngang Đông-Tây
  for (let x = -Math.min(14.5, nuaX - 1.5); x <= Math.min(14.5, nuaX - 1.5); x += 0.43) {
    if (Math.abs(x) < 2.95) continue;
    for (let row = -1; row <= 1; row++) {
      if (Math.abs(row) === 1 && rng() < 0.28) continue;
      if (rng() < 0.10) continue;
      brickPos.push({
        x: x + (rng() - 0.5) * 0.05,
        z: row * 0.42 + (rng() - 0.5) * 0.05,
        sx: 0.90 + rng() * 0.14,
        sz: 0.88 + rng() * 0.14,
        rot: (rng() - 0.5) * 0.18,
        sink: -0.024 + rng() * 0.016,
      });
    }
  }
  // Sân tròn gạch Bát Tràng quanh Bia Lớn
  const rings = [1.55, 1.98, 2.41, 2.84];
  for (let ri = 0; ri < rings.length; ri++) {
    const r = rings[ri];
    const cnt = Math.round((2 * Math.PI * r) / 0.42);
    for (let i = 0; i < cnt; i++) {
      if (rng() < (ri === 3 ? 0.22 : 0.08)) continue;
      const a = (i / cnt) * Math.PI * 2 + ri * 0.12;
      brickPos.push({
        x: Math.cos(a) * r + (rng() - 0.5) * 0.03,
        z: Math.sin(a) * r - 0.28 + (rng() - 0.5) * 0.03,
        sx: 0.92 + rng() * 0.12,
        sz: 0.90 + rng() * 0.12,
        rot: -a + (rng() - 0.5) * 0.14,
        sink: -0.022 + rng() * 0.016,
      });
    }
  }

  const instBrick = new THREE.InstancedMesh(brickGeo, layVatLieuGachDo(), brickPos.length);
  instBrick.receiveShadow = true;
  instBrick.castShadow = false;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < brickPos.length; i++) {
    const bp = brickPos[i];
    const gy = tinhDoCaoNen(bp.x, bp.z, rong, dai);
    dummy.position.set(bp.x, gy + bp.sink, bp.z);
    dummy.rotation.set((rng() - 0.5) * 0.09, bp.rot, (rng() - 0.5) * 0.09);
    dummy.scale.set(bp.sx, 1, bp.sz);
    dummy.updateMatrix();
    instBrick.setMatrixAt(i, dummy.matrix);
    const tint = 0.78 + rng() * 0.28;
    cTmp.setRGB(tint * (0.96 + rng() * 0.08), tint * (0.88 + rng() * 0.10), tint * 0.84);
    instBrick.setColorAt(i, cTmp);
  }
  instBrick.instanceMatrix.needsUpdate = true;
  if (instBrick.instanceColor) instBrick.instanceColor.needsUpdate = true;
  group.add(instBrick);

  // Cỏ may & cỏ gà úa (InstancedMesh, mọc len khe gạch và phủ loang sân)
  const tuftGeo = taoHinhKhoiKhoiCo(0.68, 0.44);
  const grassPos = [];
  const checkFree = (gx, gz) => {
    const inMaus = Math.abs(gx) < 2.25 && gz < -10.1 && gz > -14.8;
    const inBia = Math.abs(gx) < 1.32 && Math.abs(gz + 0.3) < 0.76;
    if (inMaus || inBia) return false;
    for (let i = 0; i < puddles.length; i++) {
      const pd = puddles[i];
      if (Math.hypot((gx - pd.x) / pd.rx, (gz - pd.z) / pd.rz) < 0.82) return false;
    }
    return true;
  };

  for (let i = 0; i < 200; i++) {
    const onNS = rng() < 0.65;
    let gx, gz;
    if (onNS) {
      gx = (rng() > 0.5 ? 1 : -1) * (0.62 + rng() * 1.15);
      gz = -9.6 + rng() * (nuaZ + 9.0);
      if (Math.abs(gz + 0.28) < 2.95) continue;
    } else {
      gx = (rng() - 0.5) * Math.min(rong - 3, 30);
      gz = (rng() > 0.5 ? 1 : -1) * (0.55 + rng() * 1.05);
      if (Math.abs(gx) < 3.0) continue;
    }
    if (!checkFree(gx, gz)) continue;
    grassPos.push({ x: gx, z: gz, s: 0.56 + rng() * 0.58, sy: 0.46 + rng() * 0.54 });
  }
  for (let i = 0; i < 540; i++) {
    const cx = (rng() - 0.5) * (rong - 1.2);
    const cz = (rng() - 0.5) * (dai - 1.2);
    if (!checkFree(cx, cz)) continue;
    const isMainPath = (Math.abs(cx) < 0.98 && cz > -10) || (Math.abs(cz) < 0.85 && Math.abs(cx) < 15) || Math.hypot(cx, cz + 0.28) < 2.85;
    if (isMainPath) continue;
    const nearWall = Math.abs(cx) > nuaX - 3.8 || Math.abs(cz) > nuaZ - 3.8;
    const inGraveZone = Math.abs(cx) > 5.0 && Math.abs(cx) < 12.8 && Math.abs(cz) > 4.8 && Math.abs(cz) < 13.6;
    if (inGraveZone && rng() > 0.50) continue;
    grassPos.push({
      x: cx,
      z: cz,
      s: (nearWall ? 1.05 : 0.78) + rng() * 0.82,
      sy: (nearWall ? 0.92 : 0.62) + rng() * 0.74,
    });
  }
  const instGrass = new THREE.InstancedMesh(tuftGeo, layVatLieuCoCutout(), grassPos.length);
  instGrass.receiveShadow = true;
  instGrass.castShadow = false;
  for (let i = 0; i < grassPos.length; i++) {
    const gp = grassPos[i];
    const gy = tinhDoCaoNen(gp.x, gp.z, rong, dai);
    dummy.position.set(gp.x, gy - 0.02, gp.z);
    dummy.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    dummy.scale.set(gp.s, gp.sy, gp.s);
    dummy.updateMatrix();
    instGrass.setMatrixAt(i, dummy.matrix);
    const br = 0.78 + rng() * 0.30;
    const dry = rng() > 0.38 ? 1.12 : 0.92;
    cTmp.setRGB(br * dry, br * (dry > 1 ? 0.94 : 1.02), br * 0.68);
    instGrass.setColorAt(i, cTmp);
  }
  instGrass.instanceMatrix.needsUpdate = true;
  if (instGrass.instanceColor) instGrass.instanceColor.needsUpdate = true;
  group.add(instGrass);

  // Lá mục rụng dồn ở chân tường rào và ven lối gạch (InstancedMesh)
  const leafCard = new THREE.PlaneGeometry(0.84, 0.84, 1, 1);
  leafCard.rotateX(-Math.PI / 2);
  const leafPositions = [];
  for (let i = 0; i < 240; i++) {
    let lx, lz;
    const mode = rng();
    if (mode < 0.44) {
      const sx = rng() > 0.5 ? 1 : -1;
      const sz = rng() > 0.5 ? 1 : -1;
      lx = sx * (nuaX - 0.5 - Math.pow(rng(), 1.8) * 6.5);
      lz = sz * (nuaZ - 0.5 - Math.pow(rng(), 1.8) * 6.5);
    } else if (mode < 0.78) {
      const side = Math.floor(rng() * 4);
      const t = (rng() - 0.5) * (side < 2 ? rong - 1.5 : dai - 1.5);
      const d = 0.45 + Math.pow(rng(), 1.8) * 3.0;
      if (side === 0) { lx = t; lz = -nuaZ + d; }
      else if (side === 1) { lx = t; lz = nuaZ - d; }
      else if (side === 2) { lx = -nuaX + d; lz = t; }
      else { lx = nuaX - d; lz = t; }
    } else {
      lx = (rng() - 0.5) * (rong - 4);
      lz = (rng() - 0.5) * (dai - 4);
    }
    if (Math.abs(lx) < 2.0 && lz < -10.3 && lz > -14.6) continue;
    leafPositions.push({ x: lx, z: lz, sc: 0.72 + rng() * 0.92 });
  }
  const instLeaf = new THREE.InstancedMesh(leafCard, layVatLieuLaMucCutout(), leafPositions.length);
  instLeaf.receiveShadow = true;
  for (let i = 0; i < leafPositions.length; i++) {
    const lp = leafPositions[i];
    const onStone = (Math.abs(lp.x) < 0.82 && lp.z > -10.3 && lp.z < nuaZ - 0.5) || (Math.abs(lp.z) < 0.65 && Math.abs(lp.x) < 14.5) || Math.hypot(lp.x, lp.z + 0.28) < 2.95;
    const ly = tinhDoCaoNen(lp.x, lp.z, rong, dai) + (onStone ? 0.026 : 0.008);
    dummy.position.set(lp.x, ly, lp.z);
    dummy.rotation.set((rng() - 0.5) * 0.05, rng() * Math.PI * 2, (rng() - 0.5) * 0.05);
    dummy.scale.set(lp.sc, 1, lp.sc);
    dummy.updateMatrix();
    instLeaf.setMatrixAt(i, dummy.matrix);
    const t = rng();
    cTmp.setRGB(0.68 + t * 0.30, 0.54 + t * 0.22, 0.34 + t * 0.14);
    instLeaf.setColorAt(i, cTmp);
  }
  instLeaf.instanceMatrix.needsUpdate = true;
  if (instLeaf.instanceColor) instLeaf.instanceColor.needsUpdate = true;
  group.add(instLeaf);

  return group;
}

// Khối gạch Bát Tràng 5 mặt (bỏ đáy tiết kiệm tam giác) = 10 tris/viên
function taoHinhVienGach5Mat(w, h, d) {
  const hw = w / 2;
  const hd = d / 2;
  const pos = [];
  const uv = [];
  const q = (a, b, c, e, u1 = 1, v1 = 1) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...e);
    uv.push(0, 0, u1, 0, u1, v1, 0, 0, u1, v1, 0, v1);
  };
  const v = [
    [-hw, h, hd], [hw, h, hd], [hw, h, -hd], [-hw, h, -hd],
    [-hw, 0, hd], [hw, 0, hd], [hw, 0, -hd], [-hw, 0, -hd],
  ];
  q(v[0], v[1], v[2], v[3], 1, 1);
  q(v[4], v[5], v[1], v[0], 1, 0.25);
  q(v[5], v[6], v[2], v[1], 1, 0.25);
  q(v[6], v[7], v[3], v[2], 1, 0.25);
  q(v[7], v[4], v[0], v[3], 1, 0.25);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// 2. taoBiaLon(): bia đá lớn đầu làng, đế đá giật cấp (KHÔNG tượng/rùa),
//    trán bia chạm mây vòm bán nguyệt, mái ngói âm dương nhỏ che.
//    Giữ nguyên userData.mat = PlaneGeometry(1.30, 1.60) ở (0, 1.29, 0.205) không bị che!
// ---------------------------------------------------------------------------
export function taoBiaLon() {
  const group = new THREE.Group();
  group.name = 'BiaLonGiuaSan';

  const stoneParts = [];
  const addBox = (w, h, d, x, y, z, b = 0.022, me = 0.016, seed = 1, tint = [1, 1, 1]) => {
    const g = taoKhoiVat(w, h, d, b, 0.65, me, seed);
    g.translate(x, y, z);
    datMauDinh(g, (px, py, pz, col, nx, ny) => {
      const ao = lerp(0.68, 1.0, smoothstep(-0.02, 0.42, py));
      const topMoss = ny > 0.72 && py > 0.22 ? 0.94 : 1.0;
      col.setRGB(ao * tint[0] * (topMoss < 1 ? 0.90 : 1), ao * tint[1], ao * tint[2] * (topMoss < 1 ? 0.85 : 1));
    });
    stoneParts.push(g);
  };

  // Đế đá giật cấp 2 tầng rộng vững (không tượng)
  addBox(2.38, 0.24, 1.32, 0, 0.09, 0, 0.030, 0.020, 11, [0.94, 0.96, 0.92]);
  addBox(1.98, 0.22, 0.96, 0, 0.32, 0, 0.026, 0.018, 23, [0.98, 1.0, 0.96]);
  // Gờ cổ đế chạm chỉ nhẹ
  addBox(1.70, 0.06, 0.56, 0, 0.45, 0.0, 0.012, 0.01, 31, [0.90, 0.94, 0.88]);

  // Thân bia khối đá xanh dày (mặt trước z = 0.195 ngay sau userData.mat ở 0.205!)
  addBox(1.56, 1.66, 0.38, 0, 1.29, 0.005, 0.018, 0.012, 37, [0.98, 1.0, 0.98]);
  // Hai má bia / trụ khung ốp hai bên (nằm ngoài |x| = 0.65 nên KHÔNG che mặt bia!)
  addBox(0.16, 1.68, 0.12, -0.76, 1.29, 0.18, 0.018, 0.014, 43, [0.94, 0.96, 0.92]);
  addBox(0.16, 1.68, 0.12, 0.76, 1.29, 0.18, 0.018, 0.014, 59, [0.94, 0.96, 0.92]);

  // Trán bia chạm mây vòm bán nguyệt (y = 2.11..2.58, nằm trên mặt chữ yMax = 2.09!)
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.84, 0);
  archShape.quadraticCurveTo(-0.84, 0.22, -0.60, 0.34);
  archShape.quadraticCurveTo(-0.34, 0.48, 0.0, 0.50);
  archShape.quadraticCurveTo(0.34, 0.48, 0.60, 0.34);
  archShape.quadraticCurveTo(0.84, 0.22, 0.84, 0);
  archShape.closePath();
  let archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 10,
  });
  archGeo.translate(0, 2.10, -0.17);
  archGeo = ganUVHop(archGeo, 0.9);
  datMauDinh(archGeo, (x, y, z, col) => col.setRGB(1.02, 1.04, 0.98));
  stoneParts.push(archGeo);

  // Phù điêu vân mây cuộn nổi 3D mượt mà (đối xứng 2 lớp mây C xoáy quanh vòng tròn âm-dương đá trơn, KHÔNG chữ!)
  const addCloudScroll = (pts, r) => {
    const cg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([px, py]) => new THREE.Vector3(px, py, 0.212))), 10, r, 6, false);
    datMauDinh(cg, (x, y, z, col) => col.setRGB(1.06, 1.07, 1.02));
    stoneParts.push(cg);
  };
  for (const s of [-1, 1]) {
    addCloudScroll([[s * 0.14, 2.34], [s * 0.26, 2.40], [s * 0.36, 2.31], [s * 0.28, 2.24], [s * 0.22, 2.29]], 0.024);
    addCloudScroll([[s * 0.34, 2.27], [s * 0.48, 2.32], [s * 0.58, 2.24], [s * 0.50, 2.18]], 0.021);
    addCloudScroll([[s * 0.16, 2.19], [s * 0.36, 2.18], [s * 0.62, 2.17]], 0.017);
  }
  const med = new THREE.CylinderGeometry(0.088, 0.095, 0.045, 14);
  med.rotateX(Math.PI / 2);
  med.translate(0, 2.31, 0.205);
  datMauDinh(med, (x, y, z, col) => col.setRGB(1.08, 1.08, 1.02));
  stoneParts.push(med);
  const medRing = new THREE.TorusGeometry(0.11, 0.018, 6, 14);
  medRing.translate(0, 2.31, 0.21);
  datMauDinh(medRing, (x, y, z, col) => col.setRGB(0.98, 1.0, 0.96));
  stoneParts.push(medRing);

  // 4 cột vuông vát cạnh chắc chắn (đá xanh rêu) + con bẩy đỡ xà, đặt NGOÀI khung bia (|x| = 1.02)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const colH = 2.48;
      const col = taoKhoiVat(0.115, colH, 0.115, 0.014, 0.8, 0.008, 60 + sx * 5 + sz);
      col.translate(sx * 1.02, 0.22 + colH / 2, sz * 0.40);
      datMauDinh(col, (x, y, z, colC) => {
        const ao = lerp(0.70, 0.96, smoothstep(0.2, 2.5, y));
        colC.setRGB(ao * 0.86, ao * 0.84, ao * 0.78);
      });
      stoneParts.push(col);
      addBox(0.24, 0.11, 0.24, sx * 1.02, 0.24, sz * 0.40, 0.016, 0.01, 70 + sx * 3 + sz);
      // Con bẩy góc đỡ xà mái
      const corbel = taoKhoiHop(0.20, 0.08, 0.08, 0.9);
      corbel.rotateZ(sx * -0.45);
      corbel.translate(sx * 0.90, 2.59, sz * 0.40);
      datMauDinh(corbel, (x, y, z, colC) => colC.setRGB(0.74, 0.70, 0.64));
      stoneParts.push(corbel);
    }
  }
  addBox(2.36, 0.10, 0.13, 0, 2.68, 0.40, 0.012, 0.008, 81, [0.76, 0.72, 0.66]);
  addBox(2.36, 0.10, 0.13, 0, 2.68, -0.40, 0.012, 0.008, 83, [0.76, 0.72, 0.66]);
  addBox(0.13, 0.10, 1.02, -1.02, 2.68, 0, 0.012, 0.008, 85, [0.76, 0.72, 0.66]);
  addBox(0.13, 0.10, 1.02, 1.02, 2.68, 0, 0.012, 0.008, 87, [0.76, 0.72, 0.66]);

  const { baseGeo: roofBase, instTiles } = taoMaiNgoiVietNam({
    rongX: 2.62,
    sauZ: 1.42,
    caoMai: 0.56,
    doVong: 0.13,
    nangGoc: 0.11,
    caoDay: 2.71,
    soCotNgoi: 16,
    laCong: false,
  });
  datMauDinh(roofBase, (x, y, z, col) => col.setRGB(0.56, 0.36, 0.30));
  stoneParts.push(roofBase);

  const geoBody = gopHinhKhoi(stoneParts, true);
  stoneParts.forEach((p) => p.dispose());
  const meshBody = new THREE.Mesh(geoBody, layVatLieuDaXanh());
  meshBody.castShadow = true;
  meshBody.receiveShadow = true;
  group.add(meshBody);

  group.add(instTiles);

  // Mặt phẳng 1,30 x 1,60 m sạch thoáng để game dán chữ bia (giữ nguyên vị trí & tên userData.mat!)
  const cw = 512;
  const ch = 640;
  const cc = taoCanvas(cw, ch);
  const cb = taoCanvas(cw, ch);
  const cr = taoCanvas(cw, ch);
  const ctx = cc.getContext('2d');
  const btx = cb.getContext('2d');
  veDaXanhLenCanvas(ctx, btx, cr.getContext('2d'), cw, ch, 1217, {
    baseRGB: [132, 138, 132],
    mossAmt: 0.15,
    crackCount: 5,
    streakAmt: 0.38,
    mossBottom: true,
  });
  const rad = ctx.createRadialGradient(cw / 2, ch * 0.48, 90, cw / 2, ch * 0.5, ch * 0.55);
  rad.addColorStop(0, 'rgba(156, 162, 152, 0.22)');
  rad.addColorStop(1, 'rgba(34, 40, 34, 0.38)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = 'rgba(42, 46, 40, 0.65)';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, cw - 44, ch - 44);
  ctx.strokeStyle = 'rgba(200, 204, 192, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, cw - 64, ch - 64);

  const matFace = new THREE.MeshStandardMaterial({
    map: taoTexture(cc, { srgb: true }),
    bumpMap: taoTexture(cb, { srgb: false }),
    bumpScale: 0.016,
    roughnessMap: taoTexture(cr, { srgb: false }),
    roughness: 0.90,
    metalness: 0.02,
  });
  taiAnhBeMat('da.jpg', (srcTex) => {
    if (!srcTex.image) return;
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.drawImage(srcTex.image, 0, 0, cw, ch);
    ctx.restore();
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(42, 46, 40, 0.65)';
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, cw - 44, ch - 44);
    ctx.strokeStyle = 'rgba(200, 204, 192, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, cw - 64, ch - 64);
    if (matFace.map) matFace.map.needsUpdate = true;
  });
  const meshFace = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 1.60), matFace);
  meshFace.position.set(0, 1.29, 0.205);
  meshFace.receiveShadow = true;
  meshFace.castShadow = false;
  meshFace.name = 'MatBiaLon';
  group.add(meshFace);

  group.userData.mat = meshFace;
  return group;
}

// ---------------------------------------------------------------------------
// Tiện ích uốn ống nhánh cây dùng chung
// ---------------------------------------------------------------------------
function taoOngNhanh(pts, rDau, rCuoi, segDai, segVong, seed, {
  coBanVe = false,
  nhuomFn = null,
} = {}) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const sampled = curve.getPoints(segDai);
  const tangents = sampled.map((_, i) => curve.getTangent(i / segDai).normalize());
  const fbm = taoNoise2D(seed);

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  let normal = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangents[0].dot(normal)) > 0.85) normal.set(0, 0, 1);
  normal.sub(tangents[0].clone().multiplyScalar(tangents[0].dot(normal))).normalize();
  const binormal = new THREE.Vector3();
  const curveLen = curve.getLength();
  const cTmp = new THREE.Color();

  for (let i = 0; i <= segDai; i++) {
    const t = i / segDai;
    const tVec = tangents[i];
    if (i > 0) {
      const prev = tangents[i - 1];
      const axis = new THREE.Vector3().crossVectors(prev, tVec);
      const len = axis.length();
      if (len > 1e-5) {
        axis.divideScalar(len);
        normal.applyAxisAngle(axis, Math.acos(clamp(prev.dot(tVec), -1, 1))).normalize();
      }
    }
    binormal.crossVectors(tVec, normal).normalize();

    const rBase = lerp(rDau, rCuoi, Math.pow(t, 0.85));
    const flare = coBanVe ? 1.0 + Math.pow(Math.max(0, 1 - t * 3.8), 2.0) * 0.55 : 1.0;

    for (let j = 0; j <= segVong; j++) {
      const u = j / segVong;
      const theta = u * Math.PI * 2;
      const flute = coBanVe ? Math.sin(theta * 5 + t * 4.0) * 0.16 : 0;
      const rough = (fbm(u * 4.0, t * 5.0, 2) - 0.5) * 0.12;
      const rr = Math.max(0.01, rBase * flare * (1 + flute + rough));

      const px = sampled[i].x + (Math.cos(theta) * normal.x + Math.sin(theta) * binormal.x) * rr;
      const py = sampled[i].y + (Math.cos(theta) * normal.y + Math.sin(theta) * binormal.y) * rr;
      const pz = sampled[i].z + (Math.cos(theta) * normal.z + Math.sin(theta) * binormal.z) * rr;
      positions.push(px, py, pz);
      uvs.push(u, t * Math.max(0.4, curveLen * 0.55));
      if (nhuomFn) {
        cTmp.setRGB(1, 1, 1);
        nhuomFn(px, py, pz, t, cTmp);
        colors.push(cTmp.r, cTmp.g, cTmp.b);
      } else {
        colors.push(1, 1, 1);
      }
    }
  }

  const row = segVong + 1;
  for (let i = 0; i < segDai; i++) {
    for (let j = 0; j < segVong; j++) {
      const a = i * row + j;
      const b = a + row;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Bông gạo đỏ sẫm 5 cánh dày cong nhẹ (rụng dưới gốc cây gạo)
function taoHinhBongGao() {
  const parts = [];
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const g = new THREE.BoxGeometry(0.036, 0.014, 0.088);
    g.rotateX(-0.28);
    g.translate(0, 0.022, 0.052);
    g.rotateY(a);
    parts.push(g);
  }
  const calyx = new THREE.CylinderGeometry(0.024, 0.016, 0.03, 5);
  calyx.translate(0, 0.015, 0);
  parts.push(calyx);
  const merged = gopHinhKhoi(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

// ---------------------------------------------------------------------------
// 3. taoCay(kieu 0..2):
//    0 = Cây gạo cổ thụ trụi lá (thân bạnh vè, u gai, cành ngang vươn dài, bông gạo đỏ sẫm rụng dưới gốc)
//    1 = Cây đại (sứ) già khẳng khiu (phân nhánh đôi mập, đầu cành tù, ít lá)
//    2 = Cây đa nhỏ có rễ phụ rủ (thân xoắn, rễ phụ buông chạm đất, tán thoáng)
// ---------------------------------------------------------------------------
export function taoCay(kieu = 0) {
  const k = ((Math.floor(kieu) % 3) + 3) % 3;
  const seed = 2003 + k * 313;
  const rng = taoRng(seed);
  const group = new THREE.Group();
  group.name = `CayViet_${k}`;

  if (k === 0) {
    // --- CÂY GẠO CỔ THỤ TRỤI LÁ ---
    const parts = [];
    const tintGao = (x, y, z, t, c) => {
      const moss = smoothstep(1.3, -0.05, y);
      c.setRGB(lerp(0.84, 0.58, moss), lerp(0.80, 0.60, moss), lerp(0.73, 0.50, moss));
    };

    const trunkPts = [
      new THREE.Vector3(0, -0.14, 0),
      new THREE.Vector3(0.14, 1.4, 0.06),
      new THREE.Vector3(-0.12, 3.1, -0.08),
      new THREE.Vector3(0.16, 4.9, 0.05),
      new THREE.Vector3(-0.08, 6.8, -0.04),
      new THREE.Vector3(0.08, 8.7, 0.02),
    ];
    parts.push(taoOngNhanh(trunkPts, 0.58, 0.15, 20, 10, seed, { coBanVe: true, nhuomFn: tintGao }));

    // 7 bạnh vè uốn lượn tự nhiên bám từ thân xuống đất (không thành tam giác phẳng cứng!)
    const numBan = 7;
    for (let i = 0; i < numBan; i++) {
      const a = (i / numBan) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const reach = 1.65 + rng() * 0.72;
      const topH = 1.55 + rng() * 0.55;
      const bPts = [
        new THREE.Vector3(Math.cos(a) * 0.22, topH, Math.sin(a) * 0.22),
        new THREE.Vector3(Math.cos(a) * reach * 0.36, topH * 0.46, Math.sin(a) * reach * 0.36),
        new THREE.Vector3(Math.cos(a + 0.08) * reach * 0.72, 0.16, Math.sin(a + 0.08) * reach * 0.72),
        new THREE.Vector3(Math.cos(a + 0.05) * reach, -0.14, Math.sin(a + 0.05) * reach),
      ];
      const butt = taoOngNhanh(bPts, 0.24, 0.055, 7, 6, seed + 120 + i, { nhuomFn: tintGao });
      butt.scale(1.0, 1.0, 1.0);
      parts.push(butt);
    }

    // U gai nhỏ mộc mạc CÙNG MÀU VỎ (không đốm vàng sáng như sticker!)
    for (let i = 0; i < 46; i++) {
      const h = 0.7 + rng() * 3.8;
      const ang = rng() * Math.PI * 2;
      const rTrunk = lerp(0.50, 0.28, h / 5.0);
      const cone = new THREE.ConeGeometry(0.048 + rng() * 0.032, 0.085 + rng() * 0.048, 5);
      cone.rotateZ(-Math.PI / 2);
      cone.rotateY(ang);
      const tx = Math.sin(h * 0.9) * 0.10;
      cone.translate(tx + Math.cos(ang) * rTrunk, h, Math.sin(ang) * rTrunk);
      datMauDinh(cone, (x, y, z, col) => col.setRGB(0.54, 0.50, 0.44));
      parts.push(cone);
    }

    // Cành NGANG phân tầng vươn dài uốn lượn (tránh cành thấp chọc vào cam 3 ở hướng -Z!)
    const tiers = [
      {
        yIdx: 2,
        branches: [
          { ang: 0.08, len: 4.7, r: 0.20, rise: 0.55 },
          { ang: 2.38, len: 4.4, r: 0.19, rise: 0.60 },
          { ang: -1.95, len: 3.7, r: 0.17, rise: 1.55 },
        ],
      },
      {
        yIdx: 3,
        branches: [
          { ang: -0.92, len: 4.3, r: 0.17, rise: 0.88 },
          { ang: 1.28, len: 3.9, r: 0.16, rise: 0.78 },
          { ang: 3.02, len: 3.8, r: 0.15, rise: 0.70 },
        ],
      },
      {
        yIdx: 4,
        branches: [
          { ang: 0.48, len: 3.4, r: 0.13, rise: 1.15 },
          { ang: -2.50, len: 3.2, r: 0.13, rise: 1.05 },
          { ang: -0.42, len: 2.9, r: 0.12, rise: 1.35 },
        ],
      },
    ];
    for (const tier of tiers) {
      const origin = trunkPts[tier.yIdx];
      for (const br of tier.branches) {
        const dx = Math.cos(br.ang);
        const dz = Math.sin(br.ang);
        const px = -dz;
        const pz = dx;
        const wob = (rng() - 0.5) * 0.55;
        const p1 = origin.clone().add(new THREE.Vector3(dx * br.len * 0.34 + px * wob * 0.4, 0.16, dz * br.len * 0.34 + pz * wob * 0.4));
        const p2 = origin.clone().add(new THREE.Vector3(dx * br.len * 0.68 - px * wob * 0.35, br.rise * 0.38 - 0.08, dz * br.len * 0.68 - pz * wob * 0.35));
        const p3 = origin.clone().add(new THREE.Vector3(dx * br.len, br.rise + 0.42, dz * br.len));
        parts.push(taoOngNhanh([origin, p1, p2, p3], br.r, br.r * 0.22, 13, 6, seed + Math.floor(rng() * 500), { nhuomFn: tintGao }));

        for (const s of [-1, 1]) {
          const sa = br.ang + s * (0.55 + rng() * 0.25);
          const sBase = s < 0 ? p1 : p2;
          const sLen = br.len * (0.35 + rng() * 0.15);
          const sp1 = sBase.clone().add(new THREE.Vector3(Math.cos(sa) * sLen * 0.56, 0.26, Math.sin(sa) * sLen * 0.56));
          const sp2 = sp1.clone().add(new THREE.Vector3(Math.cos(sa) * sLen * 0.52, 0.52 + rng() * 0.28, Math.sin(sa) * sLen * 0.52));
          parts.push(taoOngNhanh([sBase, sp1, sp2], br.r * 0.46, 0.024, 6, 4, seed + Math.floor(rng() * 500), { nhuomFn: tintGao }));
        }
        const ta = br.ang + (rng() - 0.5) * 0.8;
        const tp = p3.clone().add(new THREE.Vector3(Math.cos(ta) * 0.90, 0.65, Math.sin(ta) * 0.90));
        parts.push(taoOngNhanh([p3, tp], br.r * 0.24, 0.020, 4, 4, seed + Math.floor(rng() * 500), { nhuomFn: tintGao }));
      }
    }
    const topP = trunkPts[5];
    for (const s of [-1, 1]) {
      parts.push(
        taoOngNhanh([
          topP,
          topP.clone().add(new THREE.Vector3(s * 0.55 + (s > 0 ? 0.2 : -0.1), 0.95, s * 0.35)),
          topP.clone().add(new THREE.Vector3(s * 1.15, 1.85, s * 0.15)),
        ], 0.12, 0.024, 5, 4, seed + 777 + s, { nhuomFn: tintGao })
      );
    }

    const gTree = gopHinhKhoi(parts, true);
    parts.forEach((p) => p.dispose());
    const mTree = new THREE.Mesh(gTree, layVatLieuVoCay());
    mTree.castShadow = true;
    mTree.receiveShadow = true;
    group.add(mTree);

    // Bông gạo đỏ sẫm rụng rải rác dưới gốc (InstancedMesh)
    if (!KHO.hoaGao) {
      KHO.hoaGao = new THREE.MeshStandardMaterial({
        color: 0x6c1315,
        roughness: 0.86,
        metalness: 0.0,
      });
    }
    const flGeo = taoHinhBongGao();
    const flCount = 24;
    const instFl = new THREE.InstancedMesh(flGeo, KHO.hoaGao, flCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < flCount; i++) {
      const a = rng() * Math.PI * 2;
      const dist = 0.88 + rng() * 2.45;
      dummy.position.set(Math.cos(a) * dist, 0.015, Math.sin(a) * dist);
      dummy.rotation.set((rng() - 0.5) * 0.24, rng() * Math.PI * 2, (rng() - 0.5) * 0.24);
      dummy.scale.setScalar(0.95 + rng() * 0.72);
      dummy.updateMatrix();
      instFl.setMatrixAt(i, dummy.matrix);
    }
    instFl.instanceMatrix.needsUpdate = true;
    instFl.receiveShadow = true;
    group.add(instFl);
  } else if (k === 1) {
    // --- CÂY ĐẠI (SỨ) GIÀ KHẲNG KHIU ---
    const parts = [];
    const leafAnchors = [];
    const tintDai = (x, y, z, t, c) => {
      const low = smoothstep(0.9, -0.05, y);
      c.setRGB(lerp(0.76, 0.52, low), lerp(0.75, 0.54, low), lerp(0.68, 0.44, low));
    };

    const trunkPts = [
      new THREE.Vector3(0, -0.10, 0),
      new THREE.Vector3(-0.14, 0.95, 0.08),
      new THREE.Vector3(0.08, 1.95, -0.04),
    ];
    parts.push(taoOngNhanh(trunkPts, 0.34, 0.22, 9, 8, seed, { coBanVe: true, nhuomFn: tintDai }));

    // Nhánh chữ Y đặc trưng dày mập, đầu tù tròn của cây đại cổ
    const forkDai = (origin, dir, len, r, depth) => {
      const d = dir.clone().normalize();
      const mid = origin.clone().addScaledVector(d, len * 0.55).add(new THREE.Vector3((rng() - 0.5) * 0.22, 0.08, (rng() - 0.5) * 0.22));
      const end = origin.clone().addScaledVector(d, len).add(new THREE.Vector3((rng() - 0.5) * 0.25, 0.28, (rng() - 0.5) * 0.25));
      parts.push(taoOngNhanh([origin, mid, end], r, r * 0.72, depth >= 2 ? 4 : 5, depth >= 2 ? 5 : 6, seed + Math.floor(rng() * 500), { nhuomFn: tintDai }));
      if (depth >= 2) {
        const cap = new THREE.SphereGeometry(r * 0.74, 5, 4);
        cap.translate(end.x, end.y, end.z);
        datMauDinh(cap, (x, y, z, col) => col.setRGB(0.74, 0.72, 0.65));
        parts.push(cap);
        if (rng() > 0.45) leafAnchors.push(end.clone());
        return;
      }
      const forks = depth === 0 ? 3 : 2;
      for (let i = 0; i < forks; i++) {
        const yaw = (i / forks) * Math.PI * 2 + rng() * 1.1;
        const cDir = d.clone().add(new THREE.Vector3(Math.cos(yaw) * 0.78, 0.55 + rng() * 0.28, Math.sin(yaw) * 0.78));
        forkDai(end, cDir, len * (0.74 + rng() * 0.14), r * 0.72, depth + 1);
      }
    };

    const top = trunkPts[2];
    forkDai(top, new THREE.Vector3(-0.62, 0.85, 0.35), 1.45, 0.17, 0);
    forkDai(top, new THREE.Vector3(0.68, 0.78, -0.25), 1.38, 0.16, 0);
    forkDai(top, new THREE.Vector3(0.10, 0.96, 0.58), 1.25, 0.15, 0);

    const gTree = gopHinhKhoi(parts, true);
    parts.forEach((p) => p.dispose());
    const mTree = new THREE.Mesh(gTree, layVatLieuVoCay());
    mTree.castShadow = true;
    mTree.receiveShadow = true;
    group.add(mTree);

    // Vài chùm lá đại thưa ở một số đầu cành khẳng khiu
    if (leafAnchors.length > 0) {
      const leafParts = [];
      for (let i = 0; i < leafAnchors.length; i++) {
        const p = leafAnchors[i];
        for (let c = 0; c < 2; c++) {
          const card = new THREE.PlaneGeometry(0.68, 0.68);
          card.rotateX(-Math.PI / 2 + (c === 0 ? 0.35 : -0.35));
          card.rotateY(rng() * Math.PI * 2);
          card.translate(p.x, p.y + 0.08, p.z);
          leafParts.push(card);
        }
      }
      const gLeaves = gopHinhKhoi(leafParts);
      leafParts.forEach((p) => p.dispose());
      const mLeaves = new THREE.Mesh(gLeaves, layVatLieuLaDaiCutout());
      mLeaves.castShadow = true;
      mLeaves.receiveShadow = true;
      group.add(mLeaves);
    }
  } else {
    // --- CÂY ĐA NHỎ CÓ RỄ PHỤ RỦ ---
    const parts = [];
    const foliageAnchors = [];
    const tintDa = (x, y, z, t, c) => {
      const moss = smoothstep(0.8, -0.05, y);
      c.setRGB(lerp(0.50, 0.36, moss), lerp(0.45, 0.40, moss), lerp(0.39, 0.31, moss));
    };
    const tintRe = (x, y, z, t, c) => c.setRGB(0.56, 0.47, 0.37);

    const trunkPts = [
      new THREE.Vector3(0, -0.12, 0),
      new THREE.Vector3(0.16, 1.05, 0.08),
      new THREE.Vector3(-0.08, 2.15, -0.05),
      new THREE.Vector3(0.05, 2.95, 0.04),
    ];
    parts.push(taoOngNhanh(trunkPts, 0.46, 0.24, 10, 8, seed, { coBanVe: true, nhuomFn: tintDa }));

    // 5 cành xoè ngang đặc trưng cây đa + rễ phụ buông dọc thẳng xuống đất!
    const bCount = 5;
    for (let i = 0; i < bCount; i++) {
      const a = (i / bCount) * Math.PI * 2 + rng() * 0.4;
      const len = 2.6 + rng() * 1.1;
      const origin = i % 2 === 0 ? trunkPts[2] : trunkPts[3];
      const mid = origin.clone().add(new THREE.Vector3(Math.cos(a) * len * 0.52, 0.42, Math.sin(a) * len * 0.52));
      const end = origin.clone().add(new THREE.Vector3(Math.cos(a) * len, 0.65 + rng() * 0.45, Math.sin(a) * len));
      parts.push(taoOngNhanh([origin, mid, end], 0.16, 0.05, 7, 5, seed + 100 + i, { nhuomFn: tintDa }));
      foliageAnchors.push(mid.clone().add(new THREE.Vector3(0, 0.35, 0)), end.clone());

      // Nhánh phụ xoè tầng
      const sa = a + (i % 2 === 0 ? 0.55 : -0.55);
      const sp = mid.clone().add(new THREE.Vector3(Math.cos(sa) * 1.35, 0.55, Math.sin(sa) * 1.35));
      parts.push(taoOngNhanh([mid, sp], 0.08, 0.03, 4, 4, seed + 200 + i, { nhuomFn: tintDa }));
      foliageAnchors.push(sp.clone());

      // Rễ phụ rủ xuống (1 chạm đất, 1-2 lơ lửng tự nhiên gắn vào cành)
      for (let r = 0; r < 2; r++) {
        const rt = 0.42 + r * 0.42;
        const anc = new THREE.Vector3().lerpVectors(origin, end, rt);
        const reachGround = r === 0;
        const endY = reachGround ? -0.10 : 0.45 + rng() * 0.75;
        const swayX = (rng() - 0.5) * 0.16;
        const swayZ = (rng() - 0.5) * 0.16;
        const rPts = [
          anc.clone(),
          new THREE.Vector3(anc.x + swayX * 0.6, lerp(anc.y, endY, 0.5), anc.z + swayZ * 0.6),
          new THREE.Vector3(anc.x + swayX, endY, anc.z + swayZ),
        ];
        parts.push(taoOngNhanh(rPts, 0.032 + (reachGround ? 0.016 : 0), reachGround ? 0.026 : 0.012, 5, 4, seed + 300 + i * 7 + r, { nhuomFn: tintRe }));
      }
    }

    const gTree = gopHinhKhoi(parts, true);
    parts.forEach((p) => p.dispose());
    const mTree = new THREE.Mesh(gTree, layVatLieuVoCay());
    mTree.castShadow = true;
    mTree.receiveShadow = true;
    group.add(mTree);

    // Tán lá đa thoáng từng chùm phẳng ngang chồng nhẹ (tránh thành khối cầu đặc!)
    const fParts = [];
    for (let i = 0; i < foliageAnchors.length; i++) {
      const p = foliageAnchors[i];
      for (let l = 0; l < 3; l++) {
        const plane = new THREE.PlaneGeometry(1.55 + rng() * 0.75, 1.35 + rng() * 0.55);
        plane.rotateX(-Math.PI / 2 + (rng() - 0.5) * 0.55);
        plane.rotateY(rng() * Math.PI * 2);
        plane.translate(p.x + (rng() - 0.5) * 0.65, p.y + 0.10 + l * 0.22, p.z + (rng() - 0.5) * 0.65);
        fParts.push(plane);
      }
    }
    const gFol = gopHinhKhoi(fParts);
    fParts.forEach((p) => p.dispose());
    const mFol = new THREE.Mesh(gFol, layVatLieuLaDaCutout());
    mFol.castShadow = true;
    mFol.receiveShadow = true;
    group.add(mFol);
  }

  return group;
}

// ---------------------------------------------------------------------------
// 4. taoCong(): cổng nghĩa trang làng Bắc Bộ: 2 trụ vuông trát vôi vàng ố mốc,
//    đấu nắp & búp sen, mái ngói cong nối trên cao, biển TRỐNG không chữ,
//    hai cánh sắt cũ, userData.mo(t)
// ---------------------------------------------------------------------------
export function taoCong() {
  const group = new THREE.Group();
  group.name = 'CongLang';

  const wallParts = [];
  const addBox = (w, h, d, x, y, z, uv = 0.65, tint = [1, 1, 1], bevel = 0.018) => {
    const g = bevel > 0 ? taoKhoiVat(w, h, d, bevel, uv, 0.014, Math.round(Math.abs(x * 13 + y * 29))) : taoKhoiHop(w, h, d, uv);
    g.translate(x, y, z);
    datMauDinh(g, (px, py, pz, col, nx, ny) => {
      const ao = lerp(0.68, 1.0, smoothstep(-0.02, 0.50, py));
      col.setRGB(ao * tint[0], ao * tint[1], ao * tint[2]);
    });
    wallParts.push(g);
  };

  // Lọt lòng 3,60 m (x ∈ [-1.80, +1.80]), hai trụ tại ±2,19 m khớp hoàn hảo với raoTruoc!
  const pX = 2.19;
  for (const s of [-1, 1]) {
    const cx = s * pX;
    // Chân đế trụ gạch ốp
    addBox(0.96, 0.34, 0.96, cx, 0.13, 0, 0.72, [0.90, 0.86, 0.78]);
    // Thân trụ vuông trát vôi vàng ố mốc cao vút
    addBox(0.76, 3.86, 0.76, cx, 2.23, 0, 0.62, [1.0, 0.96, 0.88]);
    // Chỉ gờ ngang & khung ô trang trí lõm giả nổi trên mặt trụ
    addBox(0.84, 0.09, 0.84, cx, 1.05, 0, 0.72, [0.96, 0.92, 0.84], 0.012);
    addBox(0.84, 0.09, 0.84, cx, 3.30, 0, 0.72, [0.96, 0.92, 0.84], 0.012);
    // Đấu nắp trụ giật cấp kiểu Bắc Bộ (trên cao y = 4.16..4.52)
    addBox(0.96, 0.16, 0.96, cx, 4.24, 0, 0.75, [0.96, 0.92, 0.84], 0.018);
    addBox(0.78, 0.12, 0.78, cx, 4.38, 0, 0.75, [0.94, 0.90, 0.82], 0.014);
    addBox(0.90, 0.09, 0.90, cx, 4.48, 0, 0.75, [0.92, 0.88, 0.80], 0.014);

    // Búp sen đỉnh trụ (Lathe thanh thoát, không chạm mái nối!)
    const senPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.20, 0.02),
      new THREE.Vector2(0.24, 0.09),
      new THREE.Vector2(0.18, 0.18),
      new THREE.Vector2(0.22, 0.28),
      new THREE.Vector2(0.16, 0.42),
      new THREE.Vector2(0.07, 0.56),
      new THREE.Vector2(0.0, 0.64),
    ];
    let senGeo = new THREE.LatheGeometry(senPts, 10);
    senGeo.translate(cx, 4.52, 0);
    senGeo = ganUVHop(senGeo, 0.9);
    datMauDinh(senGeo, (x, y, z, col) => col.setRGB(0.96, 0.92, 0.82));
    wallParts.push(senGeo);
  }

  // Ngưỡng cửa gạch đá mòn chìm mép (-0.02)
  addBox(3.66, 0.08, 0.52, 0, 0.005, 0, 0.8, [0.80, 0.74, 0.68], 0.01);

  // Dầm ngang đỡ mái & khung biển cổng (cao hẳn trên cánh cổng max 2,90 m!)
  addBox(3.66, 0.58, 0.48, 0, 3.44, 0, 0.65, [0.96, 0.92, 0.84], 0.014);

  const gWall = gopHinhKhoi(wallParts, true);
  wallParts.forEach((p) => p.dispose());
  const mWall = new THREE.Mesh(gWall, layVatLieuVoiGach());
  mWall.castShadow = true;
  mWall.receiveShadow = true;
  group.add(mWall);

  // Biển cổng TRỐNG sạch hoàn toàn (dùng đá vôi nhẵn vàng kem ố nhẹ, KHÔNG gạch lở, KHÔNG chữ!)
  const signParts = [];
  const signF = taoKhoiVat(2.58, 0.40, 0.04, 0.008, 0.45, 0, 1);
  signF.translate(0, 3.44, 0.245);
  datMauDinh(signF, (x, y, z, col) => col.setRGB(1.06, 0.98, 0.82));
  signParts.push(signF);
  const signB = taoKhoiVat(2.58, 0.40, 0.04, 0.008, 0.45, 0, 2);
  signB.translate(0, 3.44, -0.245);
  datMauDinh(signB, (x, y, z, col) => col.setRGB(1.06, 0.98, 0.82));
  signParts.push(signB);
  const gSign = gopHinhKhoi(signParts, true);
  signParts.forEach((p) => p.dispose());
  const mSign = new THREE.Mesh(gSign, layVatLieuDaXanh());
  mSign.receiveShadow = true;
  group.add(mSign);

  // Mái ngói cong nối trên cao giữa hai trụ (nền & bờ nóc dùng gỗ/đất nung trầm, KHÔNG loang vôi gạch!)
  const { baseGeo: roofBase, instTiles } = taoMaiNgoiVietNam({
    rongX: 3.74,
    sauZ: 1.78,
    caoMai: 0.56,
    doVong: 0.14,
    nangGoc: 0.12,
    caoDay: 3.72,
    soCotNgoi: 20,
    laCong: true,
  });
  datMauDinh(roofBase, (x, y, z, col) => col.setRGB(0.68, 0.44, 0.34));
  const mRoofBase = new THREE.Mesh(roofBase, layVatLieuGoMuc());
  mRoofBase.castShadow = true;
  mRoofBase.receiveShadow = true;
  group.add(mRoofBase);
  group.add(instTiles);

  // Hai cánh cổng sắt cũ đơn giản (chạm sát trụ x = ±1.80, cao ≤ 3,02 m để mở xoay sạch!)
  const leafW = 1.77;
  const taoCanh = (sign) => {
    const pivot = new THREE.Group();
    pivot.position.set(sign * 1.80, 0, 0);
    const dir = -sign;
    const parts = [];

    const addBar = (w, h, d, cx, cy, cz, rx = 0, rz = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.translate(cx, cy, cz);
      parts.push(g);
    };

    // Khung đứng & ngang
    addBar(0.056, 2.58, 0.056, dir * 0.03, 1.36, 0);
    addBar(0.056, 2.74, 0.056, dir * (leafW - 0.03), 1.44, 0);
    addBar(leafW, 0.06, 0.05, dir * (leafW / 2), 0.12, 0);
    addBar(leafW, 0.05, 0.045, dir * (leafW / 2), 0.88, 0, 0, sign * 0.01);
    addBar(leafW, 0.05, 0.045, dir * (leafW / 2), 2.18, 0, 0, sign * -0.008);

    // Vòm cong trên cùng
    const archPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      archPts.push(new THREE.Vector3(dir * t * leafW, 2.60 + Math.sin(t * Math.PI * 0.5) * 0.28, 0));
    }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 12, 0.026, 5, false));

    // Song đứng sắt cũ (vài song hơi cong gỉ, KHÔNG giáo nhọn kiểu nhà thờ Tây)
    const count = 11;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const lx = dir * t * leafW;
      const topY = 2.60 + Math.sin(t * Math.PI * 0.5) * 0.28;
      const isBent = (sign < 0 && i === 6) || (sign > 0 && i === 4);
      const barH = topY - 0.12;
      addBar(0.024, barH, 0.024, lx, 0.12 + barH / 2, isBent ? 0.03 : 0, isBent ? 0.04 : 0, isBent ? dir * 0.04 : 0);
      // Hoa tròn đơn giản giữa khung trên
      if (i % 2 === 1 && i < count - 1) {
        const ring = new THREE.TorusGeometry(0.068, 0.012, 5, 10);
        ring.translate(lx + dir * (leafW / count) * 0.5, 2.38, 0);
        parts.push(ring);
      }
    }
    // Tấm tôn rỉ kín đoạn chân cổng cũ (đặc trưng cổng nghĩa trang quê Việt Nam)
    addBar(leafW - 0.08, 0.68, 0.016, dir * (leafW / 2), 0.50, 0);

    // Chốt khoen gỉ giữa cổng
    const handle = new THREE.TorusGeometry(0.055, 0.014, 5, 10);
    handle.translate(dir * (leafW - 0.12), 1.24, 0.045);
    parts.push(handle);

    const gLeaf = gopHinhKhoi(parts);
    parts.forEach((p) => p.dispose());
    const mLeaf = new THREE.Mesh(gLeaf, layVatLieuSat());
    mLeaf.castShadow = true;
    mLeaf.receiveShadow = true;
    pivot.add(mLeaf);
    return pivot;
  };

  const canhTrai = taoCanh(-1);
  const canhPhai = taoCanh(1);
  group.add(canhTrai, canhPhai);

  function mo(t = 0) {
    const k = clamp(Number(t) || 0, 0, 1);
    const goc = k * 1.82;
    canhTrai.rotation.y = goc;
    canhPhai.rotation.y = -goc;
  }

  mo(0);
  group.userData.mo = mo;
  return group;
}

// ---------------------------------------------------------------------------
// 5. taoRao(dai): tường gạch thấp trát vôi vàng ố tróc lở lộ gạch đỏ,
//    hàng gạch bông gió ô trám rỗng đất nung + song sắt cũ nhìn xuyên được ra ngoài
//    (kín không chui qua được, chỉ 2 draw call/đoạn để cả sân nhẹ!)
// ---------------------------------------------------------------------------
export function taoRao(dai = 12) {
  const len = Math.max(2.0, Number(dai) || 12);
  const group = new THREE.Group();
  group.name = `HangRao_${len.toFixed(1)}`;
  const rng = taoRng(Math.round(len * 37) + 409);

  const wallParts = [];
  const ironParts = [];

  // Tường gạch thấp trát vôi vàng (cao y = 0..0.72, chìm đáy -0.08)
  const lowWall = taoKhoiHop(len, 0.80, 0.28, 0.56);
  lowWall.translate(0, 0.32, 0);
  datMauDinh(lowWall, (x, y, z, col) => {
    const ao = lerp(0.68, 1.0, smoothstep(-0.06, 0.55, y));
    const endVar = 0.92 + 0.14 * (Math.sin(x * 0.27 + len) * 0.5 + 0.5);
    const s = ao * endVar;
    col.setRGB(s, s * 0.96, s * 0.88);
  });
  wallParts.push(lowWall);

  // Gờ tường giữa đỡ bông gió và song sắt (y = 0.72..0.79)
  const midCap = taoKhoiHop(len, 0.07, 0.35, 0.65);
  midCap.translate(0, 0.755, 0);
  datMauDinh(midCap, (x, y, z, col) => {
    const v = 0.80 + 0.14 * (Math.cos(x * 0.19 + len) * 0.5 + 0.5);
    col.setRGB(v, v * 0.95, v * 0.86);
  });
  wallParts.push(midCap);

  // Nhịp trụ gạch vuông trát vôi có đấu mũ trụ (đổi nhẹ màu đỉnh & lệch UV để không lặp lộ liễu)
  const bays = Math.max(1, Math.round(len / 4.2));
  const bayLen = len / bays;
  for (let i = 0; i <= bays; i++) {
    const px = -len / 2 + i * bayLen;
    const isEnd = i === 0 || i === bays;
    const pw = isEnd ? 0.48 : 0.40;
    const tiltZ = !isEnd && rng() < 0.20 ? (rng() - 0.5) * 0.025 : 0;
    const pShade = 0.84 + rng() * 0.20;
    const pWarm = 0.94 + rng() * 0.10;
    const uShift = rng();
    const vShift = rng();

    const post = taoKhoiHop(pw, 2.02, pw, 0.62);
    const postUV = post.attributes.uv;
    for (let k = 0; k < postUV.count; k++) postUV.setXY(k, postUV.getX(k) + uShift, postUV.getY(k) + vShift);
    post.rotateZ(tiltZ);
    post.translate(px, 0.95, 0);
    datMauDinh(post, (x, y, z, col) => {
      const ao = lerp(0.66, 1.0, smoothstep(-0.04, 0.75, y)) * pShade;
      col.setRGB(ao * pWarm, ao * 0.96, ao * 0.88);
    });
    wallParts.push(post);

    const cap = taoKhoiHop(pw + 0.14, 0.12, pw + 0.14, 0.72);
    cap.rotateZ(tiltZ);
    cap.translate(px, 2.02, 0);
    datMauDinh(cap, (x, y, z, col) => {
      const cShade = 0.86 + rng() * 0.14;
      col.setRGB(cShade, cShade * 0.95, cShade * 0.86);
    });
    wallParts.push(cap);
  }

  // Hàng gạch bông gió đất nung hình ô trám rỗng (tối ưu 8 tris/thanh, bước 0.35 m)
  const tileW = 0.35;
  const tileH = 0.26;
  const barT = 0.036;
  const taoThanhBongGio = (w, h, d, cx, cy, rz) => {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const pos = [];
    const uv = [];
    const q = (a, b, c, e) => {
      pos.push(...a, ...b, ...c, ...a, ...c, ...e);
      uv.push(0, 0, 1, 0, 1, 0.3, 0, 0, 1, 0.3, 0, 0.3);
    };
    const v = [
      [-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd],
      [-hw, -hh, hd], [hw, -hh, hd], [hw, -hh, -hd], [-hw, -hh, -hd],
    ];
    q(v[4], v[5], v[1], v[0]); // trước
    q(v[6], v[7], v[3], v[2]); // sau
    q(v[0], v[1], v[2], v[3]); // trên
    q(v[7], v[6], v[5], v[4]); // dưới
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    if (rz) g.rotateZ(rz);
    g.translate(cx, cy, 0);
    datMauDinh(g, (x, y, z, col) => col.setRGB(0.92, 0.50, 0.34));
    wallParts.push(g);
  };

  for (let i = 0; i < bays; i++) {
    const x0 = -len / 2 + i * bayLen + 0.20;
    const x1 = -len / 2 + (i + 1) * bayLen - 0.20;
    const span = x1 - x0;
    const bayShade = 0.84 + rng() * 0.18;
    const railTopBG = taoKhoiHop(span, 0.05, 0.24, 0.65);
    const rtUV = railTopBG.attributes.uv;
    const rtShift = rng();
    for (let k = 0; k < rtUV.count; k++) rtUV.setXY(k, rtUV.getX(k) + rtShift, rtUV.getY(k));
    railTopBG.translate((x0 + x1) / 2, 1.075, 0);
    datMauDinh(railTopBG, (x, y, z, col) => col.setRGB(0.88 * bayShade, 0.84 * bayShade, 0.75 * bayShade));
    wallParts.push(railTopBG);

    const nBG = Math.max(4, Math.round(span / tileW));
    const step = span / nBG;
    for (let j = 0; j < nBG; j++) {
      const cx = x0 + (j + 0.5) * step;
      const cy = 0.92;
      taoThanhBongGio(step * 0.72, barT, 0.14, cx - step * 0.25, cy + tileH * 0.22, Math.PI * 0.22);
      taoThanhBongGio(step * 0.72, barT, 0.14, cx + step * 0.25, cy + tileH * 0.22, -Math.PI * 0.22);
      taoThanhBongGio(step * 0.72, barT, 0.14, cx - step * 0.25, cy - tileH * 0.22, -Math.PI * 0.22);
      taoThanhBongGio(step * 0.72, barT, 0.14, cx + step * 0.25, cy - tileH * 0.22, Math.PI * 0.22);
    }

    const cxBay = (x0 + x1) / 2;
    for (const ry of [1.14, 1.84]) {
      const rBar = new THREE.BoxGeometry(span, 0.036, 0.036);
      rBar.translate(cxBay, ry, 0);
      ironParts.push(rBar);
    }
    const nBars = Math.max(3, Math.floor(span / 0.27));
    for (let j = 0; j <= nBars; j++) {
      const bx = x0 + (j / nBars) * span;
      if (j === 0 || j === nBars) continue;
      const lean = rng() < 0.12 ? (rng() - 0.5) * 0.05 : 0;
      const bar = new THREE.CylinderGeometry(0.014, 0.014, 0.74, 3, 1, true);
      if (lean) bar.rotateZ(lean);
      bar.translate(bx, 1.49, 0);
      ironParts.push(bar);
    }
  }

  const gWall = gopHinhKhoi(wallParts, true);
  wallParts.forEach((p) => p.dispose());
  const mWall = new THREE.Mesh(gWall, layVatLieuVoiGach());
  mWall.castShadow = false;
  mWall.receiveShadow = true;
  group.add(mWall);

  const gIron = gopHinhKhoi(ironParts);
  ironParts.forEach((p) => p.dispose());
  const mIron = new THREE.Mesh(gIron, layVatLieuSat());
  mIron.castShadow = true;
  mIron.receiveShadow = true;
  group.add(mIron);

  return group;
}

// ---------------------------------------------------------------------------
// 6. taoNhaMo(): miếu nhỏ gạch trát vôi vàng ố mốc, mái ngói âm dương đầu đao
//    cong nhẹ, cửa gỗ bức bàn mục hé, bệ thềm gạch, bát hương lạnh, lòng tối
// ---------------------------------------------------------------------------
export function taoNhaMo() {
  const group = new THREE.Group();
  group.name = 'MieuNho';

  const wallParts = [];
  const addWall = (w, h, d, x, y, z, uv = 0.55, tint = [1, 1, 1], rx = 0, rz = 0, b = 0.018) => {
    const g = b > 0 ? taoKhoiVat(w, h, d, b, uv, 0.014, Math.round(Math.abs(x * 17 + y * 31 + z * 11))) : taoKhoiHop(w, h, d, uv);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    datMauDinh(g, (px, py, pz, col, nx, ny) => {
      const ao = lerp(0.60, 1.0, smoothstep(-0.02, 0.72, py));
      const eave = py > 2.25 && ny < 0.3 ? 0.78 : 1.0;
      const trong = Math.abs(px) < 1.24 && pz > -1.33 && pz < 1.15 && py > 0.24 && py < 2.6 ? 0.55 : 1; // lòng miếu tối hơn ngoài
      const s = ao * eave * trong;
      col.setRGB(s * tint[0], s * tint[1], s * tint[2]);
    });
    wallParts.push(g);
  };

  // Bệ thềm gạch đỏ cũ lún nhẹ (cùng footprint bản cũ ~3,8 x 4,3 m)
  addWall(3.84, 0.18, 4.30, 0, 0.04, 0.06, 0.72, [0.90, 0.58, 0.44], 0.012, -0.012, 0.022);
  addWall(3.40, 0.18, 3.82, -0.02, 0.21, 0.02, 0.72, [0.94, 0.62, 0.46], 0.008, -0.008, 0.020);
  // Bậc tam cấp trước cửa
  addWall(1.48, 0.14, 0.46, 0, 0.06, 2.02, 0.75, [0.88, 0.56, 0.42], 0.01, -0.01, 0.018);

  // Tường gạch trát vôi vàng ố mốc 4 mặt (chừa cửa bức bàn x ∈ [-0.60, +0.60])
  addWall(0.32, 2.24, 3.06, -1.36, 1.40, -0.08, 0.52, [1.02, 0.96, 0.84]);
  addWall(0.32, 2.24, 3.06, 1.36, 1.40, -0.08, 0.52, [1.02, 0.96, 0.84]);
  addWall(3.04, 2.24, 0.32, 0, 1.40, -1.45, 0.52, [1.02, 0.96, 0.84]);
  addWall(0.92, 2.24, 0.34, -1.06, 1.40, 1.30, 0.52, [1.02, 0.96, 0.84]);
  addWall(0.92, 2.24, 0.34, 1.06, 1.40, 1.30, 0.52, [1.02, 0.96, 0.84]);
  addWall(1.24, 0.44, 0.34, 0, 2.30, 1.30, 0.52, [1.02, 0.96, 0.84]);

  // 4 trụ ốp góc vuông trát vôi
  for (const sx of [-1.46, 1.46]) {
    for (const sz of [-1.54, 1.38]) {
      addWall(0.30, 2.28, 0.30, sx, 1.42, sz, 0.65, [0.96, 0.90, 0.80]);
    }
  }
  // Phào cổ diềm chạy quanh dưới mái
  addWall(3.38, 0.14, 3.42, 0, 2.50, -0.08, 0.65, [0.92, 0.86, 0.76], 0, 0, 0.014);

  // Bệ thờ nhỏ bằng gạch trát vôi đặt ngay trong lòng cửa + bát hương lạnh (nhìn rõ qua cửa mở hé!)
  addWall(1.10, 0.56, 0.50, 0, 0.58, -0.62, 0.70, [0.90, 0.86, 0.78], 0, 0, 0.014);
  // Bát hương gốm xám lạnh (LatheGeometry)
  const bhPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.10, 0.03),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.128, 0.175),
    new THREE.Vector2(0.148, 0.205),
    new THREE.Vector2(0.116, 0.205),
    new THREE.Vector2(0.104, 0.16),
    new THREE.Vector2(0.0, 0.172),
  ];
  let bhGeo = new THREE.LatheGeometry(bhPts, 12);
  bhGeo.translate(0.04, 0.86, -0.66);
  datMauDinh(bhGeo, (x, y, z, col) => {
    const isAsh = y > 1.02;
    col.setRGB(isAsh ? 0.76 : 0.62, isAsh ? 0.74 : 0.60, isAsh ? 0.68 : 0.62);
  });
  wallParts.push(ganUVHop(bhGeo, 1.5));

  // Chân hương cũ nguội tàn cắm lởm chởm trong bát
  const rng = taoRng(3407);
  for (let i = 0; i < 7; i++) {
    const st = new THREE.CylinderGeometry(0.006, 0.006, 0.16 + rng() * 0.09, 4);
    st.rotateZ((rng() - 0.5) * 0.48);
    st.rotateX((rng() - 0.5) * 0.42);
    st.translate(0.04 + (rng() - 0.5) * 0.06, 1.10, -0.66 + (rng() - 0.5) * 0.06);
    datMauDinh(st, (x, y, z, col) => col.setRGB(0.76, 0.30, 0.24));
    wallParts.push(st);
  }

  const gWall = gopHinhKhoi(wallParts, true);
  wallParts.forEach((p) => p.dispose());
  const mWall = new THREE.Mesh(gWall, layVatLieuVoiGach());
  mWall.castShadow = true;
  mWall.receiveShadow = true;
  group.add(mWall);

  // Mái ngói âm dương cong nhẹ đầu đao gọn (để chung gỗ nền mái + khung cửa bức bàn vào 1 mesh!)
  const woodParts = [];
  const { baseGeo: roofBase, instTiles } = taoMaiNgoiVietNam({
    rongX: 4.10,
    sauZ: 3.94,
    caoMai: 1.02,
    doVong: 0.12,
    nangGoc: 0.10,
    caoDay: 2.50,
    soCotNgoi: 20,
    laCong: false,
  });
  roofBase.translate(0, 0, -0.06);
  instTiles.position.set(0, 0, -0.06);
  datMauDinh(roofBase, (x, y, z, col) => col.setRGB(0.64, 0.42, 0.34));
  woodParts.push(roofBase);

  // Khung cửa gỗ lim
  const addFrame = (w, h, d, x, y, z) => {
    const f = taoKhoiHop(w, h, d, 0.9);
    f.translate(x, y, z);
    datMauDinh(f, (px, py, pz, col) => col.setRGB(0.84, 0.72, 0.62));
    woodParts.push(f);
  };
  addFrame(0.11, 1.82, 0.14, -0.60, 1.20, 1.44);
  addFrame(0.11, 1.82, 0.14, 0.60, 1.20, 1.44);
  addFrame(1.34, 0.13, 0.18, 0, 2.12, 1.44);
  addFrame(1.30, 0.08, 0.22, 0, 0.34, 1.42);

  // Cửa gỗ bức bàn mục hé (2 cánh có pano nổi/lõm + chấn song dọc nhỏ nửa trên)
  const buildDoorLeaf = (hingeX, dir, angleY) => {
    const leafParts = [];
    const lw = 0.56;
    const lh = 1.72;
    const panel = new THREE.BoxGeometry(lw, lh, 0.048);
    panel.translate(dir * lw / 2, lh / 2, 0);
    leafParts.push(panel);
    // Đố gỗ nổi tạo khung bức bàn 3 tầng
    for (const fy of [0.16, 0.78, 1.62]) {
      const bar = new THREE.BoxGeometry(lw, 0.09, 0.072);
      bar.translate(dir * lw / 2, fy, 0.01);
      leafParts.push(bar);
    }
    for (const fx of [0.05, lw - 0.05]) {
      const stile = new THREE.BoxGeometry(0.08, lh, 0.072);
      stile.translate(dir * fx, lh / 2, 0.01);
      leafParts.push(stile);
    }
    // Pano giữa hơi mục xệ
    const pMid = new THREE.BoxGeometry(lw - 0.18, 0.44, 0.062);
    pMid.translate(dir * lw / 2, 0.47, 0.012);
    leafParts.push(pMid);

    const gLeaf = gopHinhKhoi(leafParts);
    leafParts.forEach((g) => g.dispose());
    gLeaf.rotateY(angleY);
    datMauDinh(gLeaf, (px, py, pz, col) => {
      const damp = lerp(0.55, 1.0, smoothstep(0, 0.79, py));
      col.setRGB(damp * 0.96, damp * 0.80, damp * 0.64);
    });
    return gLeaf;
  };
  // Hai cánh cửa rời, đóng kín; userData.mo(0..1) mở ra ngoài
  const canhCua = [[-0.56, 1], [0.56, -1]].map(([hx, dir]) => {
    const m = new THREE.Mesh(ganUVHop(buildDoorLeaf(0, dir, 0), 0.9), layVatLieuGoMuc());
    m.castShadow = m.receiveShadow = true;
    m.position.set(hx, 0.36, 1.42);
    group.add(m);
    return m;
  });
  group.userData.mo = (u) => { canhCua[0].rotation.y = -1.78 * u; canhCua[1].rotation.y = 1.62 * u; };

  const gWood = gopHinhKhoi(woodParts, true);
  woodParts.forEach((p) => p.dispose());
  const mWood = new THREE.Mesh(gWood, layVatLieuGoMuc());
  mWood.castShadow = true;
  mWood.receiveShadow = true;
  group.add(mWood);

  group.add(instTiles);
  return group;
}

// ---------------------------------------------------------------------------
// 7. taoDenVo(): đèn bão dầu hoả cũ bị vỡ, mảnh kính đỏ userData.kinh thấy rõ
// ---------------------------------------------------------------------------
export function taoDenVo() {
  const group = new THREE.Group();
  group.name = 'DenBaoVo';

  const metalParts = [];
  const basePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.118, 0.022),
    new THREE.Vector2(0.102, 0.056),
    new THREE.Vector2(0.072, 0.082),
    new THREE.Vector2(0.068, 0.104),
    new THREE.Vector2(0.036, 0.112),
    new THREE.Vector2(0.036, 0.138),
    new THREE.Vector2(0.012, 0.138),
  ];
  metalParts.push(new THREE.LatheGeometry(basePts, 16));

  const capPts = [
    new THREE.Vector2(0.072, 0.275),
    new THREE.Vector2(0.086, 0.288),
    new THREE.Vector2(0.058, 0.318),
    new THREE.Vector2(0.052, 0.348),
    new THREE.Vector2(0.028, 0.368),
    new THREE.Vector2(0.0, 0.374),
  ];
  metalParts.push(new THREE.LatheGeometry(capPts, 16));

  // 2 ống dẫn khí cong hai bên đặc trưng đèn bão Việt Nam
  for (const s of [-1, 1]) {
    metalParts.push(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.094, 0.054, 0),
          new THREE.Vector3(s * 0.136, 0.175, 0),
          new THREE.Vector3(s * 0.112, 0.275, 0),
          new THREE.Vector3(s * 0.060, 0.312, 0),
        ]),
        12,
        0.014,
        6,
        false
      )
    );
  }
  // Lồng dây bảo vệ cong vẹo
  for (const a of [0.6, -0.6, Math.PI - 0.6, Math.PI + 0.6]) {
    const wx = Math.cos(a) * 0.102;
    const wz = Math.sin(a) * 0.102;
    metalParts.push(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(wx * 0.90, 0.092, wz * 0.90),
          new THREE.Vector3(wx * 1.08, 0.185, wz * 1.08),
          new THREE.Vector3(wx * 0.90, 0.282, wz * 0.90),
        ]),
        6,
        0.0045,
        4,
        false
      )
    );
  }
  // Quai xách sắt ngả nghiêng
  metalParts.push(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.082, 0.305, 0),
        new THREE.Vector3(-0.100, 0.285, 0.13),
        new THREE.Vector3(0.0, 0.258, 0.185),
        new THREE.Vector3(0.100, 0.285, 0.13),
        new THREE.Vector3(0.082, 0.305, 0),
      ]),
      12,
      0.006,
      5,
      false
    )
  );

  const gMetal = gopHinhKhoi(metalParts);
  metalParts.forEach((p) => p.dispose());
  const mMetal = new THREE.Mesh(gMetal, layVatLieuSat());
  mMetal.castShadow = true;
  mMetal.receiveShadow = true;
  group.add(mMetal);

  // Chụp kính trong vỡ răng cưa
  const glassParts = [];
  const globe = new THREE.CylinderGeometry(0.072, 0.066, 0.16, 12, 2, true, 0.25, Math.PI * 1.32);
  globe.translate(0, 0.192, 0);
  bienDangGeo(globe, (x, y, z) => {
    const belly = 1 + Math.sin(((y - 0.11) / 0.16) * Math.PI) * 0.26;
    const jag = y > 0.22 ? Math.sin(Math.atan2(z, x) * 5) * 0.036 : 0;
    return [x * belly, y + jag, z * belly];
  });
  glassParts.push(globe);

  for (let i = 0; i < 3; i++) {
    const sh = new THREE.ConeGeometry(0.028, 0.062, 3);
    sh.scale(1, 0.22, 0.78);
    sh.rotateY(i * 2.1 + 0.5);
    sh.translate(-0.14 + i * 0.08, 0.010, 0.11 + (i % 2) * 0.06);
    glassParts.push(sh);
  }
  const gGlass = gopHinhKhoi(glassParts);
  glassParts.forEach((p) => p.dispose());
  const matClear = new THREE.MeshStandardMaterial({
    color: 0xb4beb8,
    roughness: 0.18,
    metalness: 0.10,
    envMap: layEnvNuoc(),
    envMapIntensity: 0.90,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(gGlass, matClear));

  // Mảnh kính đỏ rõ nét userData.kinh (nằm cạnh chân đèn bão)
  const redShape = new THREE.Shape();
  redShape.moveTo(0, 0);
  redShape.lineTo(0.132, 0.016);
  redShape.lineTo(0.096, 0.115);
  redShape.lineTo(0.022, 0.088);
  redShape.lineTo(-0.040, 0.036);
  redShape.closePath();
  const redGeo = new THREE.ExtrudeGeometry(redShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  redGeo.rotateX(-Math.PI / 2 + 0.28);
  redGeo.rotateY(0.72);
  redGeo.translate(0.14, 0.018, 0.16);

  const matRed = new THREE.MeshStandardMaterial({
    color: 0x9b1016,
    emissive: 0x240304,
    emissiveIntensity: 0.28,
    roughness: 0.16,
    metalness: 0.24,
    envMap: layEnvNuoc(),
    envMapIntensity: 0.85,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide,
  });
  const mRed = new THREE.Mesh(redGeo, matRed);
  mRed.name = 'ManhKinhDo';
  group.add(mRed);
  group.userData.kinh = mRed;

  return group;
}

// ---------------------------------------------------------------------------
// 8. taoTroi(): vòm trời đêm trăng rộng 165 m khớp màu sương 0x16222f
// ---------------------------------------------------------------------------
export function taoTroi() {
  const group = new THREE.Group();
  group.name = 'TroiDem';

  const uniforms = {
    uMoonDir: { value: HUONG_TRANG.clone() },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uMoonDir;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float s = 0.0; float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += noise(p) * a;
          p = p * 2.04 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 zenith = vec3(0.008, 0.016, 0.030);
        vec3 midSky = vec3(0.012, 0.024, 0.044);
        vec3 horizon = vec3(0.014, 0.026, 0.044);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.34, h));
        col = mix(col, zenith, smoothstep(0.28, 0.90, h));

        vec3 mDir = normalize(uMoonDir);
        float cosM = dot(d, mDir);
        col += vec3(0.18, 0.28, 0.44) * pow(max(0.0, cosM), 6.0) * 0.14;
        col += vec3(0.45, 0.62, 0.82) * pow(max(0.0, cosM), 44.0) * 0.28;

        float moonDisc = smoothstep(0.9978, 0.9985, cosM);
        if (moonDisc > 0.001) {
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), mDir));
          vec3 up = cross(mDir, right);
          vec2 mp = vec2(dot(d, right), dot(d, up)) * 34.0;
          float maria = fbm(mp * 2.0 + 3.0);
          float crater = fbm(mp * 5.2 + 1.2);
          vec3 moonCol = mix(vec3(0.58, 0.66, 0.76), vec3(0.94, 0.96, 1.0), smoothstep(0.28, 0.72, maria * 0.75 + crater * 0.25));
          col = mix(col, moonCol, moonDisc);
        }

        if (d.y > 0.08) {
          vec2 sg = d.xz / (d.y + 0.34) * 160.0;
          vec2 id = floor(sg);
          vec2 gv = fract(sg) - 0.5;
          float rnd = hash21(id);
          if (rnd > 0.989) {
            float twinkle = 0.72 + 0.28 * sin(uTime * (1.1 + rnd * 2.2) + rnd * 50.0);
            float star = smoothstep(0.16, 0.02, length(gv)) * twinkle;
            float fade = smoothstep(0.08, 0.30, d.y) * (1.0 - smoothstep(0.94, 0.994, cosM));
            col += vec3(0.65, 0.76, 0.92) * star * fade * (0.35 + fract(rnd * 37.0) * 0.45);
          }
        }

        if (d.y > 0.0) {
          vec2 cuv = d.xz / (d.y + 0.22) * 1.45 + vec2(uTime * 0.015, uTime * 0.005);
          float cloud = smoothstep(0.36, 0.78, fbm(cuv) * 0.68 + fbm(cuv * 2.15 + vec2(-uTime * 0.008, 4.1)) * 0.32);
          vec3 cloudCol = mix(vec3(0.020, 0.036, 0.056), vec3(0.19, 0.28, 0.40), pow(max(0.0, cosM), 6.0) * 0.90 + 0.10);
          col = mix(col, cloudCol, cloud * smoothstep(0.0, 0.14, d.y) * 0.70);
          col = mix(col, vec3(0.66, 0.76, 0.88), moonDisc * cloud * 0.24);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(165, 28, 16), mat);
  dome.renderOrder = -20;
  group.add(dome);

  group.userData.troi = (giay = 0) => {
    uniforms.uTime.value = Number(giay) || 0;
  };
  return group;
}

// ---------------------------------------------------------------------------
// 9. taoSuong(): sương là đà mặt đất mềm hòa vào FogExp2
// ---------------------------------------------------------------------------
function layTextureSuong() {
  if (KHO.suongTex) return KHO.suongTex;
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const fbm = taoNoise2D(1511);
  const img = ctx.createImageData(sz, sz);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const r = Math.hypot((x / sz - 0.5) * 2, (y / sz - 0.5) * 2);
      const radial = Math.pow(Math.max(0, 1 - r), 2.15);
      const wisp = fbm((x / sz) * 5.6 + 2.1, (y / sz) * 5.6 + 1.3, 4);
      const alpha = clamp(radial * (0.36 + wisp * 0.90), 0, 1);
      const i = (y * sz + x) * 4;
      img.data[i] = 96;
      img.data[i + 1] = 118;
      img.data[i + 2] = 140;
      img.data[i + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  KHO.suongTex = taoTexture(cc, { srgb: true });
  return KHO.suongTex;
}

export function taoSuong() {
  const group = new THREE.Group();
  group.name = 'SuongThap';

  const count = 28;
  const geo = new THREE.PlaneGeometry(14.5, 14.5);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: layTextureSuong(),
    transparent: true,
    opacity: 0.082,
    depthWrite: false,
    fog: true,
    side: THREE.DoubleSide,
  });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.renderOrder = 4;
  const rng = taoRng(1607);
  const seeds = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const inRoad = i >= 18;
    seeds.push({
      x: inRoad ? (rng() - 0.5) * 32 : (rng() - 0.5) * 40,
      z: inRoad ? 18 + rng() * 38 : (rng() - 0.5) * 42,
      y: 0.12 + rng() * 0.38,
      s: 0.80 + rng() * 0.92,
      vx: 0.22 + rng() * 0.32,
      vz: (rng() - 0.5) * 0.14,
      rot: rng() * Math.PI * 2,
      phase: rng() * Math.PI * 2,
    });
  }

  function troi(giay = 0) {
    const t = Number(giay) || 0;
    for (let i = 0; i < count; i++) {
      const sd = seeds[i];
      const px = ((sd.x + sd.vx * t + 26) % 52 + 52) % 52 - 26;
      const pz = ((sd.z + sd.vz * t + 26) % 82 + 82) % 82 - 26;
      const py = sd.y + Math.sin(t * 0.32 + sd.phase) * 0.04;
      const sc = sd.s * (0.94 + Math.sin(t * 0.25 + sd.phase) * 0.07);
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, sd.rot + t * 0.02, 0);
      dummy.scale.set(sc, 1, sc * 0.90);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  troi(0);
  group.add(inst);
  group.userData.troi = troi;
  return group;
}

// ---------------------------------------------------------------------------
// 10. taoNgoaiCong(): gốc ở giữa cổng (0,0,0), sân trong vuông 43 m ở z = -21,5.
//     Đường đất trên bờ đê kéo +z > 45 m, hai bên ruộng lúa đã gặt còn gốc rạ &
//     nước loáng tối, bụi tre, hàng cau, cột điện bê tông + 1 đèn vàng leo lét,
//     luỹ tre & mái nhà làng xa mờ trong sương (không vực, không khoảng đen!).
// ---------------------------------------------------------------------------
function tamDuongNgoai(z) {
  if (z <= 8) return 0;
  const u = (z - 8) / 42;
  return Math.sin(clamp(u, 0, 1.8) * Math.PI * 0.85) * 3.2 * smoothstep(8, 22, z);
}

const outNoise = taoNoise2D(2617);

function tinhDoCaoNgoai(x, z) {
  // Khoảng cách từ mép nghĩa trang 43x43 (x ∈ [-21.5, 21.5], z ∈ [-43, 0])
  const dxC = Math.max(0, Math.abs(x) - 21.5);
  const dzC = z > 0 ? z : z < -43 ? -43 - z : 0;
  const distCem = Math.hypot(dxC, dzC);
  const cemBlend = smoothstep(0.6, 3.8, distCem);

  // Dike road chạy từ cổng ra xa (+Z), giữ y ≈ 0 gần cổng và bằng phẳng để bước ra êm!
  let dikeMask = 0;
  let roadProfile = 0;
  if (z > -0.4) {
    const cx = tamDuongNgoai(z);
    const dx = Math.abs(x - cx);
    dikeMask = (1 - smoothstep(2.6, 5.2, dx)) * smoothstep(-0.4, 2.2, z);
    const rut = Math.exp(-Math.pow((dx - 0.82) / 0.30, 2)) * -0.042;
    const crown = Math.exp(-Math.pow(dx / 0.48, 2)) * 0.020;
    roadProfile = (rut + crown) * smoothstep(0.5, 3.0, z);
  }

  // Ruộng lúa đồng bằng trũng thấp -0,52 m so với bờ đê & mặt sân nghĩa trang!
  const nGentle = (outNoise(x * 0.04, z * 0.04, 2) - 0.5) * 0.08;
  const paddyDrop = -0.52 * cemBlend * (1 - dikeMask);

  // Bờ ruộng hẹp nhô rõ hơn giữa các thửa ruộng chữ nhật
  const bundZ = Math.abs(((z + 200) % 13) - 6.5);
  const bundX = Math.abs(((x + 200) % 15) - 7.5);
  const onBund = Math.max(1 - smoothstep(0.32, 0.78, bundZ), 1 - smoothstep(0.32, 0.78, bundX));
  const bundLift = onBund * 0.34 * cemBlend * (1 - dikeMask);

  const roadBase = dikeMask * smoothstep(3.0, 26.0, z) * 0.12;
  return paddyDrop + bundLift + roadBase + roadProfile + nGentle * (1 - dikeMask * 0.9);
}

function taoLuoiDatNgoai() {
  const segX = 58;
  const segZ = 62;
  const xMin = -98;
  const xMax = 98;
  const zMin = -96;
  const zMax = 98;

  const xs = [];
  for (let i = 0; i <= segX; i++) xs.push(lerp(xMin, xMax, i / segX));
  xs.push(-40, -21.35, -3.0, 0, 3.0, 21.35, 40);
  xs.sort((a, b) => a - b);
  const ux = xs.filter((v, i) => i === 0 || Math.abs(v - xs[i - 1]) > 0.25);

  const zs = [];
  for (let i = 0; i <= segZ; i++) zs.push(lerp(zMin, zMax, i / segZ));
  zs.push(-58, -42.85, -0.15, 0.2, 4, 12, 20, 32, 45, 58);
  zs.sort((a, b) => a - b);
  const uz = zs.filter((v, i) => i === 0 || Math.abs(v - zs[i - 1]) > 0.25);

  const nx = ux.length;
  const nz = uz.length;
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  const cTmp = new THREE.Color();

  for (let j = 0; j < nz; j++) {
    const z = uz[j];
    for (let i = 0; i < nx; i++) {
      const x = ux[i];
      const y = tinhDoCaoNgoai(x, z);
      pos.push(x, y, z);
      uv.push((x - xMin) / (xMax - xMin), (z - zMin) / (zMax - zMin));

      const n1 = outNoise(x * 0.09 + 2, z * 0.09 + 5, 3);
      const isLowPaddy = y < -0.34;

      // Màu cỏ bờ đê & bờ ruộng
      let r = lerp(0.22, 0.30, n1);
      let g = lerp(0.27, 0.32, n1);
      let b = lerp(0.13, 0.16, n1);

      // Đất bùn ruộng lúa đã gặt (nâu sẫm - ô-liu ẩm, tách rõ khỏi bờ ruộng xanh cỏ!)
      if (isLowPaddy) {
        const wetPlot = ((Math.floor((x + 200) / 15) + Math.floor((z + 200) / 13)) % 2) === 0;
        r = wetPlot ? 0.12 + n1 * 0.05 : 0.20 + n1 * 0.06;
        g = wetPlot ? 0.13 + n1 * 0.04 : 0.17 + n1 * 0.05;
        b = wetPlot ? 0.10 + n1 * 0.03 : 0.10 + n1 * 0.04;
      }

      // Đường đất sét trên bờ đê dẫn ra làng xa (ấm màu đất hơn, bớt xám trắng)
      if (z > -0.25) {
        const cx = tamDuongNgoai(z);
        const dx = Math.abs(x - cx);
        const road = 1 - smoothstep(1.9, 2.75, dx);
        const rut = Math.exp(-Math.pow((dx - 0.82) / 0.30, 2));
        let rr = 0.32 * (0.9 + n1 * 0.2);
        let rg = 0.24 * (0.9 + n1 * 0.2);
        let rb = 0.16 * (0.9 + n1 * 0.2);
        rr = lerp(rr, 0.16, rut * 0.78);
        rg = lerp(rg, 0.12, rut * 0.78);
        rb = lerp(rb, 0.08, rut * 0.78);
        r = lerp(r, rr, road);
        g = lerp(g, rg, road);
        b = lerp(b, rb, road);
      }

      cTmp.setRGB(clamp(r * 1.75, 0, 1), clamp(g * 1.75, 0, 1), clamp(b * 1.75, 0, 1));
      col.push(cTmp.r, cTmp.g, cTmp.b);
    }
  }

  for (let j = 0; j < nz - 1; j++) {
    const zc = (uz[j] + uz[j + 1]) * 0.5;
    for (let i = 0; i < nx - 1; i++) {
      const xc = (ux[i] + ux[i + 1]) * 0.5;
      if (Math.abs(xc) < 21.30 && zc > -42.80 && zc < -0.20) continue;
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function taoNgoaiCong() {
  const group = new THREE.Group();
  group.name = 'NgoaiCongLang';
  const rng = taoRng(2741);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  // 1. Mặt địa hình bờ đê + ruộng lúa đồng bằng + bờ thửa
  const geoGround = taoLuoiDatNgoai();
  const meshGround = new THREE.Mesh(geoGround, layVatLieuDatNgoai());
  meshGround.receiveShadow = true;
  meshGround.castShadow = false;
  group.add(meshGround);

  // 2. Nước loáng tối trên các thửa ruộng lúa đã gặt + vệt bánh xe (1 draw call, KHÔNG trắng loá!)
  const waterParts = [];
  const paddyPlots = [
    [-12, 12], [-12, 26], [-12, 40], [-28, 18], [-28, 34],
    [13, 14], [13, 28], [13, 42], [29, 20], [29, 36],
    [-30, -18], [30, -18], [-10, -52], [10, -52],
  ];
  for (const [px, pz] of paddyPlots) {
    const pg = new THREE.PlaneGeometry(11.5, 9.8);
    pg.rotateX(-Math.PI / 2);
    pg.translate(px, -0.455, pz);
    waterParts.push(pg);
  }
  const gWater = gopHinhKhoi(waterParts);
  waterParts.forEach((p) => p.dispose());
  const mWater = new THREE.Mesh(gWater, layVatLieuNuocVung());
  mWater.receiveShadow = true;
  group.add(mWater);

  // 3. Gốc rạ ruộng lúa đã gặt xếp hàng rõ rệt (InstancedMesh, tối ưu mật độ)
  const stubGeo = taoHinhKhoiKhoiCo(0.76, 0.34);
  const stubPos = [];
  for (const [px, pz] of paddyPlots) {
    for (let dx = -4.6; dx <= 4.6; dx += 1.35) {
      for (let dz = -3.9; dz <= 3.9; dz += 1.45) {
        if (rng() < 0.16) continue;
        const sx = px + dx + (rng() - 0.5) * 0.18;
        const sz = pz + dz + (rng() - 0.5) * 0.18;
        if (Math.abs(sx - tamDuongNgoai(sz)) < 4.4 && sz > -0.5) continue;
        stubPos.push({ x: sx, z: sz, s: 0.90 + rng() * 0.42 });
      }
    }
  }
  const instStub = new THREE.InstancedMesh(stubGeo, layVatLieuGocRa(), stubPos.length);
  instStub.receiveShadow = true;
  for (let i = 0; i < stubPos.length; i++) {
    const sp = stubPos[i];
    dummy.position.set(sp.x, tinhDoCaoNgoai(sp.x, sp.z) - 0.02, sp.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(sp.s, sp.s * (0.75 + rng() * 0.5), sp.s);
    dummy.updateMatrix();
    instStub.setMatrixAt(i, dummy.matrix);
    const t = 0.72 + rng() * 0.34;
    cTmp.setRGB(t * 1.05, t * 0.94, t * 0.70);
    instStub.setColorAt(i, cTmp);
  }
  instStub.instanceMatrix.needsUpdate = true;
  if (instStub.instanceColor) instStub.instanceColor.needsUpdate = true;
  group.add(instStub);

  // 4. Bụi tre làng & hàng cau (thân gộp 1 mesh vertexColors, lá tách 2 InstancedMesh alpha!)
  const trunkParts = [];
  const bambooLeafPos = [];
  const arecaFrondPos = [];

  const addBambooClump = (cx, cz, culmCount = 10, scaleH = 1.0) => {
    const baseY = tinhDoCaoNgoai(cx, cz) - 0.08;
    const tintTre = (x, y, z, t, c) => {
      c.setRGB(lerp(0.42, 0.56, t), lerp(0.48, 0.62, t), lerp(0.28, 0.34, t));
    };
    for (let i = 0; i < culmCount; i++) {
      const a = (i / culmCount) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const rOff = 0.12 + rng() * 0.62;
      const lean = 1.4 + rng() * 2.4;
      const h = (5.4 + rng() * 2.8) * scaleH;
      const p0 = new THREE.Vector3(cx + Math.cos(a) * rOff, baseY, cz + Math.sin(a) * rOff);
      const p1 = new THREE.Vector3(p0.x + Math.cos(a) * lean * 0.28, baseY + h * 0.58, p0.z + Math.sin(a) * lean * 0.28);
      const p2 = new THREE.Vector3(p0.x + Math.cos(a) * lean * 1.15, baseY + h * 0.94, p0.z + Math.sin(a) * lean * 1.15);
      trunkParts.push(taoOngNhanh([p0, p1, p2], 0.068, 0.020, 4, 4, 4100 + i, { nhuomFn: tintTre }));

      // 3 chùm lá tre mềm rủ dọc thân cong (dày ấm, không thành chổi cứng!)
      bambooLeafPos.push({ p: p1.clone().lerp(p2, 0.22), rotY: a + rng() * 1.2, sc: 1.55 + rng() * 0.55 });
      bambooLeafPos.push({ p: p1.clone().lerp(p2, 0.62), rotY: a + 1.0 + rng() * 1.2, sc: 1.75 + rng() * 0.62 });
      bambooLeafPos.push({ p: p2.clone(), rotY: a + 2.0 + rng() * 1.2, sc: 1.85 + rng() * 0.68 });
    }
  };

  const bambooSpots = [
    [-7.2, 8.5, 9, 0.95], [8.0, 11.5, 10, 1.05], [-8.8, 25.0, 11, 1.08],
    [10.2, 32.0, 10, 1.10], [-14.0, 44.0, 9, 1.02], [11.5, 46.5, 11, 1.12],
    // Quanh 3 mặt ngoài rào nghĩa trang để nhìn qua rào thấy luỹ tre xanh tối Bắc Bộ
    [-26.5, -10.0, 9, 1.0], [-27.5, -28.0, 10, 1.08],
    [26.5, -12.0, 9, 1.02], [28.0, -31.0, 10, 1.05],
    [-12.0, -48.5, 10, 1.05], [13.5, -48.0, 10, 1.06],
  ];
  for (const [bx, bz, cnt, sc] of bambooSpots) addBambooClump(bx, bz, cnt, sc);

  // Hàng cau thanh mảnh dọc bờ đê (hàng phải + vài cây bên trái xa)
  const addAreca = (ax, az, h = 7.4) => {
    const baseY = tinhDoCaoNgoai(ax, az) - 0.08;
    const curveX = (rng() - 0.5) * 0.65;
    const curveZ = (rng() - 0.5) * 0.65;
    const p0 = new THREE.Vector3(ax, baseY, az);
    const p1 = new THREE.Vector3(ax + curveX * 0.4, baseY + h * 0.52, az + curveZ * 0.4);
    const p2 = new THREE.Vector3(ax + curveX, baseY + h, az + curveZ);
    const tintCau = (x, y, z, t, c) => {
      c.setRGB(lerp(0.68, 0.78, t), lerp(0.67, 0.78, t), lerp(0.60, 0.68, t));
    };
    trunkParts.push(taoOngNhanh([p0, p1, p2], 0.125, 0.072, 5, 5, 5100 + Math.round(az), { nhuomFn: tintCau }));
    // Đốt bẹ xanh (mo cau) trên ngọn thân
    const crown = new THREE.CylinderGeometry(0.088, 0.082, 0.58, 6);
    crown.translate(p2.x, p2.y - 0.12, p2.z);
    datMauDinh(crown, (x, y, z, col) => col.setRGB(0.42, 0.54, 0.34));
    trunkParts.push(crown);
    // 10 tàu cau xoè cong mềm rủ tự nhiên thành tán cau quen thuộc!
    for (let f = 0; f < 10; f++) {
      const layer = f < 5 ? 0 : 1;
      arecaFrondPos.push({
        p: p2.clone().add(new THREE.Vector3(0, layer ? 0.12 : 0.04, 0)),
        rotY: (f / 5) * Math.PI * 2 + layer * 0.62 + rng() * 0.25,
        tilt: layer ? 1.05 + rng() * 0.24 : 1.48 + rng() * 0.26,
        sc: 1.08 + rng() * 0.22,
      });
    }
  };
  const arecaSpots = [
    [4.4, 5.8, 5.8], [4.6, 11.4, 6.4], [4.9, 17.2, 6.1], [5.4, 23.0, 6.6], [6.2, 29.5, 6.2],
    [-4.8, 16.5, 5.9], [-4.5, 22.8, 6.5],
  ];
  for (const [ax, az, ah] of arecaSpots) addAreca(ax, az, ah);

  const gTrunks = gopHinhKhoi(trunkParts, true);
  trunkParts.forEach((p) => p.dispose());
  const mTrunks = new THREE.Mesh(gTrunks, layVatLieuVoCay());
  mTrunks.castShadow = false;
  mTrunks.receiveShadow = true;
  group.add(mTrunks);

  // Tán lá tre InstancedMesh (2 tấm chéo mỗi chùm)
  const bLeafGeo = gopHinhKhoi([
    new THREE.PlaneGeometry(1.4, 1.35),
    new THREE.PlaneGeometry(1.4, 1.35).rotateY(Math.PI * 0.5),
  ]);
  const instBLeaf = new THREE.InstancedMesh(bLeafGeo, layVatLieuLaTreCutout(), bambooLeafPos.length);
  for (let i = 0; i < bambooLeafPos.length; i++) {
    const bl = bambooLeafPos[i];
    dummy.position.copy(bl.p);
    dummy.rotation.set((rng() - 0.5) * 0.3, bl.rotY, (rng() - 0.5) * 0.3);
    dummy.scale.setScalar(bl.sc);
    dummy.updateMatrix();
    instBLeaf.setMatrixAt(i, dummy.matrix);
    const br = 0.78 + rng() * 0.28;
    cTmp.setRGB(br, br * 1.04, br * 0.86);
    instBLeaf.setColorAt(i, cTmp);
  }
  instBLeaf.instanceMatrix.needsUpdate = true;
  if (instBLeaf.instanceColor) instBLeaf.instanceColor.needsUpdate = true;
  group.add(instBLeaf);

  // Tàu cau InstancedMesh: DÙNG THỨ TỰ EULER 'YXZ' để 10 tàu cau xoè tròn 360° quanh ngọn!
  const frondGeo = new THREE.PlaneGeometry(1.12, 2.38, 1, 4);
  frondGeo.translate(0, 1.19, 0);
  bienDangGeo(frondGeo, (x, y, z) => {
    const t = Math.max(0, y / 2.38);
    return [x, y, Math.pow(t, 1.65) * 0.96];
  });
  // Hướng pháp tuyến lên trên để mặt dưới tàu cau không bị đen kịt khi nhìn từ dưới đất!
  {
    const fn = frondGeo.attributes.normal;
    for (let k = 0; k < fn.count; k++) fn.setXYZ(k, fn.getX(k) * 0.15, 0.25, -0.95);
    fn.needsUpdate = true;
  }
  const instFrond = new THREE.InstancedMesh(frondGeo, layVatLieuLaCauCutout(), arecaFrondPos.length);
  dummy.rotation.order = 'YXZ';
  for (let i = 0; i < arecaFrondPos.length; i++) {
    const af = arecaFrondPos[i];
    dummy.position.copy(af.p);
    dummy.rotation.set(af.tilt, af.rotY, 0);
    dummy.scale.setScalar(af.sc);
    dummy.updateMatrix();
    instFrond.setMatrixAt(i, dummy.matrix);
  }
  dummy.rotation.order = 'XYZ';
  instFrond.instanceMatrix.needsUpdate = true;
  group.add(instFrond);

  // 5. Dải luỹ tre & mái nhà làng xa mờ dần 360°
  const ringRadius = 76;
  const ringGeo = new THREE.CylinderGeometry(ringRadius, ringRadius, 18, 64, 1, true);
  ringGeo.translate(0, 7.2, 0);
  const mRing = new THREE.Mesh(ringGeo, layVatLieuLuyTreXa());
  group.add(mRing);

  // 6. Vài ngôi nhà mái ngói cấp 4 làng xa lấp ló sau luỹ tre (dùng vật liệu bê tông/vôi trơn, KHÔNG rằn ri!)
  const houseParts = [];
  const distantHouses = [
    { x: -13.5, z: 54.5, w: 8.4, d: 4.8, rot: 0.14 },
    { x: 15.5, z: 58.0, w: 9.2, d: 5.0, rot: -0.22 },
    { x: -2.0, z: 63.5, w: 7.8, d: 4.6, rot: 0.08 },
    { x: -27.0, z: 48.0, w: 8.2, d: 4.8, rot: 0.35 },
  ];
  for (const hs of distantHouses) {
    const gy = tinhDoCaoNgoai(hs.x, hs.z) - 0.1;
    const wall = taoKhoiHop(hs.w, 2.5, hs.d, 0.5);
    wall.rotateY(hs.rot);
    wall.translate(hs.x, gy + 1.25, hs.z);
    datMauDinh(wall, (x, y, z, col) => col.setRGB(0.68, 0.64, 0.54));
    houseParts.push(wall);

    // Mái nhà 2 mái dốc nhô rộng kiểu Bắc Bộ (Prism lăng trụ tam giác)
    const rShape = new THREE.Shape();
    rShape.moveTo(-hs.d * 0.62, 0);
    rShape.lineTo(hs.d * 0.62, 0);
    rShape.lineTo(0, 1.85);
    rShape.closePath();
    const roof = new THREE.ExtrudeGeometry(rShape, { depth: hs.w + 1.0, bevelEnabled: false });
    roof.translate(0, 0, -(hs.w + 1.0) / 2);
    roof.rotateY(Math.PI / 2 + hs.rot);
    roof.translate(hs.x, gy + 2.45, hs.z);
    datMauDinh(roof, (x, y, z, col) => col.setRGB(0.56, 0.30, 0.24));
    houseParts.push(ganUVHop(roof, 0.5));

    // Bờ nóc nhẹ + mái 2 dốc nhô rộng kiểu nhà quê Bắc Bộ
    const ridge = taoKhoiHop(hs.w + 1.12, 0.16, 0.18, 0.5);
    ridge.rotateY(hs.rot);
    ridge.translate(hs.x, gy + 4.26, hs.z);
    datMauDinh(ridge, (x, y, z, col) => col.setRGB(0.46, 0.25, 0.20));
    houseParts.push(ridge);

    // Ô cửa tối mờ gợi bóng nhà vắng (không đèn sáng)
    const door = taoKhoiHop(1.2, 1.7, hs.d + 0.08, 0.5);
    door.rotateY(hs.rot);
    door.translate(hs.x, gy + 0.85, hs.z);
    datMauDinh(door, (x, y, z, col) => col.setRGB(0.14, 0.14, 0.15));
    houseParts.push(door);
  }
  const gHouses = gopHinhKhoi(houseParts, true);
  houseParts.forEach((p) => p.dispose());
  const mHouses = new THREE.Mesh(gHouses, layVatLieuBeTong());
  group.add(mHouses);

  // 7. Cỏ may / cỏ gà úa dọc hai bên bờ đê (InstancedMesh)
  const grassGeo = taoHinhKhoiKhoiCo(0.68, 0.44);
  const roadGrass = [];
  for (let z = 0.6; z <= 44; z += 0.90) {
    const cx = tamDuongNgoai(z);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        roadGrass.push({
          x: cx + s * (1.85 + rng() * 2.2),
          z: z + (rng() - 0.5) * 0.75,
          s: 0.78 + rng() * 0.78,
        });
      }
    }
  }
  const instRoadGrass = new THREE.InstancedMesh(grassGeo, layVatLieuCoCutout(), roadGrass.length);
  instRoadGrass.receiveShadow = true;
  for (let i = 0; i < roadGrass.length; i++) {
    const rg = roadGrass[i];
    dummy.position.set(rg.x, tinhDoCaoNgoai(rg.x, rg.z) - 0.02, rg.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(rg.s, rg.s * (0.72 + rng() * 0.5), rg.s);
    dummy.updateMatrix();
    instRoadGrass.setMatrixAt(i, dummy.matrix);
    const br = 0.78 + rng() * 0.30;
    cTmp.setRGB(br * 1.04, br * 0.98, br * 0.76);
    instRoadGrass.setColorAt(i, cTmp);
  }
  instRoadGrass.instanceMatrix.needsUpdate = true;
  if (instRoadGrass.instanceColor) instRoadGrass.instanceColor.needsUpdate = true;
  group.add(instRoadGrass);

  // 8. Cột điện bê tông nông thôn Việt Nam + xà sứ + dây điện võng + 1 bóng đèn vàng leo lét!
  const poleParts = [];
  const poles = [
    { z: 10.8, side: 1, tilt: -0.025, lit: false },
    { z: 22.8, side: -1, tilt: 0.02, lit: true },
    { z: 37.5, side: 1, tilt: -0.04, lit: false },
  ];
  let litBulbPos = null;
  const wireAnchors = [];

  for (let i = 0; i < poles.length; i++) {
    const pl = poles[i];
    const px = tamDuongNgoai(pl.z) + pl.side * 2.85;
    const py = tinhDoCaoNgoai(px, pl.z);
    const xf = new THREE.Matrix4().makeTranslation(px, py - 0.12, pl.z).multiply(new THREE.Matrix4().makeRotationZ(pl.tilt));

    // Cột bê tông ly tâm thon dần kiểu Việt Nam
    const shaft = new THREE.CylinderGeometry(0.088, 0.145, 5.6, 8);
    shaft.translate(0, 2.8, 0);
    shaft.applyMatrix4(xf);
    datMauDinh(shaft, (x, y, z, col) => col.setRGB(0.88, 0.90, 0.86));
    poleParts.push(shaft);

    // Xà ngang sắt + 2 bát sứ trắng nhỏ
    const cross = new THREE.BoxGeometry(1.18, 0.08, 0.08);
    cross.translate(0, 5.25, 0);
    cross.applyMatrix4(xf);
    datMauDinh(cross, (x, y, z, col) => col.setRGB(0.42, 0.36, 0.34));
    poleParts.push(cross);

    for (const isx of [-0.46, 0.46]) {
      const ins = new THREE.CylinderGeometry(0.042, 0.055, 0.14, 6);
      ins.translate(isx, 5.36, 0);
      ins.applyMatrix4(xf);
      datMauDinh(ins, (x, y, z, col) => col.setRGB(1.15, 1.15, 1.12));
      poleParts.push(ins);
      wireAnchors.push(new THREE.Vector3(isx, 5.40, 0).applyMatrix4(xf));
    }

    // Cần đèn sắt cong đơn giản trên cột có đèn
    if (pl.lit) {
      const dirX = -pl.side;
      const arm = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 4.45, 0),
          new THREE.Vector3(dirX * 0.45, 4.65, 0),
          new THREE.Vector3(dirX * 0.95, 4.58, 0),
          new THREE.Vector3(dirX * 1.12, 4.42, 0),
        ]),
        8,
        0.025,
        5,
        false
      );
      arm.applyMatrix4(xf);
      datMauDinh(arm, (x, y, z, col) => col.setRGB(0.36, 0.32, 0.30));
      poleParts.push(arm);

      const shade = new THREE.ConeGeometry(0.22, 0.14, 8, 1, true);
      shade.translate(dirX * 1.12, 4.38, 0);
      shade.applyMatrix4(xf);
      datMauDinh(shade, (x, y, z, col) => col.setRGB(0.32, 0.38, 0.34));
      poleParts.push(shade);
      litBulbPos = new THREE.Vector3(dirX * 1.12, 4.26, 0).applyMatrix4(xf);
    }
  }

  // Dây điện mảnh võng nối giữa 3 cột bê tông (gộp chung vào mesh cột!)
  for (let p = 0; p < poles.length - 1; p++) {
    for (let side = 0; side < 2; side++) {
      const a = wireAnchors[p * 2 + side];
      const b = wireAnchors[(p + 1) * 2 + side];
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.58, 0));
      const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 10, 0.015, 3, false);
      datMauDinh(wire, (x, y, z, col) => col.setRGB(0.22, 0.24, 0.26));
      poleParts.push(wire);
    }
  }

  const gPoles = gopHinhKhoi(poleParts, true);
  poleParts.forEach((p) => p.dispose());
  const mPoles = new THREE.Mesh(gPoles, layVatLieuBeTong());
  mPoles.castShadow = false;
  mPoles.receiveShadow = true;
  group.add(mPoles);

  // Một bóng đèn vàng leo lét duy nhất (không đổ bóng)
  if (litBulbPos) {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd28a });
    const mBulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bulbMat);
    mBulb.position.copy(litBulbPos);
    group.add(mBulb);

    const haloMat = new THREE.SpriteMaterial({
      map: layDenHalo(),
      color: 0xffb85c,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: true,
    });
    const sprite = new THREE.Sprite(haloMat);
    sprite.position.copy(litBulbPos);
    sprite.scale.set(2.9, 2.9, 1);
    group.add(sprite);

    const lampLight = new THREE.PointLight(0xffb562, 18, 22, 1.7);
    lampLight.position.copy(litBulbPos).add(new THREE.Vector3(0, -0.15, 0));
    lampLight.castShadow = false;
    group.add(lampLight);

    group.userData.capNhat = (giay = 0) => {
      const t = Number(giay) || 0;
      const flicker = 0.65 + 0.35 * Math.sin(t * 7.3) * Math.sin(t * 19.1) + (Math.sin(t * 3.1) > 0.85 ? -0.35 : 0);
      const k = clamp(flicker, 0.18, 1.0);
      lampLight.intensity = 18 * k;
      haloMat.opacity = 0.72 * k;
      bulbMat.color.setRGB(1.0 * k, 0.80 * k, 0.50 * k);
    };
  }

  return group;
}

function layDenHalo() {
  if (KHO.denHalo) return KHO.denHalo;
  const sz = 128;
  const c = taoCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
  g.addColorStop(0.0, 'rgba(255, 224, 158, 1.0)');
  g.addColorStop(0.22, 'rgba(255, 182, 92, 0.58)');
  g.addColorStop(0.55, 'rgba(180, 108, 42, 0.16)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  KHO.denHalo = taoTexture(c, { srgb: true });
  return KHO.denHalo;
}
