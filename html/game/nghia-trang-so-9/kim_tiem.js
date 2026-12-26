// Đạo cụ y tế vứt lại trong miếu hoang: ống tiêm nhựa 3 cỡ (50ml, 10ml, 1-3ml),
// nắp kim rời, ống thuốc thuỷ tinh nâu (2 gãy cổ, nhãn trắng trơn), bông gòn cũ.
// Gộp thành 4 lưới (đục, kim loại, trong mờ, vạch chia) — MeshStandardMaterial, 1 canvas <= 512x512.
import * as T from 'three';

const SAN_Y = 0.306;
const BAN_Y = 0.862;

// Màu sắc (không máu loang, không tên hãng)
const MAU_DOC = {
  hong: 0xea6792,
  cam: 0xec7824,
  ngoc: 0x1ea6a3,
  xam: 0x3f4750,
};

// Cấu hình 3 cỡ ống tiêm theo tỉ lệ ảnh mẫu (phóng to để nhìn rõ từ 2,5 m)
// to ≈ 0,42 m | vua ≈ 0,30 m | nho ≈ 0,21 m (khi pít tông đóng)
const CO_ONG = {
  to: {
    rOut: 0.032,
    wall: 0.0038,
    barrelLen: 0.226,
    shoulderH: 0.024,
    collarR: 0.0112,
    collarH: 0.0055,
    luerR0: 0.0080,
    luerR1: 0.0064,
    luerH: 0.018,
    flangeRx: 0.068,
    flangeRz: 0.040,
    flangeT: 0.0062,
    gasketH: 0.030,
    thumbR: 0.031,
    thumbT: 0.0065,
    tailBase: 0.036,
    maxPull: 0.145,
    hubLen: 0.032,
    hubR0: 0.0108,
    hubR1: 0.0044,
    needleR: 0.0017,
    needleExp: 0.074,
    capLen: 0.106,
    capR0: 0.0124,
    capR1: 0.0082,
    band: 0,
    segB: 18,
    segBi: 12,
    segS: 14,
    segF: 20,
    segH: 10,
  },
  vua: {
    rOut: 0.0195,
    wall: 0.0025,
    barrelLen: 0.164,
    shoulderH: 0.0155,
    collarR: 0.0078,
    collarH: 0.004,
    luerR0: 0.0057,
    luerR1: 0.0045,
    luerH: 0.0135,
    flangeRx: 0.044,
    flangeRz: 0.0245,
    flangeT: 0.0046,
    gasketH: 0.021,
    thumbR: 0.0205,
    thumbT: 0.0048,
    tailBase: 0.028,
    maxPull: 0.105,
    hubLen: 0.024,
    hubR0: 0.0080,
    hubR1: 0.0033,
    needleR: 0.00125,
    needleExp: 0.052,
    capLen: 0.078,
    capR0: 0.0096,
    capR1: 0.0064,
    band: 1,
    segB: 14,
    segBi: 10,
    segS: 12,
    segF: 14,
    segH: 8,
  },
  nho: {
    rOut: 0.0118,
    wall: 0.0016,
    barrelLen: 0.116,
    shoulderH: 0.010,
    collarR: 0.0056,
    collarH: 0.003,
    luerR0: 0.0043,
    luerR1: 0.0033,
    luerH: 0.0105,
    flangeRx: 0.029,
    flangeRz: 0.0148,
    flangeT: 0.0036,
    gasketH: 0.0145,
    thumbR: 0.0128,
    thumbT: 0.0036,
    tailBase: 0.022,
    maxPull: 0.074,
    hubLen: 0.020,
    hubR0: 0.0062,
    hubR1: 0.0026,
    needleR: 0.0010,
    needleExp: 0.036,
    capLen: 0.058,
    capR0: 0.0076,
    capR1: 0.0050,
    band: 2,
    segB: 12,
    segBi: 8,
    segS: 10,
    segF: 12,
    segH: 8,
  },
};

function taoBoGop() {
  return { p: [], n: [], c: [], uv: [] };
}

function napHinh(bo, geo, mauHex, mat4, dungUV = false) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (mat4) g.applyMatrix4(mat4);
  const pos = g.attributes.position.array;
  const nor = g.attributes.normal.array;
  const count = g.attributes.position.count;
  bo.p.push(pos);
  bo.n.push(nor);
  if (mauHex !== null) {
    const col = new T.Color(mauHex);
    const ca = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      ca[i * 3] = col.r;
      ca[i * 3 + 1] = col.g;
      ca[i * 3 + 2] = col.b;
    }
    bo.c.push(ca);
  }
  if (dungUV) {
    bo.uv.push(new Float32Array(g.attributes.uv.array));
  }
  if (g !== geo) g.dispose();
  geo.dispose();
}

function napLathe(bo, pts, segs, mauHex, mat4) {
  const v2 = pts.map((pt) => new T.Vector2(Math.max(pt[0], 0.00001), pt[1]));
  const g = new T.LatheGeometry(v2, segs);
  napHinh(bo, g, mauHex, mat4, false);
}

// Lathe có tô màu riêng theo từng vòng profile (tạo highlight sắc nét cho 2 gờ gioăng cao su)
function napLatheMau(bo, ptsMau, segs, mat4) {
  const v2 = ptsMau.map((pt) => new T.Vector2(Math.max(pt[0], 0.00001), pt[1]));
  const gIndexed = new T.LatheGeometry(v2, segs);
  const ringCols = ptsMau.map((pt) => new T.Color(pt[2]));
  const nPts = ptsMau.length;
  const idx = gIndexed.index.array;
  const posA = gIndexed.attributes.position;
  const norA = gIndexed.attributes.normal;
  const triCount = idx.length;
  const p = new Float32Array(triCount * 3);
  const n = new Float32Array(triCount * 3);
  const c = new Float32Array(triCount * 3);
  const v = new T.Vector3();
  const nm = new T.Vector3();
  const mNorm = new T.Matrix3().getNormalMatrix(mat4);
  for (let i = 0; i < triCount; i++) {
    const vi = idx[i];
    const pi = vi % nPts;
    const col = ringCols[pi];
    v.set(posA.getX(vi), posA.getY(vi), posA.getZ(vi)).applyMatrix4(mat4);
    nm.set(norA.getX(vi), norA.getY(vi), norA.getZ(vi)).applyMatrix3(mNorm).normalize();
    p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
    n[i * 3] = nm.x; n[i * 3 + 1] = nm.y; n[i * 3 + 2] = nm.z;
    c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
  }
  bo.p.push(p);
  bo.n.push(n);
  bo.c.push(c);
  gIndexed.dispose();
}

// Tai ống bầu dục dẹt kiểu stadium có lỗ tròn ở giữa, dựng trực tiếp nhẹ tam giác và đúng kích thước biên
function napTaiOng(bo, rx, rz, t, rHole, segs, mauHex, mat4) {
  const straight = Math.max(rx - rz, 0.0002);
  const outer = [];
  const inner = [];
  // Lập danh sách điểm đối xứng theo góc đều (segs chẵn)
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Dạng stadium đúng kích thước rx x rz
    const sx = ca >= 0 ? straight : -straight;
    outer.push([sx + ca * rz, sa * rz]);
    inner.push([ca * rHole, sa * rHole]);
  }

  const p = [];
  const n = [];
  const ht = t * 0.5;
  const pushTri = (a, b, c, nx, ny, nz) => {
    p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  };

  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    const o0 = outer[i], o1 = outer[j];
    const in0 = inner[i], in1 = inner[j];
    // Mặt trên (+Y)
    pushTri([in0[0], ht, in0[1]], [o1[0], ht, o1[1]], [o0[0], ht, o0[1]], 0, 1, 0);
    pushTri([in0[0], ht, in0[1]], [in1[0], ht, in1[1]], [o1[0], ht, o1[1]], 0, 1, 0);
    // Mặt dưới (-Y)
    pushTri([in0[0], -ht, in0[1]], [o0[0], -ht, o0[1]], [o1[0], -ht, o1[1]], 0, -1, 0);
    pushTri([in0[0], -ht, in0[1]], [o1[0], -ht, o1[1]], [in1[0], -ht, in1[1]], 0, -1, 0);
    // Thành ngoài
    const dx = o1[0] - o0[0], dz = o1[1] - o0[1];
    const len = Math.hypot(dx, dz) || 1;
    const onx = dz / len, onz = -dx / len;
    pushTri([o0[0], -ht, o0[1]], [o0[0], ht, o0[1]], [o1[0], ht, o1[1]], onx, 0, onz);
    pushTri([o0[0], -ht, o0[1]], [o1[0], ht, o1[1]], [o1[0], -ht, o1[1]], onx, 0, onz);
    // Thành lỗ trong
    const idx = in1[0] - in0[0], idz = in1[1] - in0[1];
    const ilen = Math.hypot(idx, idz) || 1;
    const inx = -idz / ilen, inz = idx / ilen;
    pushTri([in0[0], -ht, in0[1]], [in1[0], ht, in1[1]], [in0[0], ht, in0[1]], inx, 0, inz);
    pushTri([in0[0], -ht, in0[1]], [in1[0], -ht, in1[1]], [in1[0], ht, in1[1]], inx, 0, inz);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  napHinh(bo, g, mauHex, mat4, false);
}

// Kim thép có đầu vát xiên (bevel) thật
function taoKimThep(r, lenExposed, lenInside, segs = 6) {
  const hTotal = lenExposed + lenInside;
  const g = new T.CylinderGeometry(r, r, hTotal, segs, 1, false);
  const bevelH = Math.min(r * 7.2, lenExposed * 0.38);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > hTotal * 0.25) {
      const z = pos.getZ(i);
      const t = (z / r + 1) * 0.5;
      pos.setY(i, y + (1 - t) * bevelH - bevelH * 0.5);
    }
  }
  g.computeVertexNormals();
  g.translate(0, (lenExposed - lenInside) * 0.5, 0);
  return g;
}

// Tạo BufferGeometry gộp từ các mảng Float32Array
function gopBuffer(bo, coMau, coUV) {
  const out = new T.BufferGeometry();
  const noi = (arr, itemSize) => {
    let total = 0;
    for (let i = 0; i < arr.length; i++) total += arr[i].length;
    const merged = new Float32Array(total);
    let off = 0;
    for (let i = 0; i < arr.length; i++) {
      merged.set(arr[i], off);
      off += arr[i].length;
    }
    return new T.BufferAttribute(merged, itemSize);
  };
  out.setAttribute('position', noi(bo.p, 3));
  out.setAttribute('normal', noi(bo.n, 3));
  if (coMau) out.setAttribute('color', noi(bo.c, 3));
  if (coUV) out.setAttribute('uv', noi(bo.uv, 2));
  return out;
}

// Một canvas 512x512 xếp 3 dải DỌC (164x504 mỗi dải) để tỉ lệ chữ 1:1 và độ nét cao gấp 3 lần
function taoCanvasVach() {
  const W = 512;
  const H = 512;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // aspectFix = (bandW/bandH) / (arcLen / scaleH) để chữ không bị bóp ngang khi dán lên trụ
  const bands = [
    { x0: 4, w: 164, maxVal: 60, stepMajor: 10, unitAt: 50, fontPx: 19, kind: '60', aspectFix: 1.00 },
    { x0: 174, w: 164, maxVal: 10, stepMajor: 2, unitAt: 10, fontPx: 19, kind: '10', aspectFix: 1.14 },
    { x0: 344, w: 164, maxVal: 3, stepMajor: 1, unitAt: 3, fontPx: 20, kind: '3', aspectFix: 1.24 },
  ];

  ctx.strokeStyle = 'rgba(12, 16, 20, 0.96)';
  ctx.fillStyle = 'rgba(10, 14, 18, 0.96)';
  ctx.lineCap = 'butt';

  for (const b of bands) {
    const topPad = 24;
    const botPad = 22;
    const yStart = 4 + topPad;
    const usable = 504 - topPad - botPad;
    const xTickL = b.x0 + 40;
    const xTickMajor = b.x0 + 92;
    const xTickMid = b.x0 + 74;
    const xTickMinor = b.x0 + 58;

    if (b.kind === '60') {
      // Vạch 0..60: mỗi 1 ml ngắn, mỗi 5 ml vừa, mỗi 10 ml dài đậm giống ảnh mẫu
      for (let v = 0; v <= 60; v++) {
        const y = Math.round(yStart + (v / 60) * usable) + 0.5;
        const isMajor = v % 10 === 0;
        const isMid = v % 5 === 0 && !isMajor;
        if (!isMajor && !isMid && v % 2 !== 0) continue; // giữ nét rõ dưới mipmap
        ctx.lineWidth = isMajor ? 4.2 : isMid ? 2.8 : 2.0;
        ctx.beginPath();
        ctx.moveTo(xTickL, y);
        ctx.lineTo(isMajor ? xTickMajor : isMid ? xTickMid : xTickMinor, y);
        ctx.stroke();
      }
    } else if (b.kind === '10') {
      for (let i = 0; i <= 50; i++) {
        const v = i * 0.2;
        const y = Math.round(yStart + (v / 10) * usable) + 0.5;
        const isMajor = i % 10 === 0;
        const isMid = i % 5 === 0 && !isMajor;
        if (!isMajor && !isMid && i % 2 !== 0) continue;
        ctx.lineWidth = isMajor ? 4.2 : isMid ? 2.8 : 2.0;
        ctx.beginPath();
        ctx.moveTo(xTickL, y);
        ctx.lineTo(isMajor ? xTickMajor : isMid ? xTickMid : xTickMinor, y);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i <= 30; i++) {
        const v = i * 0.1;
        const y = Math.round(yStart + (v / 3) * usable) + 0.5;
        const isMajor = i % 10 === 0;
        const isMid = i % 5 === 0 && !isMajor;
        ctx.lineWidth = isMajor ? 4.2 : isMid ? 2.8 : 1.9;
        ctx.beginPath();
        ctx.moveTo(xTickL, y);
        ctx.lineTo(isMajor ? xTickMajor : isMid ? xTickMid : xTickMinor, y);
        ctx.stroke();
      }
    }

    // Số chia bên phải vạch dài (không tên hãng)
    for (let v = b.stepMajor; v <= b.maxVal; v += b.stepMajor) {
      const y = yStart + (v / b.maxVal) * usable;
      const txt = v === b.unitAt ? `${v}ml` : `${v}`;
      ctx.save();
      ctx.translate(xTickMajor + 6, y);
      ctx.scale(b.aspectFix, 1.0);
      ctx.font = `700 ${b.fontPx}px Arial, Helvetica, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    }

    // Dòng chữ dọc "DISCARD AFTER USE" bên trái (xoay +90° giống ảnh mẫu)
    ctx.save();
    ctx.translate(b.x0 + 25, yStart + usable * 0.44);
    ctx.scale(b.aspectFix, 1.0);
    ctx.rotate(Math.PI / 2);
    ctx.font = '700 18px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DISCARD AFTER USE', 0, 0);
    ctx.restore();
  }

  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Tính ma trận đặt ống tiêm nằm trên mặt phẳng y = supY (tiếp xúc đúng 0 mm lơ lửng/xuyên)
function taoMaTranNam(x, supY, z, yaw, cfg, opts = {}) {
  const k = opts.k ?? 0;
  const coNap = !!opts.coNap;
  const roll = opts.roll ?? 0;
  const supportPitch = opts.pitchOverride ?? null;

  const tailLen = cfg.tailBase + k * cfg.maxPull;
  const capFrontY = cfg.barrelLen + cfg.shoulderH + cfg.collarH + cfg.luerH * 0.35 + cfg.capLen;
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const effR = (rx, rz) => Math.hypot(rx * sr, rz * cr);
  const ptsEff = [
    { y: -cfg.flangeT * 0.5, r: effR(cfg.flangeRx, cfg.flangeRz) },
    { y: cfg.flangeT * 0.5, r: effR(cfg.flangeRx, cfg.flangeRz) },
    { y: -tailLen, r: cfg.thumbR },
    { y: cfg.barrelLen, r: cfg.rOut },
  ];
  if (coNap) ptsEff.push({ y: capFrontY, r: cfg.capR1 });

  let pitch;
  if (supportPitch !== null) {
    pitch = supportPitch;
  } else {
    const rear = ptsEff[1];
    const front = ptsEff[3];
    pitch = -Math.atan2(rear.r - front.r, front.y - rear.y);
    const thumbLow = -Math.sin(pitch) * ptsEff[2].y - Math.cos(pitch) * ptsEff[2].r;
    const rearLow = -Math.sin(pitch) * rear.y - Math.cos(pitch) * rear.r;
    if (thumbLow < rearLow - 0.0001) {
      pitch = -Math.atan2(ptsEff[2].r - front.r, front.y - ptsEff[2].y);
    }
    if (coNap) {
      const capLow = Math.sin(pitch) * ptsEff[4].y - Math.cos(pitch) * ptsEff[4].r;
      const frontLow = Math.sin(pitch) * front.y - Math.cos(pitch) * front.r;
      if (capLow < frontLow - 0.0001) {
        pitch = -Math.atan2(rear.r - ptsEff[4].r, ptsEff[4].y - rear.y);
      }
    }
  }

  const qBase = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  const qRoll = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), roll);
  const qPitch = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), pitch);
  const qYaw = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw - Math.PI / 2);
  const q = new T.Quaternion().multiply(qYaw).multiply(qPitch).multiply(qBase).multiply(qRoll);

  const mRot = new T.Matrix4().makeRotationFromQuaternion(q);
  const testPts = [];
  const addRing = (ly, rx, rz) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      testPts.push(new T.Vector3(Math.cos(a) * rx, ly, Math.sin(a) * rz).applyMatrix4(mRot));
    }
  };
  const straight = Math.max(cfg.flangeRx - cfg.flangeRz, 0);
  for (const ly of [-cfg.flangeT * 0.5, cfg.flangeT * 0.5]) {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const sx = Math.cos(a) >= 0 ? straight : -straight;
      testPts.push(new T.Vector3(sx + Math.cos(a) * cfg.flangeRz, ly, Math.sin(a) * cfg.flangeRz).applyMatrix4(mRot));
    }
  }
  addRing(-tailLen - cfg.thumbT * 0.5, cfg.thumbR, cfg.thumbR);
  addRing(-tailLen + cfg.thumbT * 0.5, cfg.thumbR, cfg.thumbR);
  addRing(0.002, cfg.rOut + 0.001, cfg.rOut + 0.001);
  addRing(cfg.barrelLen, cfg.rOut, cfg.rOut);
  if (coNap) {
    addRing(capFrontY - cfg.capLen + 0.01, cfg.capR0 * 1.08, cfg.capR0 * 1.08);
    addRing(capFrontY, cfg.capR1, cfg.capR1);
  } else {
    const tipY = cfg.barrelLen + cfg.shoulderH + cfg.collarH + cfg.luerH * 0.35 + cfg.hubLen + cfg.needleExp;
    addRing(tipY, cfg.needleR, cfg.needleR);
  }

  let minY = Infinity;
  for (const p of testPts) if (p.y < minY) minY = p.y;

  const m = new T.Matrix4().compose(new T.Vector3(x, supY - minY + 0.0004, z), q, new T.Vector3(1, 1, 1));
  const axisAt = (ly) => new T.Vector3(0, ly, 0).applyMatrix4(m);
  return { mat: m, q, axisAt, pitch };
}

// Tính ma trận đặt ống B gác lên mặt trên thân ống A (không xuyên, không lơ lửng)
function taoMaTranGacLenOng(poseA, cfgA, sA, cfgB, optsB, xRear, zRear, supY) {
  const crossA = poseA.axisAt(sA);
  const topYA = crossA.y + cfgA.rOut;
  const tailB = cfgB.tailBase + (optsB.k ?? 0) * cfgB.maxPull;
  const yaw = Math.atan2(-(crossA.z - zRear), crossA.x - xRear);
  const distHoriz = Math.hypot(crossA.x - xRear, crossA.z - zRear);

  let pitch = Math.atan2(topYA - (supY + cfgB.rOut), distHoriz);
  for (let it = 0; it < 8; it++) {
    const sB = distHoriz / Math.cos(pitch);
    const desiredCenterAtCross = topYA + cfgB.rOut / Math.cos(pitch);
    const centerYAtFlange = desiredCenterAtCross - sB * Math.sin(pitch);
    const minRear = Math.min(
      centerYAtFlange - cfgB.flangeRz * Math.cos(pitch),
      centerYAtFlange - tailB * Math.sin(pitch) - cfgB.thumbR * Math.cos(pitch)
    );
    pitch += (minRear - supY) / Math.max(sB, 0.08);
    pitch = Math.max(0.02, Math.min(0.45, pitch));
  }
  const sCheck = distHoriz / Math.cos(pitch);
  const p = taoMaTranNam(xRear, supY, zRear, yaw, cfgB, { ...optsB, pitchOverride: pitch });
  const dy = p.axisAt(sCheck).y - (topYA + cfgB.rOut / Math.cos(pitch));
  if (Math.abs(dy) > 0.0004) {
    return taoMaTranNam(xRear, supY, zRear, yaw, cfgB, { ...optsB, pitchOverride: pitch - dy / Math.max(sCheck, 0.08) });
  }
  return p;
}

// Dựng một ống tiêm đầy đủ chi tiết vào 4 bộ gộp
function themOngTiem(bo, cfg, mat4, opts = {}) {
  const k = opts.k ?? 0;
  const hubColor = opts.mauDoc ?? MAU_DOC.hong;
  const coNap = !!opts.coNap;
  const ban = !!opts.ban;
  const rOut = cfg.rOut;
  const rIn = rOut - cfg.wall;
  const bLen = cfg.barrelLen;
  const shTop = bLen + cfg.shoulderH;
  const colTop = shTop + cfg.collarH;
  const luerTop = colTop + cfg.luerH;

  // 1. Thân ống trong mờ (hai lớp: mặt trong vẽ trước, mặt ngoài + vai + đầu nối Luer vẽ sau)
  napLathe(
    bo.trong,
    [
      [cfg.luerR1 - cfg.wall * 0.35, luerTop - 0.0004],
      [rIn, bLen - 0.002],
      [rIn, 0.001],
    ],
    cfg.segBi,
    0xcfe2f0,
    mat4
  );
  napLatheMau(
    bo.trong,
    [
      [rIn, 0.000, 0xf4f9fd],
      [rOut + 0.0011, 0.000, 0xf4f9fd],
      [rOut, 0.006, 0xe0eef8],
      [rOut, bLen, 0xe0eef8],
      [rOut * 0.90, bLen + cfg.shoulderH * 0.36, 0xeaf4fa],
      [rOut * 0.62, bLen + cfg.shoulderH * 0.78, 0xf0f7fc],
      [cfg.collarR, shTop, 0xf1f7fc],
      [cfg.luerR0, colTop, 0xe9f2f9],
      [cfg.luerR1, luerTop, 0xf3f9fd],
    ],
    cfg.segB,
    mat4
  );

  // 2. Tai ống bầu dục dẹt ở miệng ống (đúng kích thước biên)
  napTaiOng(bo.duc, cfg.flangeRx, cfg.flangeRz, cfg.flangeT, rIn, cfg.segF, 0xdce6ee, mat4);

  // 3. Gioăng cao su đen hai gờ (màu cao su đen sâu giống ảnh mẫu, vẫn nổi rõ 2 gờ)
  const travel = k * cfg.maxPull;
  const gH = cfg.gasketH;
  const gNoseY = bLen - 0.0015 - travel;
  const gBotY = gNoseY - gH;
  const rG = rIn - 0.00035;
  napLatheMau(
    bo.duc,
    [
      [0.0001, gBotY, 0x090b0d],
      [rG * 0.80, gBotY, 0x0b0e11],
      [rG * 1.00, gBotY + gH * 0.21, 0x181d22], // gờ sau
      [rG * 0.74, gBotY + gH * 0.45, 0x050608], // rãnh giữa sâu
      [rG * 0.74, gBotY + gH * 0.56, 0x050608],
      [rG * 1.00, gBotY + gH * 0.80, 0x181d22], // gờ trước
      [rG * 0.86, gBotY + gH * 0.93, 0x0d1013],
      [0.0001, gNoseY + 0.0015, 0x090b0d],
    ],
    cfg.segS,
    mat4
  );

  // 4. Vết nước đục nâu khô mỏng bám đáy/một bên thành trong (KHÔNG cục đặc, KHÔNG màu máu đỏ)
  if (ban) {
    const stainH = Math.max(0.009, Math.min(0.022, travel * 0.26 + 0.011));
    // Vòng cặn mỏng sát vai ống
    const gRing = new T.CylinderGeometry(rIn * 0.90, rIn * 0.95, 0.0045, 10, 1, false);
    gRing.translate(0, bLen - 0.0028, 0);
    napHinh(bo.duc, gRing, 0x5c3e22, mat4, false);
    // Vệt khô loang nhẹ một phía thành trong
    const gSmear = new T.CylinderGeometry(rIn * 0.93, rIn * 0.93, stainH, 8, 1, true, -0.9, 1.8);
    gSmear.rotateY(1.9);
    gSmear.translate(0, bLen - stainH * 0.55, 0);
    napHinh(bo.trong, gSmear, 0x5e3d1e, mat4, false);
  }

  // 5. Pít tông trắng mặt cắt chữ thập + cổ loe + đuôi đĩa tròn bấm ngón tay
  const tailEndY = -(cfg.tailBase + travel);
  const stemTopY = gBotY + 0.002;
  const stemLen = Math.max(stemTopY - tailEndY, 0.01);
  const finW = rIn * 1.66;
  const finT = rIn * 0.24;

  const gFin1 = new T.BoxGeometry(finW, stemLen, finT);
  gFin1.translate(0, tailEndY + stemLen * 0.5, 0);
  napHinh(bo.duc, gFin1, 0xedf2f5, mat4, false);

  const gFin2 = new T.BoxGeometry(finT, stemLen, finW);
  gFin2.translate(0, tailEndY + stemLen * 0.5, 0);
  napHinh(bo.duc, gFin2, 0xe6edf1, mat4, false);

  const gGuide = new T.CylinderGeometry(rIn * 0.90, rIn * 0.90, cfg.flangeT * 0.42, 8, 1, false);
  gGuide.translate(0, gBotY - cfg.flangeT * 0.14, 0);
  napHinh(bo.duc, gGuide, 0xe6edf2, mat4, false);

  const gStemNeck = new T.CylinderGeometry(rIn * 0.78, cfg.thumbR * 0.72, cfg.thumbT * 1.15, 8, 1, true);
  gStemNeck.translate(0, tailEndY + cfg.thumbT * 0.85, 0);
  napHinh(bo.duc, gStemNeck, 0xeaf0f4, mat4, false);

  const tR = cfg.thumbR;
  const tT = cfg.thumbT;
  napLathe(
    bo.duc,
    [
      [0.0001, tailEndY - tT * 0.14],
      [tR * 0.92, tailEndY - tT * 0.26],
      [tR, tailEndY - tT * 0.10],
      [tR, tailEndY + tT * 0.48],
      [0.0001, tailEndY + tT * 0.58],
    ],
    Math.min(cfg.segS, 12),
    0xedf2f5,
    mat4
  );

  // 6. Dải vạch chia + số + "DISCARD AFTER USE" (dải dọc 164x504 trên canvas 512x512)
  const scaleH = bLen * 0.83;
  const scaleCenterY = bLen * 0.455;
  const arcAngle = 1.66;
  const gScale = new T.CylinderGeometry(rOut + 0.00040, rOut + 0.00040, scaleH, 8, 1, true, -arcAngle / 2, arcAngle);
  const uRanges = [
    [4 / 512, 168 / 512],
    [174 / 512, 338 / 512],
    [344 / 512, 508 / 512],
  ];
  const [uMin, uMax] = uRanges[cfg.band];
  const vMin = 4 / 512;
  const vMax = 508 / 512;
  const uvAttr = gScale.attributes.uv;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setX(i, uMin + uvAttr.getX(i) * (uMax - uMin));
    uvAttr.setY(i, vMin + uvAttr.getY(i) * (vMax - vMin));
  }
  gScale.translate(0, scaleCenterY, 0);
  napHinh(bo.vach, gScale, null, mat4, true);

  // 7. Đốc kim nhựa màu trong + lõi Luer mờ bên trong + kim thép đầu vát
  const hubBaseY = colTop + cfg.luerH * 0.35;
  const hubTopY = hubBaseY + cfg.hubLen;

  const gInnerPlug = new T.CylinderGeometry(cfg.luerR1 * 0.72, cfg.luerR0 * 0.72, cfg.hubLen * 0.44, 6, 1, true);
  gInnerPlug.translate(0, hubBaseY + cfg.hubLen * 0.22, 0);
  napHinh(bo.duc, gInnerPlug, 0xd8e3ea, mat4, false);

  napLathe(
    bo.trong,
    [
      [cfg.hubR1 * 0.55, hubTopY - 0.001],
      [cfg.hubR0 * 0.72, hubBaseY + 0.002],
    ],
    Math.max(6, cfg.segH - 2),
    hubColor,
    mat4
  );
  napLathe(
    bo.trong,
    [
      [cfg.hubR0 * 1.18, hubBaseY],
      [cfg.hubR0 * 1.16, hubBaseY + cfg.hubLen * 0.14],
      [cfg.hubR0 * 0.86, hubBaseY + cfg.hubLen * 0.22],
      [cfg.hubR0 * 0.78, hubBaseY + cfg.hubLen * 0.58],
      [cfg.hubR1, hubTopY],
      [cfg.hubR1 * 0.48, hubTopY],
    ],
    cfg.segH,
    hubColor,
    mat4
  );

  // 2 cặp gân nổi nhỏ ở đốc kim cỡ to để nhìn rõ khi phóng cận
  if (cfg.band === 0) {
    for (let i = 0; i < 2; i++) {
      const gFin = new T.BoxGeometry(cfg.hubR0 * 2.02, cfg.hubLen * 0.46, cfg.hubR0 * 0.16);
      gFin.translate(0, hubBaseY + cfg.hubLen * 0.36, 0);
      gFin.rotateY(i * (Math.PI / 2) + Math.PI / 4);
      napHinh(bo.trong, gFin, hubColor, mat4, false);
    }
  }

  const gNeedle = taoKimThep(cfg.needleR, cfg.needleExp, cfg.hubLen * 0.58, 6);
  gNeedle.translate(0, hubTopY, 0);
  napHinh(bo.kim, gNeedle, null, mat4, false);

  if (coNap) {
    themNapKim(bo, cfg, mat4, hubBaseY - 0.001, hubColor);
  }
}

// Dựng nắp kim nhựa màu mờ hai lớp
function themNapKim(bo, cfg, mat4, baseY, mauHex) {
  const len = cfg.capLen;
  const r0 = cfg.capR0;
  const r1 = cfg.capR1;
  napLathe(
    bo.trong,
    [
      [r1 * 0.62, baseY + len - 0.005],
      [r0 * 0.78, baseY + 0.002],
    ],
    6,
    mauHex,
    mat4
  );
  napLathe(
    bo.trong,
    [
      [r0 * 1.08, baseY],
      [r0 * 1.08, baseY + len * 0.09],
      [r0 * 0.96, baseY + len * 0.12],
      [r1, baseY + len * 0.90],
      [0.0001, baseY + len],
    ],
    Math.min(cfg.segH, 10),
    mauHex,
    mat4
  );
}

// Nắp kim rời nằm trên mặt phẳng y = supY
function themNapKimRoi(bo, cfg, x, supY, z, yaw, mauHex) {
  const slope = Math.atan2(cfg.capR0 - cfg.capR1, cfg.capLen);
  const qBase = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  const qPitch = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -slope);
  const qYaw = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw - Math.PI / 2);
  const q = new T.Quaternion().multiply(qYaw).multiply(qPitch).multiply(qBase);

  const mRot = new T.Matrix4().makeRotationFromQuaternion(q);
  let minY = Infinity;
  for (const [ly, r] of [[0, cfg.capR0 * 1.08], [cfg.capLen, cfg.capR1]]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = new T.Vector3(Math.cos(a) * r, ly, Math.sin(a) * r).applyMatrix4(mRot);
      if (p.y < minY) minY = p.y;
    }
  }
  const m = new T.Matrix4().compose(new T.Vector3(x, supY - minY + 0.0004, z), q, new T.Vector3(1, 1, 1));
  themNapKim(bo, cfg, m, 0, mauHex);
}

// Ống thuốc thuỷ tinh nâu nhỏ (vỡ cổ hoặc nguyên), nhãn trắng trơn
function themOngThuoc(bo, x, supY, z, yaw, biGay) {
  const rBody = 0.0145;
  const rIn = 0.0124;
  const hBody = 0.052;
  const hSh = 0.016;
  const hNeck = 0.012;
  const rNeck = 0.0062;
  const hHead = 0.028;

  const qBase = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  const qYaw = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw - Math.PI / 2);
  const q = new T.Quaternion().multiply(qYaw).multiply(qBase);
  const m = new T.Matrix4().compose(new T.Vector3(x, supY + rBody, z), q, new T.Vector3(1, 1, 1));

  napLathe(
    bo.trong,
    [
      [rNeck - 0.0014, hBody + hSh + (biGay ? 0.002 : hNeck * 0.6)],
      [rIn, hBody - 0.001],
      [rIn, 0.003],
    ],
    8,
    0x6e3a12,
    m
  );

  const outerPts = [
    [0.0001, 0.000],
    [rBody, 0.004],
    [rBody, hBody],
    [rBody * 0.72, hBody + hSh * 0.56],
    [rNeck, hBody + hSh],
  ];
  if (biGay) {
    outerPts.push([rNeck * 1.03, hBody + hSh + 0.0045]);
    outerPts.push([rNeck - 0.0014, hBody + hSh + 0.0032]);
  } else {
    outerPts.push([rNeck * 0.90, hBody + hSh + hNeck * 0.45]);
    outerPts.push([rNeck * 1.38, hBody + hSh + hNeck + hHead * 0.22]);
    outerPts.push([rNeck * 1.05, hBody + hSh + hNeck + hHead * 0.58]);
    outerPts.push([0.0001, hBody + hSh + hNeck + hHead]);
  }
  napLathe(bo.trong, outerPts, 12, 0x8f4e1a, m);

  if (biGay) {
    const gBreak = new T.CylinderGeometry(rNeck * 1.04, rNeck * 1.02, 0.0035, 8, 1, true);
    const pos = gBreak.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        const ang = Math.atan2(pos.getZ(i), pos.getX(i));
        pos.setY(i, pos.getY(i) + Math.sin(ang * 3 + 0.7) * 0.0018);
      }
    }
    gBreak.computeVertexNormals();
    gBreak.translate(0, hBody + hSh + 0.004, 0);
    napHinh(bo.trong, gBreak, 0xc7945c, m, false);
  }

  const gLabel = new T.CylinderGeometry(rBody + 0.0005, rBody + 0.0005, hBody * 0.56, 10, 1, true, -2.5, 5.0);
  gLabel.translate(0, hBody * 0.52, 0);
  napHinh(bo.duc, gLabel, 0xe8e2d2, m, false);
}

// Cục bông gòn cũ (mềm mượt, đáy phẳng chạm sàn, KHÔNG máu đỏ)
function themBongGon(bo, x, supY, z, scale, mauHex, seed) {
  const puffs = [
    [0, 0, 0, 1.05, 0.62, 0.92, 1],
    [0.013 * scale, 0.001 * scale, 0.006 * scale, 0.78, 0.54, 0.74, 1],
  ];
  const m = new T.Matrix4().makeTranslation(x, supY, z);
  for (let pIdx = 0; pIdx < puffs.length; pIdx++) {
    const [ox, oy, oz, sx, sy, sz, detail] = puffs[pIdx];
    const g = new T.IcosahedronGeometry(0.017 * scale, detail);
    const pos = g.attributes.position;
    let minY = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const bump = 1 + 0.14 * Math.sin(vx * 180 + seed + pIdx) * Math.cos(vz * 190 + seed * 1.3);
      const nx = vx * sx * bump + ox;
      const ny = vy * sy * bump + oy;
      const nz = vz * sz * bump + oz;
      pos.setXYZ(i, nx, ny, nz);
      if (ny < minY) minY = ny;
    }
    for (let i = 0; i < pos.count; i++) {
      let ny = pos.getY(i) - minY;
      if (ny < 0.0025 * scale) ny = 0;
      pos.setY(i, ny);
    }
    g.computeVertexNormals();
    napHinh(bo.duc, g, mauHex, m, false);
  }
}

export function taoKimTiem() {
  const bo = {
    duc: taoBoGop(),
    kim: taoBoGop(),
    trong: taoBoGop(),
    vach: taoBoGop(),
  };

  // --- SÀN MIẾU (y = 0.306, x in [-0.95, 0.95], z in [-0.25, 1.05]) ---
  // 11 ống tiêm trên sàn (9/11 ở z > 0.3, rải cụm lẻ chừa chỗ trống)
  const floorSyringes = [
    // S0: to (50/60ml) đốc hồng, cụm trước-trái (tách riêng rõ)
    { co: 'to', x: -0.62, z: 0.80, yaw: -0.14, k: 0.03, mauDoc: MAU_DOC.hong },
    // S1: vua (10ml) đốc đen xám, trước-phải (tách riêng rõ)
    { co: 'vua', x: 0.62, z: 0.86, yaw: 3.02, k: 0.04, mauDoc: MAU_DOC.xam },
    // S2: nho (1-3ml) đốc xanh ngọc, giữa hơi lùi (tách riêng rõ)
    { co: 'nho', x: -0.02, z: 0.38, yaw: 0.28, k: 0.04, mauDoc: MAU_DOC.ngoc },

    // Cụm trước-trái
    { co: 'vua', x: -0.46, z: 0.50, yaw: 2.38, k: 0.34, mauDoc: MAU_DOC.cam, coNap: true, ban: true },
    { co: 'nho', x: -0.78, z: 0.34, yaw: -1.85, k: 0.62, mauDoc: MAU_DOC.xam, ban: true },

    // Cụm trung tâm-phải (S5 nằm sàn, S6 gác chéo lên thân S5)
    { co: 'to', x: 0.04, z: 0.72, yaw: 0.50, k: 0.55, mauDoc: MAU_DOC.cam, ban: true },

    // Bên phải
    { co: 'nho', x: 0.64, z: 0.54, yaw: -0.72, k: 0.02, mauDoc: MAU_DOC.hong, coNap: true },
    { co: 'to', x: 0.42, z: 0.33, yaw: -0.18, k: 0.22, mauDoc: MAU_DOC.ngoc, coNap: true, ban: true },

    // 2 ống rải lẻ phía sau (z <= 0.30)
    { co: 'vua', x: -0.34, z: 0.14, yaw: 1.15, k: 0.78, mauDoc: MAU_DOC.hong, ban: true },
    { co: 'nho', x: 0.48, z: -0.04, yaw: -2.42, k: 0.30, mauDoc: MAU_DOC.cam },
  ];

  let poseS5 = null;
  for (let i = 0; i < floorSyringes.length; i++) {
    const s = floorSyringes[i];
    const cfg = CO_ONG[s.co];
    const pose = taoMaTranNam(s.x, SAN_Y, s.z, s.yaw, cfg, { k: s.k, coNap: s.coNap });
    themOngTiem(bo, cfg, pose.mat, s);
    if (i === 5) poseS5 = pose;
  }

  // S6: vua, gác tự nhiên lên giữa thân ống S5 (dịch gần để tựa ngay phần giữa thân trụ)
  const s6Opts = { co: 'vua', k: 0.24, mauDoc: MAU_DOC.ngoc };
  const poseS6 = taoMaTranGacLenOng(poseS5, CO_ONG.to, 0.115, CO_ONG.vua, s6Opts, 0.22, 0.78, SAN_Y);
  themOngTiem(bo, CO_ONG.vua, poseS6.mat, s6Opts);

  // 5 nắp kim rời trên sàn
  themNapKimRoi(bo, CO_ONG.to, -0.16, SAN_Y, 0.96, 0.85, MAU_DOC.hong);
  themNapKimRoi(bo, CO_ONG.to, 0.42, SAN_Y, 0.76, 2.35, MAU_DOC.cam);
  themNapKimRoi(bo, CO_ONG.nho, 0.84, SAN_Y, 0.74, 1.45, MAU_DOC.ngoc);
  themNapKimRoi(bo, CO_ONG.vua, -0.58, SAN_Y, 0.18, 0.35, MAU_DOC.xam);
  themNapKimRoi(bo, CO_ONG.vua, 0.24, SAN_Y, 0.10, -0.80, MAU_DOC.cam);

  // 3 ống thuốc thuỷ tinh nâu trên sàn (2 gãy cổ, 1 nguyên)
  themOngThuoc(bo, -0.36, SAN_Y, 0.96, 2.25, true);
  themOngThuoc(bo, -0.10, SAN_Y, 0.56, -0.55, false);
  themOngThuoc(bo, 0.42, SAN_Y, 0.59, 1.35, true);

  // 3 cục bông gòn cũ trên sàn (không máu loang)
  themBongGon(bo, -0.80, SAN_Y, 0.90, 1.25, 0xd4ccb8, 1.1);
  themBongGon(bo, 0.58, SAN_Y, 0.72, 1.05, 0xc7bda9, 2.7);
  themBongGon(bo, -0.22, SAN_Y, 0.40, 0.95, 0xb9af9a, 4.3);

  // --- MẶT BÀN THỜ (y = 0.862, x in [-0.48, 0.48], z in [-0.84, -0.40]) ---
  // Chừa vòng tròn bán kính 0.20 quanh (0.04, -0.66) cho bát hương
  const altarS1 = { co: 'vua', k: 0.08, mauDoc: MAU_DOC.cam, ban: true };
  const pA1 = taoMaTranNam(-0.34, BAN_Y, -0.53, 1.48, CO_ONG.vua, altarS1);
  themOngTiem(bo, CO_ONG.vua, pA1.mat, altarS1);

  const altarS2 = { co: 'nho', k: 0.38, mauDoc: MAU_DOC.ngoc };
  const pA2 = taoMaTranNam(0.36, BAN_Y, -0.53, 1.66, CO_ONG.nho, altarS2);
  themOngTiem(bo, CO_ONG.nho, pA2.mat, altarS2);

  themOngThuoc(bo, -0.18, BAN_Y, -0.44, 0.12, false);

  // --- TẠO 4 LƯỚI (4 LẦN VẼ) VỚI MeshStandardMaterial ---
  const texVach = taoCanvasVach();

  const mDuc = new T.Mesh(
    gopBuffer(bo.duc, true, false),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.44,
      metalness: 0.02,
    })
  );
  mDuc.name = 'KimTiem_Duc';
  mDuc.castShadow = true;
  mDuc.receiveShadow = true;
  mDuc.renderOrder = 0;

  const mKim = new T.Mesh(
    gopBuffer(bo.kim, false, false),
    new T.MeshStandardMaterial({
      color: 0xe6edf2,
      roughness: 0.16,
      metalness: 0.92,
    })
  );
  mKim.name = 'KimTiem_Kim';
  mKim.castShadow = true;
  mKim.receiveShadow = false;
  mKim.renderOrder = 0;

  const mTrong = new T.Mesh(
    gopBuffer(bo.trong, true, false),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.39,
      depthWrite: false,
      side: T.FrontSide,
    })
  );
  mTrong.name = 'KimTiem_Trong';
  mTrong.castShadow = false;
  mTrong.receiveShadow = false;
  mTrong.renderOrder = 2;

  const mVach = new T.Mesh(
    gopBuffer(bo.vach, false, true),
    new T.MeshStandardMaterial({
      map: texVach,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      roughness: 0.38,
      metalness: 0.0,
      side: T.FrontSide,
    })
  );
  mVach.name = 'KimTiem_Vach';
  mVach.castShadow = false;
  mVach.receiveShadow = false;
  mVach.renderOrder = 3;

  const group = new T.Group();
  group.name = 'KimTiem';
  group.add(mDuc, mKim, mTrong, mVach);
  return group;
}
