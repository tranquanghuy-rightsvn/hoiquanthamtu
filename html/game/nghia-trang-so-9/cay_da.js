import * as THREE from 'three';

// ============================================================================
// CÂY ĐA CỔ THỤ (cây đa làng Bắc Bộ ban đêm)
// Tự đủ (không import canh_goc.js). Xuất taoCayDa() -> THREE.Group.
// Gốc tại tâm thân, mặt đất y = 0.
// ============================================================================

function taoRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(x, a, b) {
  return x < a ? a : x > b ? b : x;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Nhiễu 2D tuần hoàn (tileable) cho texture vỏ/rễ liền mạch không đường nối
function taoNoiseTile2D(seed) {
  const hash = (ix, iy, p) => {
    const x = ((ix % p) + p) % p;
    const y = ((iy % p) + p) % p;
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const val = (x, y, px, py) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const p = Math.max(px, py);
    const h = (dx, dy) => hash(((ix + dx) % px + px) % px, ((iy + dy) % py + py) % py, p);
    return lerp(lerp(h(0, 0), h(1, 0), ux), lerp(h(0, 1), h(1, 1), ux), uy);
  };
  return (u, v, px, py, octaves = 3) => {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let fx = px;
    let fy = py;
    for (let i = 0; i < octaves; i++) {
      sum += amp * val(u * fx, v * fy, fx, fy);
      norm += amp;
      amp *= 0.5;
      fx *= 2;
      fy *= 2;
    }
    return sum / norm;
  };
}

function taoNoiseGeo(seed) {
  const hash = (ix, iy) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 2246822519);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    return lerp(
      lerp(hash(ix, iy), hash(ix + 1, iy), ux),
      lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux),
      uy
    );
  };
}

function taoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function taoTex(canvas, { srgb = false, repeat = false, repeatX = 1, repeatY = 1 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------
// VẬT LIỆU TỰ TẠO
// ---------------------------------------------------------------------------
const CACHE = {};

function layVatLieuVoDa() {
  if (CACHE.voDa) return CACHE.voDa;
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const cb = taoCanvas(sz, sz);
  const cr = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const btx = cb.getContext('2d');
  const rtx = cr.getContext('2d');
  const imgC = ctx.createImageData(sz, sz);
  const imgB = btx.createImageData(sz, sz);
  const imgR = rtx.createImageData(sz, sz);

  const nA = taoNoiseTile2D(401);
  const nB = taoNoiseTile2D(709);

  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      // Vỏ đa cổ thụ: xám nâu sần mảnh dọc, nếp nhăn ngang già, KHÔNG đốm loang!
      const warp = (nA(u, v, 4, 4, 2) - 0.5) * 0.055;
      const uw = ((u + warp) % 1 + 1) % 1;
      const fiber = nA(uw, v, 20, 5, 3);
      const grain = nB(uw, v, 40, 12, 2);
      const furrow = smoothstep(0.36, 0.14, nB(uw, v, 18, 4, 2));
      const wrinkle = smoothstep(0.74, 0.94, nA(u, v, 6, 32, 2)) * 0.28;
      const microLichen = smoothstep(0.76, 0.92, nB(u, v, 12, 12, 2));

      // Albedo xám nâu trầm lạnh hơn để không ngả vàng tre dưới đèn pin
      const lum = clamp(96 + (fiber - 0.5) * 34 + (grain - 0.5) * 28 - furrow * 24 - wrinkle * 18, 44, 134);
      const i = (y * sz + x) * 4;
      const r = lerp(lum * 0.96, lum * 0.80, microLichen * 0.28);
      const g = lerp(lum * 0.92, lum * 0.94, microLichen * 0.28);
      const b = lerp(lum * 0.87, lum * 0.72, microLichen * 0.28);

      imgC.data[i] = clamp(r, 30, 148);
      imgC.data[i + 1] = clamp(g, 30, 144);
      imgC.data[i + 2] = clamp(b, 28, 136);
      imgC.data[i + 3] = 255;

      const bv = clamp(128 + (fiber - 0.5) * 112 + (grain - 0.5) * 74 - furrow * 96 - wrinkle * 68, 12, 248);
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = bv;
      imgB.data[i + 3] = 255;

      const rv = clamp(228 + furrow * 20 + microLichen * 12 - (grain - 0.5) * 18, 198, 253);
      imgR.data[i] = imgR.data[i + 1] = imgR.data[i + 2] = rv;
      imgR.data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgC, 0, 0);
  btx.putImageData(imgB, 0, 0);
  rtx.putImageData(imgR, 0, 0);

  CACHE.voDa = new THREE.MeshStandardMaterial({
    map: taoTex(cc, { srgb: true, repeat: true }),
    bumpMap: taoTex(cb, { repeat: true }),
    bumpScale: 0.068,
    roughnessMap: taoTex(cr, { repeat: true }),
    roughness: 1.0,
    metalness: 0.0,
    vertexColors: true,
  });
  return CACHE.voDa;
}

function taoVatLieuRePhu(sharedTime) {
  const w = 64;
  const h = 128;
  const cc = taoCanvas(w, h);
  const cb = taoCanvas(w, h);
  const ctx = cc.getContext('2d');
  const btx = cb.getContext('2d');
  const imgC = ctx.createImageData(w, h);
  const imgB = btx.createImageData(w, h);
  const nA = taoNoiseTile2D(911);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const fiber = nA(u, v, 6, 4, 3);
      const band = nA(u, v, 3, 12, 2);
      // Xám nâu trầm ấm khô, tuyệt đối không trắng
      const lum = clamp(82 + (fiber - 0.5) * 26 + (band - 0.5) * 16, 46, 114);
      const i = (y * w + x) * 4;
      imgC.data[i] = clamp(lum * 1.02, 38, 122);
      imgC.data[i + 1] = clamp(lum * 0.90, 34, 108);
      imgC.data[i + 2] = clamp(lum * 0.78, 28, 94);
      imgC.data[i + 3] = 255;

      const bv = clamp(128 + (fiber - 0.5) * 86 + (band - 0.5) * 42, 32, 224);
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = bv;
      imgB.data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgC, 0, 0);
  btx.putImageData(imgB, 0, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: taoTex(cc, { srgb: true, repeat: true }),
    bumpMap: taoTex(cb, { repeat: true }),
    bumpScale: 0.025,
    roughness: 0.96,
    metalness: 0.0,
    vertexColors: true,
  });

  const applySway = (shader) => {
    shader.uniforms.uTime = sharedTime;
    shader.vertexShader =
      `attribute float aSway;\nattribute float aPhase;\nuniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float swayAmt = aSway * aSway;
         float w1 = sin(uTime * 1.05 + aPhase + position.y * 0.45);
         float w2 = sin(uTime * 1.85 + aPhase * 1.7 + position.x * 0.7);
         float w3 = cos(uTime * 0.82 + aPhase * 1.3 + position.z * 0.6);
         transformed.x += (w1 * 0.044 + w2 * 0.014) * swayAmt;
         transformed.z += (w3 * 0.036 + w1 * 0.012) * swayAmt;`
      );
  };
  mat.onBeforeCompile = applySway;
  mat.customProgramCacheKey = () => 'cay_da_re_phu_v3';

  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depthMat.onBeforeCompile = applySway;
  depthMat.customProgramCacheKey = () => 'cay_da_re_phu_depth_v3';

  return { mat, depthMat };
}

function taoVatLieuLaDa(sharedTime) {
  const sz = 256;
  const cc = taoCanvas(sz, sz);
  const cr = taoCanvas(sz, sz);
  const cb = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  const rtx = cr.getContext('2d');
  const btx = cb.getContext('2d');

  // Nền lá đa xanh thẫm già dặn, không bóng lóa
  const gBase = ctx.createLinearGradient(0, sz, 0, 0);
  gBase.addColorStop(0.0, '#1c2f19');
  gBase.addColorStop(0.45, '#263e20');
  gBase.addColorStop(0.84, '#2c4624');
  gBase.addColorStop(1.0, '#1e3219');
  ctx.fillStyle = gBase;
  ctx.fillRect(0, 0, sz, sz);

  const gEdge = ctx.createRadialGradient(sz * 0.5, sz * 0.54, sz * 0.14, sz * 0.5, sz * 0.5, sz * 0.56);
  gEdge.addColorStop(0, 'rgba(66,88,50,0.14)');
  gEdge.addColorStop(0.68, 'rgba(28,42,22,0.0)');
  gEdge.addColorStop(1, 'rgba(12,22,10,0.40)');
  ctx.fillStyle = gEdge;
  ctx.fillRect(0, 0, sz, sz);

  // Roughness cao hơn (0.72..0.84) tránh chói trắng loang trên mép tán khi trăng chiếu xiên
  rtx.fillStyle = '#c4c4c4';
  rtx.fillRect(0, 0, sz, sz);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(84, 106, 64, 0.44)';
  btx.strokeStyle = 'rgba(176, 176, 176, 0.62)';
  rtx.strokeStyle = 'rgba(212, 212, 212, 0.48)';
  const veinCount = 7;
  for (let i = 1; i <= veinCount; i++) {
    const t = i / (veinCount + 1);
    const y0 = sz * (1.0 - t * 0.86);
    const span = sz * (0.46 * Math.sin(t * Math.PI * 0.92 + 0.15));
    const y1 = y0 - sz * (0.10 + t * 0.03);
    for (const s of [-1, 1]) {
      ctx.lineWidth = lerp(2.2, 1.0, t);
      ctx.beginPath();
      ctx.moveTo(sz * 0.5, y0);
      ctx.quadraticCurveTo(sz * 0.5 + s * span * 0.55, y0 - sz * 0.03, sz * 0.5 + s * span, y1);
      ctx.stroke();

      btx.lineWidth = lerp(2.8, 1.3, t);
      btx.beginPath();
      btx.moveTo(sz * 0.5, y0);
      btx.quadraticCurveTo(sz * 0.5 + s * span * 0.55, y0 - sz * 0.03, sz * 0.5 + s * span, y1);
      btx.stroke();

      rtx.lineWidth = 1.6;
      rtx.beginPath();
      rtx.moveTo(sz * 0.5, y0);
      rtx.quadraticCurveTo(sz * 0.5 + s * span * 0.55, y0 - sz * 0.03, sz * 0.5 + s * span, y1);
      rtx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(102, 120, 72, 0.66)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, sz);
  ctx.lineTo(sz * 0.5, 0);
  ctx.stroke();

  btx.strokeStyle = 'rgba(218, 218, 218, 0.85)';
  btx.lineWidth = 4.2;
  btx.beginPath();
  btx.moveTo(sz * 0.5, sz);
  btx.lineTo(sz * 0.5, 0);
  btx.stroke();

  const rng = taoRng(1207);
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(66, 86, 48, 0.05)' : 'rgba(14, 24, 12, 0.07)';
    ctx.beginPath();
    ctx.arc(rng() * sz, rng() * sz, 2 + rng() * 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const mat = new THREE.MeshStandardMaterial({
    map: taoTex(cc, { srgb: true }),
    roughnessMap: taoTex(cr),
    bumpMap: taoTex(cb),
    bumpScale: 0.014,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedTime;
    shader.vertexShader =
      `attribute vec3 aClusterDir;\nuniform float uTime;\n` +
      shader.vertexShader
        .replace(
          '#include <defaultnormal_vertex>',
          `#include <defaultnormal_vertex>
           vec3 cView = normalize((viewMatrix * vec4(aClusterDir, 0.0)).xyz);
           transformedNormal = normalize(mix(transformedNormal, cView, 0.44));`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec3 instOrigin = vec3(0.0);
           #ifdef USE_INSTANCING
             instOrigin = instanceMatrix[3].xyz;
           #endif
           float tipW = clamp(position.z / 0.34, 0.0, 1.0);
           float lPhase = instOrigin.x * 0.73 + instOrigin.z * 0.91 + instOrigin.y * 0.43;
           float gust = sin(uTime * 1.15 + instOrigin.x * 0.35 + instOrigin.z * 0.28) * 0.65
                      + sin(uTime * 2.5 + lPhase * 2.1) * 0.35;
           transformed.y += gust * 0.022 * tipW;
           transformed.x += sin(uTime * 1.85 + lPhase * 1.7) * 0.014 * tipW;`
        );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
         vec3 leafBase = diffuseColor.rgb;
         float backAmt = gl_FrontFacing ? 0.0 : 1.0;
         vec3 transCol = leafBase * vec3(0.68, 0.92, 0.66);
         #if NUM_DIR_LIGHTS > 0
           vec3 mDir = directionalLights[0].direction;
           float moonTrans = 0.14 + 0.24 * max(0.0, mDir.y) * (0.45 + 0.55 * backAmt);
           outgoingLight += transCol * directionalLights[0].color * moonTrans * (0.18 + 0.54 * backAmt);
         #endif
         outgoingLight += leafBase * vec3(0.11, 0.15, 0.12) * (0.50 + 0.78 * backAmt);
       }
       #include <opaque_fragment>`
    );
  };
  mat.customProgramCacheKey = () => 'cay_da_la_v3';

  return { mat };
}

function taoVatLieuVaiDo(sharedTime) {
  const w = 128;
  const h = 256;
  const cc = taoCanvas(w, h);
  const ctx = cc.getContext('2d');
  const rng = taoRng(1889);

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#52201c');
  g.addColorStop(0.38, '#662620');
  g.addColorStop(0.80, '#471c17');
  g.addColorStop(1.0, '#2c1411');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(180,130,110,0.06)' : 'rgba(18,6,5,0.09)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(190,145,120,0.05)' : 'rgba(18,6,5,0.08)';
    ctx.fillRect(x, 0, 1.5, h);
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(116, 78, 62, 0.09)' : 'rgba(24, 14, 12, 0.13)';
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, 4 + rng() * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'destination-out';
  for (let x = 0; x < w; x += 2) {
    const tear = Math.sin(x * 0.23) * 14 + Math.cos(x * 0.61) * 9 + rng() * 16;
    if (tear > 8) {
      ctx.fillRect(x, h - Math.min(48, tear * 1.6), 2, Math.min(48, tear * 1.6));
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  const mat = new THREE.MeshStandardMaterial({
    map: taoTex(cc, { srgb: true }),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.96,
    metalness: 0.0,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedTime;
    shader.vertexShader =
      `attribute float aSway;\nuniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float w = sin(uTime * 1.65 + position.y * 5.0 + position.x * 3.0);
         transformed.x += w * 0.020 * aSway;
         transformed.z += cos(uTime * 1.25 + position.y * 4.2) * 0.024 * aSway;`
      );
  };
  mat.customProgramCacheKey = () => 'cay_da_vai_do_v3';
  return mat;
}

function layVatLieuBatHuong() {
  if (CACHE.batHuong) return CACHE.batHuong;
  const sz = 128;
  const cc = taoCanvas(sz, sz);
  const ctx = cc.getContext('2d');
  ctx.fillStyle = '#8b8d82';
  ctx.fillRect(0, 0, sz, sz);
  const rng = taoRng(2237);
  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = 'rgba(26, 30, 24, 0.30)';
    ctx.lineWidth = 0.8 + rng() * 0.8;
    const x0 = rng() * sz;
    const y0 = rng() * sz;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (rng() - 0.5) * 28, y0 + (rng() - 0.5) * 38);
    ctx.stroke();
  }
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(180,180,168,0.06)' : 'rgba(24,32,22,0.16)';
    ctx.fillRect(rng() * sz, rng() * sz, 2 + rng() * 4, 2 + rng() * 4);
  }
  CACHE.batHuong = new THREE.MeshStandardMaterial({
    map: taoTex(cc, { srgb: true }),
    roughness: 0.85,
    metalness: 0.04,
    vertexColors: true,
  });
  return CACHE.batHuong;
}

// ---------------------------------------------------------------------------
// DỰNG ỐNG XOẮN / BẠNH / RỄ (đã kiểm chứng outward winding + hàn liền normal đường nối!)
// ---------------------------------------------------------------------------
function taoOng(pts, rFn, segDai, segVong, opts = {}) {
  const {
    uvRepeatU = 1,
    uvScaleV = 0.45,
    colorFn = null,
    swayFn = null,
    phase = 0,
    capStart = false,
    capEnd = false,
    recordSamples = null,
  } = opts;

  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  const totalLen = Math.max(0.01, curve.getLength());
  const sampled = curve.getPoints(segDai);

  const positions = [];
  const uvs = [];
  const colors = [];
  const sways = [];
  const phases = [];
  const indices = [];

  const tmpCol = new THREE.Color(1, 1, 1);
  const tangents = [];
  for (let i = 0; i <= segDai; i++) {
    tangents.push(curve.getTangent(i / segDai).normalize());
  }

  let normal = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangents[0].dot(normal)) > 0.9) normal.set(0, 0, 1);
  const binormal = new THREE.Vector3().crossVectors(tangents[0], normal).normalize();
  normal.crossVectors(binormal, tangents[0]).normalize();

  const framesN = [normal.clone()];
  const framesB = [binormal.clone()];
  for (let i = 1; i <= segDai; i++) {
    const tPrev = tangents[i - 1];
    const tCurr = tangents[i];
    const axis = new THREE.Vector3().crossVectors(tPrev, tCurr);
    const len = axis.length();
    const nNew = framesN[i - 1].clone();
    if (len > 1e-6) {
      axis.divideScalar(len);
      const ang = Math.acos(clamp(tPrev.dot(tCurr), -1, 1));
      nNew.applyAxisAngle(axis, ang);
    }
    nNew.addScaledVector(tCurr, -nNew.dot(tCurr)).normalize();
    const bNew = new THREE.Vector3().crossVectors(tCurr, nNew).normalize();
    framesN.push(nNew);
    framesB.push(bNew);
  }

  const rings = segDai + 1;
  const cols = segVong + 1;
  const dirVec = new THREE.Vector3();

  for (let i = 0; i < rings; i++) {
    const t = i / segDai;
    const p = sampled[i];
    const nVec = framesN[i];
    const bVec = framesB[i];
    const swayVal = swayFn ? swayFn(t, p) : 0;

    for (let j = 0; j < cols; j++) {
      const s = j / segVong;
      const theta = s * Math.PI * 2;
      const ct = Math.cos(theta);
      const st = Math.sin(theta);

      const rSpec = rFn(t, theta, p);
      let vx, vy, vz;
      if (typeof rSpec === 'number') {
        dirVec.set(0, 0, 0).addScaledVector(nVec, ct * rSpec).addScaledVector(bVec, st * rSpec);
        vx = p.x + dirVec.x;
        vy = p.y + dirVec.y;
        vz = p.z + dirVec.z;
      } else if (rSpec.flatWorld) {
        const tang = tangents[i];
        let side = new THREE.Vector3(tang.z, 0, -tang.x);
        if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
        side.normalize();
        const up = new THREE.Vector3().crossVectors(tang, side).normalize();
        if (up.y < 0) {
          up.negate();
          side.negate();
        }
        vx = p.x + side.x * ct * rSpec.rx + up.x * st * rSpec.ry;
        vy = p.y + side.y * ct * rSpec.rx + up.y * st * rSpec.ry;
        vz = p.z + side.z * ct * rSpec.rx + up.z * st * rSpec.ry;
      } else {
        dirVec.set(0, 0, 0).addScaledVector(nVec, ct * rSpec.rx).addScaledVector(bVec, st * rSpec.ry);
        vx = p.x + dirVec.x;
        vy = p.y + dirVec.y;
        vz = p.z + dirVec.z;
      }

      positions.push(vx, vy, vz);
      if (recordSamples && vy >= 1.25 && vy <= 1.72) {
        recordSamples.push([vx, vy, vz]);
      }
      uvs.push(s * uvRepeatU, t * totalLen * uvScaleV);
      sways.push(swayVal);
      phases.push(phase);

      if (colorFn) {
        tmpCol.setRGB(1, 1, 1);
        colorFn(vx, vy, vz, t, theta, tmpCol);
        colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      } else {
        colors.push(1, 1, 1);
      }
    }
  }

  for (let i = 0; i < segDai; i++) {
    for (let j = 0; j < segVong; j++) {
      const a = i * cols + j;
      const b = a + cols;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const addCap = (ringIdx, isStart) => {
    const p = sampled[ringIdx];
    const centerIdx = positions.length / 3;
    positions.push(p.x, p.y, p.z);
    uvs.push(0.5, 0.5);
    const t = ringIdx / segDai;
    sways.push(swayFn ? swayFn(t, p) : 0);
    phases.push(phase);
    if (colorFn) {
      tmpCol.setRGB(1, 1, 1);
      colorFn(p.x, p.y, p.z, t, 0, tmpCol);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    } else {
      colors.push(1, 1, 1);
    }
    const base = ringIdx * cols;
    for (let j = 0; j < segVong; j++) {
      if (isStart) indices.push(centerIdx, base + j + 1, base + j);
      else indices.push(centerIdx, base + j, base + j + 1);
    }
  };
  if (capStart) addCap(0, true);
  if (capEnd) addCap(segDai, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (opts.withSway) {
    geo.setAttribute('aSway', new THREE.Float32BufferAttribute(sways, 1));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  }
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Hàn liền pháp tuyến tại đường nối UV (j=0 và j=segVong) để không bao giờ lộ vạch đen dọc thân/rễ!
  const nArr = geo.attributes.normal.array;
  for (let i = 0; i < rings; i++) {
    const idx0 = (i * cols) * 3;
    const idx1 = (i * cols + segVong) * 3;
    const nx = nArr[idx0] + nArr[idx1];
    const ny = nArr[idx0 + 1] + nArr[idx1 + 1];
    const nz = nArr[idx0 + 2] + nArr[idx1 + 2];
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      nArr[idx0] = nArr[idx1] = nx / len;
      nArr[idx0 + 1] = nArr[idx1 + 1] = ny / len;
      nArr[idx0 + 2] = nArr[idx1 + 2] = nz / len;
    }
  }
  geo.attributes.normal.needsUpdate = true;

  return geo;
}

function gopGeos(list, withSway = false) {
  let totalV = 0;
  let totalI = 0;
  for (const g of list) {
    totalV += g.attributes.position.count;
    totalI += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(totalV * 3);
  const norm = new Float32Array(totalV * 3);
  const uv = new Float32Array(totalV * 2);
  const col = new Float32Array(totalV * 3);
  const sway = withSway ? new Float32Array(totalV) : null;
  const phase = withSway ? new Float32Array(totalV) : null;
  const idx = new Uint32Array(totalI);

  let vOff = 0;
  let iOff = 0;
  for (const g of list) {
    const count = g.attributes.position.count;
    pos.set(g.attributes.position.array, vOff * 3);
    norm.set(g.attributes.normal.array, vOff * 3);
    uv.set(g.attributes.uv.array, vOff * 2);
    if (g.attributes.color) {
      col.set(g.attributes.color.array, vOff * 3);
    } else {
      for (let k = 0; k < count * 3; k++) col[vOff * 3 + k] = 1.0;
    }
    if (withSway) {
      if (g.attributes.aSway) sway.set(g.attributes.aSway.array, vOff);
      if (g.attributes.aPhase) phase.set(g.attributes.aPhase.array, vOff);
    }
    if (g.index) {
      const iArr = g.index.array;
      for (let k = 0; k < iArr.length; k++) idx[iOff + k] = iArr[k] + vOff;
      iOff += iArr.length;
    } else {
      for (let k = 0; k < count; k++) idx[iOff + k] = vOff + k;
      iOff += count;
    }
    vOff += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (withSway) {
    merged.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    merged.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  }
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  return merged;
}

// ---------------------------------------------------------------------------
// HÌNH LÁ ĐA BẦU DỤC DÀY (6 tam giác, bo tròn bầu, cong vòm dịu)
// ---------------------------------------------------------------------------
function taoHinhLaDa() {
  const L = 0.34;
  const W = 0.25;
  const pos = new Float32Array([
    0.0,         0.0,       0.0,
    -0.50 * W,   0.016,     0.33 * L,
    0.0,         0.008,     0.46 * L,
    0.50 * W,    0.016,     0.33 * L,
    -0.46 * W,   0.002,     0.72 * L,
    0.46 * W,    0.002,     0.72 * L,
    0.0,         -0.036,    1.00 * L,
  ]);
  const uv = new Float32Array([
    0.50, 0.00,
    0.02, 0.33,
    0.50, 0.46,
    0.98, 0.33,
    0.06, 0.72,
    0.94, 0.72,
    0.50, 1.00,
  ]);
  const idx = [
    0, 2, 1,
    0, 3, 2,
    1, 2, 4,
    2, 5, 3,
    2, 6, 4,
    2, 5, 6,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// HÀM CHÍNH: taoCayDa()
// ---------------------------------------------------------------------------
export function taoCayDa() {
  const rng = taoRng(202609);
  const nGeo = taoNoiseGeo(3181);
  const sharedTime = { value: 0 };

  const group = new THREE.Group();
  group.name = 'CayDaCoThu';

  const woodParts = [];
  const aerialParts = [];
  const leafAnchors = [];
  const aerialAnchors = [];
  const trunkBandSamples = [];

  // Nhuộm đỉnh đồng nhất: vỏ xám nâu lạnh già, rêu ẩm ở mặt khuất (-X,-Z) & gốc, hốc tối sâu
  const colorBark = (vx, vy, vz, t, theta, col, opts = {}) => {
    const rad = Math.hypot(vx, vz);
    const n1 = nGeo(vx * 1.8 + 11.3, vy * 1.2 + vz * 1.6);
    const n2 = nGeo(vx * 4.2 - 3.7, vz * 4.2 + vy * 2.1);

    const shadeFace = smoothstep(-0.25, 0.85, -(vx * 0.65 + vz * 0.76) / Math.max(0.2, rad));
    const lowMoss = smoothstep(2.45, 0.02, vy);
    const mossMask = clamp(
      lowMoss * (0.28 + 0.56 * shadeFace) * (0.65 + 0.65 * n1) + (vy < 0.28 ? 0.24 : 0),
      0,
      0.86
    );

    const coreAo = vy < 2.75 ? lerp(0.38, 1.0, smoothstep(0.32, 0.74, rad)) : 1.0;
    const baseAo = lerp(0.62, 1.0, smoothstep(-0.08, 0.52, vy));
    const branchDark = opts.isBranch ? lerp(0.88, 0.64, t) : 1.0;
    const rootTone = opts.isSurfaceRoot ? lerp(0.82, 0.66, smoothstep(1.2, 3.2, rad)) : 1.0;
    const extraAo = opts.aoScale !== undefined ? opts.aoScale : 1.0;

    // Xám nâu cổ thụ lạnh trầm, rêu xanh xỉn tự nhiên (tránh ngả vàng sáng!)
    const r = lerp(0.64, 0.28, mossMask);
    const g = lerp(0.62, 0.39, mossMask);
    const b = lerp(0.58, 0.24, mossMask);

    const varTone = 0.88 + n2 * 0.22;
    const mult = coreAo * baseAo * branchDark * rootTone * extraAo * varTone;
    col.setRGB(clamp(r * mult, 0.10, 0.82), clamp(g * mult, 0.12, 0.82), clamp(b * mult, 0.10, 0.78));
  };

  // =========================================================================
  // 1. LÕI THÂN TỐI & 7 THÂN BỆN XOẮN (đầu trên thu gọn vào lõi hốc cành, không đầu cụt!)
  // =========================================================================
  const corePts = [
    new THREE.Vector3(0.0, -0.14, 0.0),
    new THREE.Vector3(0.02, 0.95, -0.02),
    new THREE.Vector3(-0.02, 1.95, 0.02),
    new THREE.Vector3(0.01, 2.95, -0.01),
    new THREE.Vector3(0.0, 3.70, 0.0),
  ];
  woodParts.push(
    taoOng(
      corePts,
      (t, theta) => {
        const base = lerp(0.45, 0.34, smoothstep(0.0, 0.45, t));
        const top = lerp(base, 0.36, smoothstep(0.68, 1.0, t));
        return top * (1.0 + 0.10 * Math.sin(theta * 5 + t * 4.5));
      },
      9,
      8,
      {
        uvRepeatU: 2,
        uvScaleV: 0.46,
        recordSamples: trunkBandSamples,
        colorFn: (x, y, z, t, th, col) => {
          const inner = smoothstep(3.0, 1.1, y);
          col.setRGB(lerp(0.38, 0.08, inner), lerp(0.36, 0.09, inner), lerp(0.33, 0.08, inner));
        },
        capEnd: true,
      }
    )
  );

  // 7 dải thân bện quanh lõi, đầu trên ôm dần vào chạc cành (không thò ra mặt cắt phẳng!)
  const strandConfigs = [
    { a0: 0.08, twist: 0.54, rBase: 0.48, rMid: 0.54, rTop: 0.24, thick0: 0.25, thick1: 0.15, hTop: 3.38 },
    { a0: 0.96, twist: 0.48, rBase: 0.50, rMid: 0.56, rTop: 0.22, thick0: 0.22, thick1: 0.14, hTop: 3.45 },
    { a0: 1.90, twist: 0.46, rBase: 0.49, rMid: 0.54, rTop: 0.24, thick0: 0.25, thick1: 0.15, hTop: 3.32 },
    { a0: 2.76, twist: 0.58, rBase: 0.51, rMid: 0.55, rTop: 0.25, thick0: 0.24, thick1: 0.15, hTop: 3.42 },
    { a0: 3.68, twist: 0.48, rBase: 0.50, rMid: 0.55, rTop: 0.22, thick0: 0.25, thick1: 0.14, hTop: 3.36 },
    { a0: 4.62, twist: 0.46, rBase: 0.48, rMid: 0.54, rTop: 0.23, thick0: 0.22, thick1: 0.14, hTop: 3.48 },
    { a0: 5.42, twist: 0.52, rBase: 0.50, rMid: 0.54, rTop: 0.24, thick0: 0.24, thick1: 0.15, hTop: 3.40 },
  ];

  for (let i = 0; i < strandConfigs.length; i++) {
    const sc = strandConfigs[i];
    const pts = [];
    for (let s = 0; s <= 6; s++) {
      const f = s / 6;
      const y = lerp(-0.14, sc.hTop, f);
      const ang = sc.a0 + sc.twist * f + Math.sin(f * Math.PI * 2 + i) * 0.09;
      const flareLow = (1 - smoothstep(0.0, 0.34, f)) * 0.30;
      const tuckTop = smoothstep(0.70, 1.0, f);
      const rad = lerp(lerp(sc.rBase, sc.rMid, Math.sin(f * Math.PI)), sc.rTop, tuckTop) + flareLow;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    }
    woodParts.push(
      taoOng(
        pts,
        (t, theta) => {
          const r = lerp(sc.thick0, sc.thick1, smoothstep(0.0, 1.0, t));
          return r * (1.0 + 0.15 * Math.sin(theta * 2 + t * 5.0 + i) + 0.07 * Math.cos(t * 10.5 + i * 2.1));
        },
        9,
        6,
        {
          uvRepeatU: 1.5,
          uvScaleV: 0.56,
          recordSamples: trunkBandSamples,
          colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { aoScale: 1.0 }),
          capEnd: true,
        }
      )
    );
  }

  // 4 gân rễ bện phụ vắt chéo qua thân (hai đầu thuôn cắm vào thân!)
  for (let i = 0; i < 4; i++) {
    const a0 = i * (Math.PI * 0.5) + 0.42;
    const pts = [];
    for (let s = 0; s <= 5; s++) {
      const f = s / 5;
      const y = lerp(0.05, 3.05, f);
      const ang = a0 - f * 0.68 + Math.sin(f * Math.PI * 1.4) * 0.12;
      const tuckEnd = Math.sin(f * Math.PI);
      const rad = lerp(0.38, 0.60, tuckEnd);
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    }
    woodParts.push(
      taoOng(
        pts,
        (t, th) => lerp(0.11, 0.055, t) * (1.0 + 0.12 * Math.sin(th * 2 + t * 6)),
        7,
        5,
        {
          uvRepeatU: 1,
          uvScaleV: 0.62,
          recordSamples: trunkBandSamples,
          colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { aoScale: 0.90 }),
          capStart: true,
          capEnd: true,
        }
      )
    );
  }

  // =========================================================================
  // 2. RỄ NỔI TOẢ TRÊN MẶT ĐẤT (góc cố định để chừa khe đặt bát hương phía trước!)
  // =========================================================================
  const rootAngles = [0.06, 0.72, 1.72, 2.38, 3.08, 3.74, 4.46, 5.14, 5.78];
  for (let i = 0; i < rootAngles.length; i++) {
    const a = rootAngles[i];
    const reach = 2.65 + rng() * 1.05;
    const startH = 0.78 + rng() * 0.64;
    const bend = (rng() - 0.5) * 0.42;
    const wiggle = (rng() > 0.5 ? 1 : -1) * (0.14 + rng() * 0.16);

    const p0 = new THREE.Vector3(Math.cos(a) * 0.36, startH, Math.sin(a) * 0.36);
    const p1 = new THREE.Vector3(Math.cos(a + bend * 0.2) * 0.90, startH * 0.38, Math.sin(a + bend * 0.2) * 0.90);
    const p2 = new THREE.Vector3(Math.cos(a + bend * 0.5) * 1.54, 0.076, Math.sin(a + bend * 0.5) * 1.54);
    const midR = lerp(1.65, reach, 0.52);
    const p3 = new THREE.Vector3(Math.cos(a + bend * 0.85 + wiggle * 0.32) * midR, 0.026, Math.sin(a + bend * 0.85 + wiggle * 0.32) * midR);
    const p4 = new THREE.Vector3(Math.cos(a + bend * 1.05 - wiggle * 0.14) * reach, -0.095, Math.sin(a + bend * 1.05 - wiggle * 0.14) * reach);

    const w0 = 0.17 + rng() * 0.055;
    const h0 = 0.21 + rng() * 0.065;
    woodParts.push(
      taoOng(
        [p0, p1, p2, p3, p4],
        (t, th, p) => {
          const rad = Math.hypot(p.x, p.z);
          const rx = lerp(w0, 0.035, smoothstep(0.0, 1.0, t));
          let ry = lerp(h0, 0.022, smoothstep(0.0, 0.82, t));
          if (rad > 1.55) {
            ry = Math.min(ry, Math.max(0.018, 0.155 - Math.max(0, p.y)));
          }
          const gnarl = 1.0 + 0.10 * Math.sin(t * 13.0 + i * 1.7);
          return { rx: rx * gnarl, ry: ry * gnarl, flatWorld: true };
        },
        9,
        5,
        {
          uvRepeatU: 1,
          uvScaleV: 0.72,
          colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { isSurfaceRoot: true }),
          capEnd: true,
        }
      )
    );

    if (i % 2 === 0 || i === 3 || i === 7) {
      const side = i % 2 === 0 ? 1 : -1;
      const sa = a + bend * 0.48 + side * (0.42 + rng() * 0.22);
      // Tránh rễ phụ đâm xuyên qua khe bát hương (quanh 1.24 rad)
      if (Math.abs(Math.atan2(Math.sin(sa - 1.24), Math.cos(sa - 1.24))) > 0.34) {
        const sOrigin = p1.clone().lerp(p2, 0.65);
        const sLen = 1.12 + rng() * 0.86;
        const sp1 = new THREE.Vector3(sOrigin.x + Math.cos(sa) * sLen * 0.50, 0.044, sOrigin.z + Math.sin(sa) * sLen * 0.50);
        const sp2 = new THREE.Vector3(sOrigin.x + Math.cos(sa + side * 0.20) * sLen, -0.085, sOrigin.z + Math.sin(sa + side * 0.20) * sLen);
        woodParts.push(
          taoOng(
            [sOrigin, sp1, sp2],
            (t, th, p) => {
              const rad = Math.hypot(p.x, p.z);
              const rx = lerp(0.098, 0.022, t);
              let ry = lerp(0.074, 0.018, t);
              if (rad > 1.55) ry = Math.min(ry, Math.max(0.015, 0.155 - Math.max(0, p.y)));
              return { rx, ry, flatWorld: true };
            },
            5,
            4,
            {
              uvRepeatU: 1,
              uvScaleV: 0.82,
              colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { isSurfaceRoot: true, aoScale: 0.90 }),
              capEnd: true,
            }
          )
        );
      }
    }
  }

  // =========================================================================
  // 3. CÀNH NGANG BỀ THẾ & VÒM TẦNG BẤT ĐỐI XỨNG (tán rộng ~10,1 m, cao ~8,5 m)
  // =========================================================================
  // Cành ngang vươn bè trước rồi mới hơi ngóc ở đầu cành -> đúng dáng cây đa làng!
  const mainBranches = [
    { ang: 0.08, yStart: 2.86, len: 4.72, r0: 0.31, yMid: 3.42, yEnd: 4.46, wobble: 0.50 },
    { ang: 0.84, yStart: 3.04, len: 3.85, r0: 0.26, yMid: 3.74, yEnd: 4.92, wobble: -0.44 },
    { ang: 1.66, yStart: 2.88, len: 4.65, r0: 0.30, yMid: 3.48, yEnd: 4.55, wobble: 0.45 },
    { ang: 2.52, yStart: 3.10, len: 3.92, r0: 0.26, yMid: 3.86, yEnd: 5.08, wobble: -0.38 },
    { ang: 3.24, yStart: 2.90, len: 4.68, r0: 0.30, yMid: 3.46, yEnd: 4.48, wobble: 0.46 },
    { ang: 4.08, yStart: 3.06, len: 3.82, r0: 0.26, yMid: 3.82, yEnd: 4.98, wobble: -0.40 },
    { ang: 4.82, yStart: 2.92, len: 4.55, r0: 0.29, yMid: 3.55, yEnd: 4.66, wobble: 0.36 },
    { ang: 5.62, yStart: 3.08, len: 3.98, r0: 0.26, yMid: 3.78, yEnd: 4.92, wobble: -0.34 },
  ];

  const upperBranches = [
    { ang: 0.48, yStart: 3.18, len: 3.25, r0: 0.24, yMid: 5.08, yEnd: 6.92, wobble: 0.30 },
    { ang: 2.08, yStart: 3.22, len: 3.08, r0: 0.23, yMid: 5.38, yEnd: 7.36, wobble: -0.28 },
    { ang: 3.72, yStart: 3.18, len: 2.92, r0: 0.22, yMid: 5.26, yEnd: 7.08, wobble: 0.26 },
    { ang: 5.18, yStart: 3.25, len: 2.68, r0: 0.22, yMid: 5.68, yEnd: 7.72, wobble: -0.24 },
  ];

  const allBoughs = [...mainBranches, ...upperBranches];
  const mainBoughCurves = [];

  const addLeafCluster = (pos, radius, weight, isUpper = false) => {
    leafAnchors.push({ pos: pos.clone(), radius, weight, isUpper });
  };

  allBoughs.forEach((br, idx) => {
    const isUpper = idx >= mainBranches.length;
    const dx = Math.cos(br.ang);
    const dz = Math.sin(br.ang);
    const px = -dz;
    const pz = dx;

    const p0 = new THREE.Vector3(dx * 0.14, br.yStart, dz * 0.14);
    const p1 = new THREE.Vector3(
      dx * br.len * 0.36 + px * br.wobble * 0.55,
      isUpper ? lerp(br.yStart, br.yMid, 0.56) : br.yStart + (br.yMid - br.yStart) * 0.32,
      dz * br.len * 0.36 + pz * br.wobble * 0.55
    );
    const p2 = new THREE.Vector3(
      dx * br.len * 0.72 - px * br.wobble * 0.42,
      br.yMid,
      dz * br.len * 0.72 - pz * br.wobble * 0.42
    );
    const p3 = new THREE.Vector3(dx * br.len, br.yEnd, dz * br.len);

    const bCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    if (!isUpper) mainBoughCurves.push({ curve: bCurve, r0: br.r0, ang: br.ang });

    woodParts.push(
      taoOng(
        [p0, p1, p2, p3],
        (t, th) => lerp(br.r0, br.r0 * 0.25, Math.pow(t, 0.85)) * (1.0 + 0.08 * Math.sin(th * 2 + t * 7.5 + idx)),
        8,
        5,
        {
          uvRepeatU: 1.4,
          uvScaleV: 0.52,
          colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { isBranch: true }),
          capEnd: true,
        }
      )
    );

    // Chùm rễ phụ bám CHẮC vào đáy cành cái (đỉnh rễ nằm lọt vào tâm cành, spread hẹp!)
    if (!isUpper) {
      aerialAnchors.push({ pos: bCurve.getPoint(0.42).add(new THREE.Vector3(0, -0.02, 0)), count: 4, spread: 0.12, minY: 2.34, maxDrop: 1.38 });
      aerialAnchors.push({ pos: bCurve.getPoint(0.68).add(new THREE.Vector3(0, -0.01, 0)), count: 4, spread: 0.14, minY: 2.32, maxDrop: 1.65 });
    } else if (idx % 2 === 0) {
      aerialAnchors.push({ pos: bCurve.getPoint(0.48).add(new THREE.Vector3(0, -0.01, 0)), count: 3, spread: 0.10, minY: 3.10, maxDrop: 1.85 });
    }

    addLeafCluster(p3.clone().add(new THREE.Vector3(0, 0.28, 0)), isUpper ? 1.18 : 1.02, isUpper ? 36 : 32, isUpper);

    const secSpecs = isUpper
      ? [
          { t: 0.44, da: -0.78, len: 1.75, dy: 0.96, r: br.r0 * 0.56 },
          { t: 0.66, da: 0.72,  len: 1.58, dy: 0.88, r: br.r0 * 0.50 },
        ]
      : [
          { t: 0.40, da: -0.58, len: 1.80, dy: 1.08, r: br.r0 * 0.54 },
          { t: 0.64, da: 0.56,  len: 1.66, dy: 1.00, r: br.r0 * 0.48 },
        ];

    for (let s = 0; s < secSpecs.length; s++) {
      const ss = secSpecs[s];
      const base = bCurve.getPoint(ss.t);
      const sa = br.ang + ss.da + (rng() - 0.5) * 0.22;
      const sMid = base.clone().add(new THREE.Vector3(Math.cos(sa) * ss.len * 0.52, ss.dy * 0.58, Math.sin(sa) * ss.len * 0.52));
      const sEnd = base.clone().add(new THREE.Vector3(Math.cos(sa) * ss.len, ss.dy, Math.sin(sa) * ss.len));
      const endR = Math.hypot(sEnd.x, sEnd.z);
      if (endR > 4.55) {
        sEnd.x *= 4.55 / endR;
        sEnd.z *= 4.55 / endR;
      }
      sEnd.y = clamp(sEnd.y, 4.48, 7.95);
      sMid.y = Math.max(sMid.y, 4.22);

      woodParts.push(
        taoOng(
          [base, sMid, sEnd],
          (t) => lerp(ss.r, ss.r * 0.28, t),
          5,
          4,
          {
            uvRepeatU: 1,
            uvScaleV: 0.70,
            colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { isBranch: true, aoScale: 0.88 }),
            capEnd: true,
          }
        )
      );
      addLeafCluster(sEnd.clone().add(new THREE.Vector3(0, 0.24, 0)), isUpper ? 1.12 : 0.96, isUpper ? 34 : 26, isUpper);

      const subCount = isUpper ? 2 : (s === 0 ? 2 : 1);
      for (let q = 0; q < subCount; q++) {
        const side = q === 0 ? -1 : 1;
        const ta = sa + side * (0.50 + rng() * 0.30);
        const tLen = 0.85 + rng() * 0.45;
        const tBase = sMid.clone().lerp(sEnd, 0.35 + q * 0.35);
        const tEnd = tBase.clone().add(new THREE.Vector3(Math.cos(ta) * tLen, 0.44 + rng() * 0.40, Math.sin(ta) * tLen));
        const tr = Math.hypot(tEnd.x, tEnd.z);
        if (tr > 4.55) {
          tEnd.x *= 4.55 / tr;
          tEnd.z *= 4.55 / tr;
        }
        tEnd.y = clamp(tEnd.y, 4.42, 8.08);
        woodParts.push(
          taoOng(
            [tBase, tEnd],
            (t) => lerp(ss.r * 0.46, 0.024, t),
            3,
            4,
            {
              uvRepeatU: 1,
              uvScaleV: 0.85,
              colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { isBranch: true, aoScale: 0.84 }),
              capEnd: true,
            }
          )
        );
        addLeafCluster(tEnd.clone().add(new THREE.Vector3(0, 0.18, 0)), 0.86 + rng() * 0.22, 24 + Math.floor(rng() * 6), isUpper || tEnd.y > 6.2);
      }
    }
  });

  // Lấp vòm giữa bất đối xứng (giữ lại một vài khe hở trời nhỏ tự nhiên!)
  const crownInner = [
    new THREE.Vector3(0.28, 7.68, -0.22),
    new THREE.Vector3(-1.05, 7.28, 0.78),
    new THREE.Vector3(1.18, 7.05, 0.62),
    new THREE.Vector3(-0.72, 7.12, -1.16),
    new THREE.Vector3(0.92, 6.86, -0.94),
    new THREE.Vector3(-1.85, 6.22, 0.05),
    new THREE.Vector3(1.88, 6.18, -0.32),
  ];
  for (let i = 0; i < crownInner.length; i++) {
    const p = crownInner[i];
    if (i < 5) {
      woodParts.push(
        taoOng(
          [new THREE.Vector3(0, 3.45, 0), new THREE.Vector3(p.x * 0.45, 5.45, p.z * 0.45), p.clone().add(new THREE.Vector3(0, -0.15, 0))],
          (t) => lerp(0.13, 0.032, t),
          5,
          4,
          {
            uvRepeatU: 1,
            uvScaleV: 0.7,
            colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { isBranch: true, aoScale: 0.85 }),
            capEnd: true,
          }
        )
      );
    }
    addLeafCluster(p, i === 0 ? 1.30 : 1.08, i === 0 ? 48 : 34, true);
  }

  // =========================================================================
  // 4. RỄ CỘT CHỐNG GẮN TRỰC TIẾP VÀO TÂM ĐÁY CÀNH CÁI (≤ 1,55 m, không đầu cụt!)
  // =========================================================================
  const propMounts = [
    { bIdx: 0, t: 0.28, rBot: 1.24, thickTop: 0.090, thickBot: 0.075 },
    { bIdx: 2, t: 0.29, rBot: 1.20, thickTop: 0.105, thickBot: 0.088 },
    { bIdx: 4, t: 0.27, rBot: 1.28, thickTop: 0.084, thickBot: 0.070 },
    { bIdx: 5, t: 0.30, rBot: 1.18, thickTop: 0.096, thickBot: 0.080 },
    { bIdx: 6, t: 0.28, rBot: 1.22, thickTop: 0.080, thickBot: 0.066 },
  ];

  propMounts.forEach((pm, idx) => {
    const bm = mainBoughCurves[pm.bIdx];
    const anchor = bm.curve.getPoint(pm.t);
    // Đảm bảo đầu trên bám lọt trong ruột cành cái & vẫn trong r <= 1.50 m
    const aR = Math.hypot(anchor.x, anchor.z);
    const topR = Math.min(aR, 1.48);
    const p0 = new THREE.Vector3((anchor.x / aR) * topR, anchor.y + 0.02, (anchor.z / aR) * topR);
    const ang = Math.atan2(p0.z, p0.x);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const tx = -sa;
    const tz = ca;
    const bow1 = (rng() - 0.5) * 0.15;
    const bow2 = -bow1 * 0.65;

    const p1 = new THREE.Vector3(ca * lerp(topR, pm.rBot, 0.36) + tx * bow1, p0.y * 0.68, sa * lerp(topR, pm.rBot, 0.36) + tz * bow1);
    const p2 = new THREE.Vector3(ca * lerp(topR, pm.rBot, 0.72) + tx * bow2, p0.y * 0.30, sa * lerp(topR, pm.rBot, 0.72) + tz * bow2);
    const p3 = new THREE.Vector3(ca * pm.rBot, -0.10, sa * pm.rBot);

    const pCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    woodParts.push(
      taoOng(
        [p0, p1, p2, p3],
        (t, th) => {
          const flareTop = (1 - smoothstep(0.0, 0.16, t)) * 0.042;
          const flareBot = smoothstep(0.84, 1.0, t) * 0.064;
          const gnarl = 1.0 + 0.10 * Math.sin(t * 11.0 + idx * 1.9) + 0.06 * Math.cos(th * 2 + t * 5.0);
          return (lerp(pm.thickTop, pm.thickBot, t) + flareTop + flareBot) * gnarl;
        },
        8,
        5,
        {
          uvRepeatU: 1,
          uvScaleV: 0.78,
          colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { aoScale: 0.90 }),
          capStart: false,
          capEnd: true,
        }
      )
    );

    // 1 sợi rễ mảnh quấn xoắn bám sát cột chống
    if (idx % 2 === 0 || idx === 3) {
      const sPts = [];
      for (let s = 0; s <= 5; s++) {
        const f = s / 5;
        const bp = pCurve.getPoint(f);
        const wAng = ang + f * 3.4 + idx;
        const off = f < 0.1 ? 0.02 : pm.thickTop + 0.020;
        sPts.push(new THREE.Vector3(bp.x + Math.cos(wAng) * off, bp.y, bp.z + Math.sin(wAng) * off));
      }
      woodParts.push(
        taoOng(
          sPts,
          (t) => lerp(0.030, 0.025, t),
          6,
          4,
          {
            uvRepeatU: 1,
            uvScaleV: 0.9,
            colorFn: (x, y, z, t, th, col) => colorBark(x, y, z, t, th, col, { aoScale: 0.85 }),
            capStart: true,
            capEnd: true,
          }
        )
      );
    }
  });

  // =========================================================================
  // 5. RỄ PHỤ MẢNH RỦ THÀNH CHÙM (rủ mềm tự nhiên theo trọng lực, dừng ≥ 2,28 m)
  // =========================================================================
  for (let i = 0; i < 4; i++) {
    const bm = mainBoughCurves[i * 2];
    aerialAnchors.push({
      pos: bm.curve.getPoint(0.20).add(new THREE.Vector3(0, 0.0, 0)),
      count: 3,
      spread: 0.10,
      minY: 2.30,
      maxDrop: 0.82,
    });
  }

  let rootSeedIdx = 0;
  for (const cl of aerialAnchors) {
    for (let k = 0; k < cl.count; k++) {
      rootSeedIdx++;
      const oa = rng() * Math.PI * 2;
      const or = rng() * cl.spread;
      const top = cl.pos.clone().add(new THREE.Vector3(Math.cos(oa) * or, 0.03, Math.sin(oa) * or));
      const maxAvail = Math.max(0.42, top.y - cl.minY);
      const drop = clamp(maxAvail * (0.44 + rng() * 0.54), 0.42, Math.min(cl.maxDrop, maxAvail));
      const botY = Math.max(cl.minY, top.y - drop);

      // Cong rủ mềm tự nhiên tỉ lệ với chiều dài (không gấp khúc kiểu tia chớp!)
      const bendA = rng() * Math.PI * 2;
      const amp = drop * (0.028 + rng() * 0.036);
      const driftX = (rng() - 0.5) * drop * 0.045;
      const driftZ = (rng() - 0.5) * drop * 0.045;

      const p0 = top;
      const p1 = new THREE.Vector3(
        top.x + Math.cos(bendA) * amp * 0.75 + driftX * 0.25,
        lerp(top.y, botY, 0.34),
        top.z + Math.sin(bendA) * amp * 0.75 + driftZ * 0.25
      );
      const p2 = new THREE.Vector3(
        top.x - Math.cos(bendA + 0.35) * amp * 0.50 + driftX * 0.68,
        lerp(top.y, botY, 0.68),
        top.z - Math.sin(bendA + 0.35) * amp * 0.50 + driftZ * 0.68
      );
      const p3 = new THREE.Vector3(top.x + driftX, botY, top.z + driftZ);

      const rTop = 0.015 + rng() * 0.014;
      const rBot = 0.0055 + rng() * 0.0045;
      const phase = rootSeedIdx * 1.37 + rng() * 6.28;

      aerialParts.push(
        taoOng(
          [p0, p1, p2, p3],
          (t) => lerp(rTop, rBot, Math.pow(t, 0.78)) * (1.0 + 0.12 * Math.sin(t * 8.0 + phase)),
          6,
          3,
          {
            uvRepeatU: 1,
            uvScaleV: 0.9,
            withSway: true,
            phase,
            swayFn: (t) => t,
            colorFn: (x, y, z, t, th, col) => {
              const v = lerp(0.46, 0.78, t);
              col.setRGB(v * 0.96, v * 0.86, v * 0.74);
            },
            capEnd: true,
          }
        )
      );
    }
  }

  // =========================================================================
  // 6. TÁN LÁ ĐA BẰNG INSTANCED MESH (lá bầu dục cong thật + normal vòm dịu)
  // =========================================================================
  const leafGeo = taoHinhLaDa();
  const leafMatrices = [];
  const leafColors = [];
  const clusterDirs = [];
  const dummy = new THREE.Object3D();
  const lCol = new THREE.Color();
  const cDirTmp = new THREE.Vector3();

  const targetMaxLeaves = 2440;
  let totalWanted = 0;
  for (const cl of leafAnchors) totalWanted += cl.weight;
  const scaleFactor = targetMaxLeaves / Math.max(1, totalWanted);

  for (let cIdx = 0; cIdx < leafAnchors.length; cIdx++) {
    const cl = leafAnchors[cIdx];
    const cnt = Math.max(14, Math.round(cl.weight * scaleFactor));
    for (let i = 0; i < cnt; i++) {
      if (leafMatrices.length >= targetMaxLeaves) break;

      const phi = rng() * Math.PI * 2;
      const dist = Math.pow(rng(), 0.62) * cl.radius;
      const domeY = (1 - Math.pow(dist / (cl.radius + 0.01), 1.5)) * 0.60 + (rng() - 0.5) * 0.28;
      let lx = cl.pos.x + Math.cos(phi) * dist;
      let ly = cl.pos.y + domeY;
      let lz = cl.pos.z + Math.sin(phi) * dist;

      if (ly < 4.10) ly = 4.10 + rng() * 0.30;
      if (ly > 8.48) ly = 8.20 + rng() * 0.28;
      const lr = Math.hypot(lx, lz);
      if (lr > 4.82) {
        lx *= 4.82 / lr;
        lz *= 4.82 / lr;
      }

      dummy.position.set(lx, ly, lz);
      const pitch = 0.08 + (dist / (cl.radius + 0.01)) * 0.56 + (rng() - 0.45) * 0.48;
      const yaw = phi + (rng() - 0.5) * 1.1;
      const roll = (rng() - 0.5) * 0.58;
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(pitch, yaw, roll);
      const s = (cl.isUpper ? 1.08 : 1.02) * (0.86 + rng() * 0.46);
      dummy.scale.set(s * (0.94 + rng() * 0.22), s, s * (0.92 + rng() * 0.22));
      dummy.updateMatrix();
      leafMatrices.push(dummy.matrix.clone());

      cDirTmp.set(lx - cl.pos.x, (ly - cl.pos.y) * 1.2 + 0.55, lz - cl.pos.z).normalize();
      clusterDirs.push(cDirTmp.x, cDirTmp.y, cDirTmp.z);

      const heightTint = lerp(0.72, 1.10, smoothstep(4.1, 8.2, ly));
      const outerTint = lerp(0.82, 1.06, clamp(dist / (cl.radius + 0.01), 0, 1));
      const tone = heightTint * outerTint * (0.90 + rng() * 0.18);
      if (rng() < 0.07) {
        lCol.setRGB(0.60 * tone, 0.64 * tone, 0.39 * tone);
      } else {
        lCol.setRGB(0.49 * tone, 0.67 * tone, 0.43 * tone);
      }
      leafColors.push(lCol.clone());
    }
  }

  leafGeo.setAttribute('aClusterDir', new THREE.InstancedBufferAttribute(new Float32Array(clusterDirs), 3));

  // =========================================================================
  // 7. DẢI VẢI ĐỎ BẠC MÀU QUANH THÂN (đo bán kính thực tế từ vertex thân!)
  // =========================================================================
  const clothGeo = (() => {
    const pos = [];
    const uv = [];
    const sw = [];
    const idx = [];

    const bandSegs = 28;
    const bandY = 1.48;
    const bandH = 0.14;
    const knotAng = 0.52;

    const radiusAt = (ang) => {
      let maxR = 0.64;
      for (const p of trunkBandSamples) {
        const pa = Math.atan2(p[2], p[0]);
        const da = Math.abs(Math.atan2(Math.sin(ang - pa), Math.cos(ang - pa)));
        if (da < 0.24) {
          const r = Math.hypot(p[0], p[2]);
          if (r > maxR) maxR = r;
        }
      }
      return maxR + 0.026;
    };

    for (let i = 0; i <= bandSegs; i++) {
      const f = i / bandSegs;
      const a = f * Math.PI * 2;
      const r = radiusAt(a);
      const waveY = Math.sin(a * 3.0) * 0.020 + Math.cos(a * 2.0) * 0.012;
      const twistH = bandH * (0.85 + 0.20 * Math.sin(a * 5.0));
      pos.push(Math.cos(a) * r, bandY + waveY - twistH * 0.5, Math.sin(a) * r);
      uv.push(f, 0.24);
      sw.push(0.0);

      pos.push(Math.cos(a) * (r + 0.006), bandY + waveY + twistH * 0.5, Math.sin(a) * (r + 0.006));
      uv.push(f, 0.04);
      sw.push(0.0);

      if (i < bandSegs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const kr = radiusAt(knotAng) + 0.022;
    const addTail = (angOff, len, width, curveSide) => {
      const baseV = pos.length / 3;
      const segs = 6;
      const ca = Math.cos(knotAng + angOff);
      const sa = Math.sin(knotAng + angOff);
      const tx = -sa;
      const tz = ca;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const out = kr + t * 0.075 + Math.sin(t * Math.PI) * 0.032;
        const lat = curveSide * t * 0.08 + Math.sin(t * 4.2) * 0.016;
        const w = width * (1.0 - 0.14 * t);
        const y = bandY - 0.02 - t * len;
        pos.push(ca * out + tx * (lat - w * 0.5), y, sa * out + tz * (lat - w * 0.5));
        uv.push(0.0, lerp(0.28, 1.0, t));
        sw.push(t * t);

        pos.push(ca * out + tx * (lat + w * 0.5), y, sa * out + tz * (lat + w * 0.5));
        uv.push(1.0, lerp(0.28, 1.0, t));
        sw.push(t * t);

        if (s < segs) {
          const b = baseV + s * 2;
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
    };
    addTail(-0.04, 0.58, 0.105, -0.5);
    addTail(0.07, 0.44, 0.090, 0.85);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(sw, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();

  // =========================================================================
  // 8. BÁT HƯƠNG CŨ DƯỚI GỐC (đặt gọn trong khe rễ góc 1,24 rad — không bị rễ che!)
  // =========================================================================
  const bowlGeo = (() => {
    const parts = [];
    const ba = 1.24;
    const br = 1.18;
    const bx = Math.cos(ba) * br;
    const bz = Math.sin(ba) * br;

    const prof = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.112, 0.028),
      new THREE.Vector2(0.138, 0.086),
      new THREE.Vector2(0.130, 0.144),
      new THREE.Vector2(0.142, 0.180),
      new THREE.Vector2(0.135, 0.194),
      new THREE.Vector2(0.114, 0.192),
      new THREE.Vector2(0.106, 0.152),
    ];
    const body = new THREE.LatheGeometry(prof, 14);
    body.rotateZ(0.03);
    body.translate(bx, -0.008, bz);
    const bc = new Float32Array(body.attributes.position.count * 3);
    for (let i = 0; i < body.attributes.position.count; i++) {
      const y = body.attributes.position.getY(i);
      const moss = smoothstep(0.09, -0.005, y);
      bc[i * 3] = lerp(0.46, 0.25, moss);
      bc[i * 3 + 1] = lerp(0.48, 0.31, moss);
      bc[i * 3 + 2] = lerp(0.40, 0.22, moss);
    }
    body.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    parts.push(body);

    const ash = new THREE.CylinderGeometry(0.106, 0.100, 0.036, 10);
    ash.rotateZ(0.03);
    ash.translate(bx, 0.144, bz);
    const ac = new Float32Array(ash.attributes.position.count * 3);
    for (let i = 0; i < ash.attributes.position.count; i++) {
      ac[i * 3] = 0.32;
      ac[i * 3 + 1] = 0.31;
      ac[i * 3 + 2] = 0.29;
    }
    ash.setAttribute('color', new THREE.BufferAttribute(ac, 3));
    parts.push(ash);

    const sticks = [
      { ox: -0.022, oz: 0.014, rx: 0.09, rz: -0.14, h: 0.20 },
      { ox: 0.016, oz: -0.018, rx: -0.12, rz: 0.08, h: 0.16 },
      { ox: 0.004, oz: 0.026, rx: 0.05, rz: 0.16, h: 0.22 },
    ];
    for (const st of sticks) {
      const sg = new THREE.CylinderGeometry(0.0036, 0.0044, st.h, 4);
      sg.translate(0, st.h * 0.5, 0);
      sg.rotateX(st.rx);
      sg.rotateZ(st.rz);
      sg.translate(bx + st.ox, 0.152, bz + st.oz);
      const sc = new Float32Array(sg.attributes.position.count * 3);
      for (let i = 0; i < sg.attributes.position.count; i++) {
        const isTop = sg.attributes.position.getY(i) > 0.152 + st.h * 0.7;
        sc[i * 3] = isTop ? 0.30 : 0.42;
        sc[i * 3 + 1] = isTop ? 0.29 : 0.20;
        sc[i * 3 + 2] = isTop ? 0.27 : 0.17;
      }
      sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
      parts.push(sg);
    }

    return gopGeos(parts, false);
  })();

  // =========================================================================
  // LẮP RÁP 5 MESH (ĐÚNG ≤ 5 LẦN VẼ!)
  // =========================================================================
  const gWood = gopGeos(woodParts, false);
  const mWood = new THREE.Mesh(gWood, layVatLieuVoDa());
  mWood.name = 'ThanReCanh';
  mWood.castShadow = true;
  mWood.receiveShadow = true;
  group.add(mWood);

  const gAerial = gopGeos(aerialParts, true);
  const aerialMatSet = taoVatLieuRePhu(sharedTime);
  const mAerial = new THREE.Mesh(gAerial, aerialMatSet.mat);
  mAerial.name = 'RePhuManh';
  mAerial.castShadow = true;
  mAerial.receiveShadow = true;
  mAerial.customDepthMaterial = aerialMatSet.depthMat;
  group.add(mAerial);

  const leafMatSet = taoVatLieuLaDa(sharedTime);
  const instLeaves = new THREE.InstancedMesh(leafGeo, leafMatSet.mat, leafMatrices.length);
  instLeaves.name = 'TanLaDa';
  for (let i = 0; i < leafMatrices.length; i++) {
    instLeaves.setMatrixAt(i, leafMatrices[i]);
    instLeaves.setColorAt(i, leafColors[i]);
  }
  instLeaves.instanceMatrix.needsUpdate = true;
  if (instLeaves.instanceColor) instLeaves.instanceColor.needsUpdate = true;
  instLeaves.castShadow = true;
  instLeaves.receiveShadow = true;
  group.add(instLeaves);

  const mCloth = new THREE.Mesh(clothGeo, taoVatLieuVaiDo(sharedTime));
  mCloth.name = 'VaiDoBacMau';
  mCloth.castShadow = true;
  mCloth.receiveShadow = true;
  group.add(mCloth);

  const mBowl = new THREE.Mesh(bowlGeo, layVatLieuBatHuong());
  mBowl.name = 'BatHuongCu';
  mBowl.castShadow = true;
  mBowl.receiveShadow = true;
  group.add(mBowl);

  group.userData.capNhat = (giay) => {
    sharedTime.value = Number(giay) || 0;
  };

  return group;
}
