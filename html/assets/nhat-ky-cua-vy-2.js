(function(){
'use strict';
const $ = id => document.getElementById(id);
if (typeof BABYLON === 'undefined') { $('err').hidden = false; $('intro').hidden = true; return; }

const canvas = $('c');
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0,0,0,1);
scene.collisionsEnabled = true;
scene.doNotHandleCursors = true;

const V3 = (x,y,z) => new BABYLON.Vector3(x,y,z);
const C3 = (r,g,b) => new BABYLON.Color3(r,g,b);
const MB = BABYLON.MeshBuilder;

function mat(name, r, g, b, opt){
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = C3(r,g,b);
  m.specularColor = C3(0.04,0.04,0.04);
  if (opt) Object.assign(m, opt);
  return m;
}
function box(name, w, h, d, x, y, z, m, collide){
  const b = MB.CreateBox(name, {width:w, height:h, depth:d}, scene);
  b.position.set(x,y,z); b.material = m; b.checkCollisions = !!collide;
  return b;
}
function cyl(name, h, dia, x, y, z, m){
  const c = MB.CreateCylinder(name, {height:h, diameter:dia, tessellation:20}, scene);
  c.position.set(x,y,z); c.material = m;
  return c;
}
function tag(mesh, id, label){ mesh.metadata = {id:id, label:label}; return mesh; }
function deco(m){ m.isPickable = false; return m; }
/* Build several boxes under one parent: rows are [name, w,h,d, x,y,z, material] */
function parts(parent, rows, id, label){
  return rows.map(d => {
    const m = box(d[0], d[1],d[2],d[3], 0,0,0, d[7], false);
    m.parent = parent; m.position.set(d[4],d[5],d[6]);
    if (id) tag(m, id, label); else m.isPickable = false;
    return m;
  });
}

/* ---------- Camera ---------- */
const cam = new BABYLON.UniversalCamera('cam', V3(-1.5,1.6,-1.2), scene);
cam.setTarget(V3(1.0,1.3,0.3));
cam.minZ = 0.05; cam.fov = 1.05; cam.inertia = 0.6; cam.angularSensibility = 2000;
cam.inputs.removeByType('FreeCameraKeyboardMoveInput');
cam.checkCollisions = true; cam.ellipsoid = V3(0.3,0.8,0.3);

/* ---------- Lights: cold fluorescent tube ---------- */
const TOUCH = window.matchMedia && matchMedia('(hover:none) and (pointer:coarse)').matches;
if (TOUCH) scene.imageProcessingConfiguration.exposure = 1.3;
const hemi = new BABYLON.HemisphericLight('hemi', V3(0,1,0), scene);
hemi.intensity = 0.42; hemi.diffuse = C3(0.9,0.96,1); hemi.groundColor = C3(0.12,0.14,0.15);
const tubeLight = new BABYLON.PointLight('tubeLight', V3(0,2.7,0), scene);
tubeLight.diffuse = C3(0.86,0.95,1); tubeLight.intensity = 0.85; tubeLight.range = 14;
const boxGlow = new BABYLON.PointLight('boxGlow', V3(2.6,1.6,-0.4), scene);
boxGlow.diffuse = C3(0.7,0.85,1); boxGlow.intensity = 0.22; boxGlow.range = 3;

hemi.diffuse = C3(1,0.95,0.86); hemi.groundColor = C3(0.16,0.13,0.1); hemi.intensity = 0.4;
tubeLight.diffuse = C3(1,0.94,0.82);
boxGlow.position.set(-0.95,1.12,-2.15); boxGlow.diffuse = C3(1,0.78,0.48); boxGlow.intensity = 0.75; boxGlow.range = 2.4;

/* ---------- Materials ---------- */
const mWall = mat('wall', 0.6,0.58,0.52);
const mFloor = mat('floor', 0.3,0.24,0.18);
const mCeil = mat('ceil', 0.55,0.54,0.5, {emissiveColor: C3(0.28,0.27,0.24)});
const mSteel = mat('steel', 0.42,0.45,0.46, {specularColor: C3(0.45,0.47,0.5), specularPower: 48});
const mDark = mat('dark', 0.07,0.08,0.09);
const mDoor = mat('door', 0.36,0.26,0.17, {specularColor: C3(0.15,0.12,0.1), specularPower: 30});
const mCab = mat('cab', 0.36,0.42,0.38, {specularColor: C3(0.25,0.25,0.25), specularPower: 30});
const mPaper = mat('paper', 0.9,0.87,0.78);
const mWood = mat('wood', 0.5,0.34,0.2);
const mWoodD = mat('woodD', 0.3,0.19,0.1);
const mBrass = mat('brass', 0.85,0.68,0.25, {specularColor: C3(0.8,0.7,0.35), specularPower: 50, emissiveColor: C3(0.2,0.15,0.03)});
const mCork = mat('cork', 0.62,0.46,0.3);
const mLeather = mat('leather', 0.2,0.12,0.09, {specularColor: C3(0.2,0.16,0.12), specularPower: 20});
const mMug = mat('mug', 0.86,0.86,0.82, {specularColor: C3(0.5,0.5,0.5), specularPower: 60});
const mTube = mat('tube', 1,1,1, {emissiveColor: C3(1,0.96,0.86), disableLighting: true});
const mExit = mat('exit', 1,1,1, {emissiveColor: C3(1,1,0.95), disableLighting: true});
const mLed = mat('led', 0.2,0,0, {emissiveColor: C3(1,0.1,0.1), disableLighting: true});
const mLens = mat('lens', 0.04,0.06,0.08, {specularColor: C3(0.9,0.9,0.9), specularPower: 90});
const BOOK = [[0.45,0.2,0.16],[0.2,0.3,0.36],[0.25,0.33,0.22],[0.5,0.4,0.22],[0.3,0.2,0.3],[0.62,0.56,0.44],[0.16,0.18,0.22]]
  .map((c, i) => mat('book'+i, c[0],c[1],c[2]));

/* ---------- Textures ---------- */
function canvasTex(name, w, h, draw){
  const t = new BABYLON.DynamicTexture(name, {width:w, height:h}, scene, true);
  draw(t.getContext(), w, h); t.update(); return t;
}
function speckle(g, w, h, n, a){
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random()*a) + ')';
    g.fillRect(Math.random()*w, Math.random()*h, 1 + Math.random()*2, 1 + Math.random()*2);
  }
}
function texMat(name, tex, opt){
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseTexture = tex; m.specularColor = C3(0,0,0);
  if (opt) Object.assign(m, opt);
  return m;
}
/* Seeded random so the torn photo and the sheet of digits are the same on every load */
function rng(seed){ let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/* ---------- Room: 6 x 5 x 3 m ---------- */
box('floor', 6.4,0.2,5.4, 0,-0.1,0, mFloor, false);
box('ceil', 6.4,0.2,5.4, 0,3.1,0, mCeil, false);
box('wallN', 6.4,3,0.2, 0,1.5,2.6, mWall, true);
box('wallS', 6.4,3,0.2, 0,1.5,-2.6, mWall, true);
box('wallE', 0.2,3,5.4, 3.1,1.5,0, mWall, true);
box('wallW', 0.2,3,5.4, -3.1,1.5,0, mWall, true);
/* Office walls: yellowed plaster above a dark wooden wainscot */
const wallTex = canvasTex('wallTex', 1024, 512, (g, w, h) => {
  g.fillStyle = '#b9b19c'; g.fillRect(0,0,w,h);
  speckle(g, w, h, 9000, 0.05);
  for (let i = 0; i < 10; i++) {
    const x = Math.random()*w, y0 = Math.random()*h*0.3, len = 40 + Math.random()*120;
    const gr = g.createLinearGradient(0,y0,0,y0+len);
    gr.addColorStop(0,'rgba(70,55,30,.08)'); gr.addColorStop(1,'rgba(70,55,30,0)');
    g.fillStyle = gr; g.fillRect(x,y0,3 + Math.random()*9,len);
  }
  const y0 = h*0.66;
  g.fillStyle = '#4a3220'; g.fillRect(0,y0,w,h - y0);
  for (let x = 0; x < w; x += 128) {
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x,y0,3,h - y0);
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; g.strokeRect(x + 18, y0 + 26, 92, h - y0 - 52);
    g.strokeStyle = 'rgba(255,220,170,.08)'; g.lineWidth = 2; g.strokeRect(x + 21, y0 + 29, 92, h - y0 - 52);
  }
  for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(20,10,0,' + (0.04 + Math.random()*0.1) + ')'; g.lineWidth = 1;
    const y = y0 + Math.random()*(h - y0); g.beginPath(); g.moveTo(0,y); g.lineTo(w,y + Math.random()*4 - 2); g.stroke(); }
  g.fillStyle = '#2f1f13'; g.fillRect(0,y0 - 6,w,10);
});
const mWallT = texMat('wallT', wallTex, {specularColor: C3(0.04,0.04,0.04)});
[[6,0,2.497,0],[6,0,-2.497,Math.PI],[5,2.997,0,Math.PI/2],[5,-2.997,0,-Math.PI/2]].forEach((d, i) => {
  const p = deco(MB.CreatePlane('wallSkin'+i, {width:d[0], height:3}, scene));
  p.position.set(d[1],1.5,d[2]); p.rotation.y = d[3]; p.material = mWallT; p.receiveShadows = true;
});
/* Wooden floorboards */
const floorTex = canvasTex('floorTex', 512, 512, (g, w, h) => {
  g.fillStyle = '#6b4a2e'; g.fillRect(0,0,w,h);
  for (let r = 0; r < 8; r++) {
    const y = r * 64, off = (r % 2) * 150 + r * 37;
    for (let x = -off % 256; x < w; x += 256) {
      const v = Math.floor(Math.random()*26) - 13;
      g.fillStyle = 'rgb(' + (107+v) + ',' + (74+v) + ',' + (46+v) + ')'; g.fillRect(x,y,256,64);
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x,y,2,64);
    }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0,y,w,2);
    for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(30,15,0,' + (0.05 + Math.random()*0.14) + ')'; g.lineWidth = 1;
      const yy = y + 3 + Math.random()*58; g.beginPath(); g.moveTo(0,yy); g.bezierCurveTo(w*0.3,yy + Math.random()*5 - 2, w*0.6,yy + Math.random()*5 - 2, w,yy); g.stroke(); }
  }
  speckle(g, w, h, 2600, 0.06);
});
floorTex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE; floorTex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
floorTex.uScale = 3; floorTex.vScale = 2.5;
const mFloorT = texMat('floorT', floorTex, {specularColor: C3(0.3,0.26,0.2), specularPower: 70});
const floorSkin = deco(MB.CreatePlane('floorSkin', {width:6, height:5}, scene));
floorSkin.rotation.x = Math.PI/2; floorSkin.position.y = 0.002; floorSkin.material = mFloorT; floorSkin.receiveShadows = true;
[[4.1,0.12,0.025, -0.95,0.06,2.485],[0.9,0.12,0.025, 2.55,0.06,2.485],[6,0.12,0.025, 0,0.06,-2.485],[0.025,0.12,5, 2.985,0.06,0],[0.025,0.12,5, -2.985,0.06,0]]
  .forEach((d, i) => deco(box('skirt'+i, d[0],d[1],d[2], d[3],d[4],d[5], mWoodD, false)));
/* Ceiling tube */
deco(box('tubeBase', 1.3,0.05,0.2, 0,2.975,0, mSteel, false));
deco(box('tube', 1.2,0.035,0.06, 0,2.94,0, mTube, false));
[-0.62,0.62].forEach((x, i) => deco(box('tubeCap'+i, 0.05,0.06,0.08, x,2.94,0, mSteel, false)));

/* ---------- Door (north wall) with a code pad ---------- */
const hinge = new BABYLON.TransformNode('hinge', scene);
hinge.position.set(2.075,0,2.44);
const door = box('door', 0.95,2.1,0.08, 0,0,0, mDoor, true);
door.parent = hinge; door.position.set(-0.475,1.05,0);
tag(door, 'door', 'Cửa');
const exitGlow = box('exit', 0.95,2.1,0.01, 1.6,1.05,2.492, mExit, false);
exitGlow.isPickable = false; exitGlow.setEnabled(false);
[[0.06,2.16,0.07, 1.095,1.08,2.465],[0.06,2.16,0.07, 2.105,1.08,2.465],[1.07,0.06,0.07, 1.6,2.13,2.465]]
  .forEach((d, i) => deco(box('doorFrame'+i, d[0],d[1],d[2], d[3],d[4],d[5], mWoodD, false)));
parts(door, [['doorPlate',0.07,0.2,0.02, -0.37,-0.05,-0.045, mBrass], ['doorLever',0.13,0.025,0.02, -0.32,0,-0.065, mBrass],
             ['doorPanelA',0.7,0.75,0.012, 0,0.5,-0.042, mWoodD], ['doorPanelB',0.7,0.85,0.012, 0,-0.45,-0.042, mWoodD]], 'door', 'Cửa');
tag(box('pad', 0.15,0.22,0.035, 0.9,1.3,2.48, mSteel, false), 'pad', 'Bảng mã');
tag(box('padScreen', 0.11,0.035,0.004, 0.9,1.375,2.461, mat('padScr', 0.02,0.07,0.04, {emissiveColor: C3(0.05,0.3,0.14)}), false), 'pad', 'Bảng mã');
for (let i = 0; i < 12; i++) tag(box('padKey'+i, 0.026,0.026,0.006, 0.865 + (i % 3)*0.035,1.325 - Math.floor(i / 3)*0.035,2.46, mDark, false), 'pad', 'Bảng mã');
const padLed = deco(MB.CreateSphere('padLed', {diameter:0.012}, scene));
padLed.position.set(0.955,1.4,2.46); padLed.material = mLed;

/* ---------- The torn photo: tear it up, lose a few chips, then slip the sheet of digits behind ---------- */
const PW = 400, PH = 300, CODE = '31012022';
/* The photo of Giang and Vỹ at the beach (pre-cropped to 4:3) */
const PHOTO_URL = '/assets/nhat-ky-cua-vy-anh-bien.jpg';
const tr = rng(20220131);

/* Step 1: tear the photo into eight pieces.
   A tear wanders between two exact end points: a gentle bow, a slow drift and a fine zigzag.
   along = 0 for a tear running left to right (it wobbles up and down), 1 for one running top to bottom. */
function tear(a, b, along){
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), bow = (tr() - 0.5) * 18;
  const out = [a];
  let t = 0, drift = 0;
  for (;;) {
    t += (6 + tr() * 8) / len;
    if (t > 1 - 5 / len) break;
    drift = drift * 0.8 + (tr() - 0.5) * 8;
    const env = Math.min(1, Math.sin(Math.PI * t) * 2.5);
    const off = bow * Math.sin(Math.PI * t) + (drift + (tr() - 0.5) * 4) * env;
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    out.push(along ? [x + off, y] : [x, y + off]);
  }
  out.push(b);
  return out;
}
/* y of a left-to-right tear at x, and the stretch of it between x0 and x1 */
function atX(line, x){
  for (let i = 1; i < line.length; i++) if (line[i][0] >= x) {
    const p = line[i-1], q = line[i], k = (x - p[0]) / ((q[0] - p[0]) || 1);
    return p[1] + (q[1] - p[1]) * k;
  }
  return line[line.length - 1][1];
}
const span = (line, x0, x1) => [[x0, atX(line, x0)]].concat(line.filter(p => p[0] > x0 + 0.5 && p[0] < x1 - 0.5), [[x1, atX(line, x1)]]);
const jit = n => (tr() - 0.5) * n;
/* Two long tears across split the photo into three strips; each strip is then torn across at different places */
const HLINES = [
  [[0,0],[PW,0]],
  tear([0, 96 + jit(16)], [PW, 112 + jit(16)], 0),
  tear([0, 204 + jit(16)], [PW, 188 + jit(16)], 0),
  [[0,PH],[PW,PH]]
];
const VCUTS = [                                   /* [x where it starts, x where it ends] in each strip */
  [[150 + jit(14), 132 + jit(14)], [282 + jit(14), 300 + jit(14)]],
  [[204 + jit(14), 226 + jit(14)]],
  [[112 + jit(14), 128 + jit(14)], [264 + jit(14), 278 + jit(14)]]
];
const TEARS = [HLINES[1], HLINES[2]];             /* the inner tears, where chips can go missing */
const PIECES = [];
VCUTS.forEach((cuts, b) => {
  const top = HLINES[b], bot = HLINES[b+1];
  const sides = [[0,0]].concat(cuts, [[PW,PW]]).map(v => {
    const a = [v[0], atX(top, v[0])], c = [v[1], atX(bot, v[1])];
    if (v[0] === 0 || v[0] === PW) return [a, c];
    const line = tear(a, c, 1); TEARS.push(line); return line;
  });
  for (let i = 0; i < sides.length - 1; i++) {
    const L = sides[i], R = sides[i+1];
    const poly = span(top, L[0][0], R[0][0]).concat(R.slice(1), span(bot, L[L.length-1][0], R[R.length-1][0]).reverse().slice(1), L.slice().reverse().slice(1, -1));
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    PIECES.push({poly: poly, bx: Math.min.apply(null, xs), by: Math.min.apply(null, ys), bw: Math.max.apply(null, xs) - Math.min.apply(null, xs), bh: Math.max.apply(null, ys) - Math.min.apply(null, ys)});
  }
});

/* Step 2: chips of paper lost along the tears. They land wherever the tears happen to run;
   each sits over one cell of the 20 x 12 digit grid (cell 20 x 25 px) so that it bares exactly one digit. */
function distTo(line, x, y){
  let best = 1e9;
  for (let i = 1; i < line.length; i++) {
    const p = line[i-1], q = line[i], dx = q[0] - p[0], dy = q[1] - p[1];
    const k = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx*dx + dy*dy || 1)));
    best = Math.min(best, Math.hypot(p[0] + dx*k - x, p[1] + dy*k - y));
  }
  return best;
}
const HOLES = (function(){
  const cand = [];
  for (let row = 1; row < 11; row++) for (let col = 1; col < 19; col++) {
    const x = col*20 + 10, y = row*25 + 12.5;
    TEARS.forEach((line, li) => { if (distTo(line, x, y) < 4) cand.push({col: col, row: row, x: x, y: y, line: li, across: li < 2}); });
  }
  const r = rng(3101);
  for (let tries = 0; tries < 500; tries++) {
    const pool = cand.slice(), pick = [], used = {};
    while (pool.length && pick.length < CODE.length) {
      const c = pool.splice(Math.floor(r() * pool.length), 1)[0];
      if ((used[c.line] || 0) >= 2) continue;                                     /* spread them over the tears */
      if (pick.some(p => Math.hypot(p.x - c.x, p.y - c.y) < 52)) continue;
      pick.push(c); used[c.line] = (used[c.line] || 0) + 1;
    }
    if (pick.length === CODE.length) {
      pick.sort((a, b) => a.row - b.row || a.col - b.col);                        /* read top to bottom */
      /* two digits on one row: drop the later one a little so it reads as lower */
      pick.forEach((h, i) => { h.dy = (i && pick[i-1].row === h.row) ? 7 : 0; });
      return pick;
    }
  }
  throw new Error('no room for the holes');
})();
/* Ragged chip outlines: stretched along the tear they sit on, bitten deeper on one side, jagged at the edge.
   Clamped so the digit underneath always shows whole and its neighbours (20 px across, 25 px down) stay hidden. */
const HOLE_POLY = HOLES.map(h => {
  const n = 20 + Math.floor(tr() * 6), rx = h.across ? 13 : 10, ry = h.across ? 10.5 : 15.5, phi = tr() * Math.PI * 2;
  let lo = []; for (let i = 0; i < n; i++) lo.push(tr());
  for (let s = 0; s < 2; s++) lo = lo.map((v, i) => (v * 2 + lo[(i + 1) % n] + lo[(i + n - 1) % n]) / 4);
  return lo.map((v, i) => {
    const a = (i + jit(0.6)) / n * Math.PI * 2;
    const k = (0.72 + v * 0.6) * (1 + 0.28 * Math.cos(a - phi)) * (1 + jit(0.3));
    let x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    const inside = Math.max(Math.abs(x) / 7.5, Math.abs(y) / 9);
    if (inside < 1) { x /= inside; y /= inside; }
    x = Math.max(-14, Math.min(14, x)); y = Math.max(-17.5, Math.min(17 - h.dy, y));
    return [h.x + x, h.y + h.dy + y];
  });
});

/* Step 3: the sheet behind. Random digits, except the eight cells the holes bare, which spell the code */
const GRID = [], DY = [];   /* DY: how far a digit sits below its row */
(function(){
  const r = rng(612);
  for (let y = 0; y < 12; y++) { GRID.push([]); for (let x = 0; x < 20; x++) GRID[y].push(Math.floor(r() * 10)); }
  for (let y = 0; y < 12; y++) DY.push(new Array(20).fill(0));
  HOLES.forEach((h, i) => { GRID[h.row][h.col] = Number(CODE[i]); DY[h.row][h.col] = h.dy; });
})();
const pathD = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
function polyPath(g, pts, k){ g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * k, p[1] * k)); g.closePath(); }
function drawSheet(g, k){
  g.fillStyle = '#ece4cc'; g.fillRect(0,0,PW*k,PH*k);
  g.fillStyle = '#1f2a44'; g.font = 'bold ' + (17*k) + 'px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  GRID.forEach((row, y) => row.forEach((d, x) => g.fillText(String(d), (x*20 + 10)*k, (y*25 + 13.5 + DY[y][x])*k)));
}
const photoImg = new Image();
let photoReady = false;
/* Draw the whole photo, cropped to 4:3 like object-fit: cover */
function drawPhoto(g, k){
  const iw = photoImg.naturalWidth || 800, ih = photoImg.naturalHeight || 600, s = Math.min(iw / PW, ih / PH);
  g.drawImage(photoImg, (iw - PW*s) / 2, (ih - PH*s) / 2, PW*s, PH*s, 0, 0, PW*k, PH*k);
}
/* Paint one piece (or all placed pieces) of the photo, with the holes punched out */
function drawPieces(g, k, list, ox, oy){
  list.forEach(i => {
    g.save(); g.translate(-ox*k, -oy*k); polyPath(g, PIECES[i].poly, k); g.clip();
    if (photoReady) drawPhoto(g, k); else { g.fillStyle = '#a0607a'; g.fillRect(0,0,PW*k,PH*k); }
    g.restore();
    g.save(); g.translate(-ox*k, -oy*k); g.strokeStyle = 'rgba(255,250,235,.85)'; g.lineWidth = 1.6*k; polyPath(g, PIECES[i].poly, k); g.stroke(); g.restore();
  });
  g.save(); g.translate(-ox*k, -oy*k); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  HOLE_POLY.forEach(h => { polyPath(g, h, k); g.fill(); });
  g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(255,250,235,.8)'; g.lineWidth = 2.4*k;
  HOLE_POLY.forEach(h => { polyPath(g, h, k); g.stroke(); });
  g.restore();
}

/* ---------- Evidence board (north wall): everything points at Ngài J ---------- */
const boardTex = canvasTex('boardTex', 2048, 1024, (g, w, h) => {
  const r = rng(77);
  g.fillStyle = '#a57a4c'; g.fillRect(0,0,w,h);
  for (let i = 0; i < 26000; i++) { const v = r() < 0.5 ? 40 : 220; g.fillStyle = 'rgba(' + v + ',' + (v*0.8) + ',' + (v*0.55) + ',' + (r()*0.16) + ')'; g.fillRect(r()*w, r()*h, 1 + r()*3, 1 + r()*3); }
  const pins = [];
  const paper = (x, y, pw, ph, rot, col, draw) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
    g.fillStyle = col; g.fillRect(-pw/2, -ph/2, pw, ph); g.shadowColor = 'transparent';
    draw(pw, ph); g.restore();
    pins.push([x - Math.sin(rot) * (-ph/2 + 14), y + Math.cos(rot) * (-ph/2 + 14)]);
  };
  const lines = (x, y, n, wd, gap) => { g.fillStyle = 'rgba(40,36,30,.55)'; for (let i = 0; i < n; i++) g.fillRect(x, y + i*gap, wd * (0.6 + r()*0.4), 5); };
  const scene2 = (pw, ph, kind) => {
    /* a murky crime-scene snapshot */
    const gr = g.createLinearGradient(0,-ph/2,0,ph/2); gr.addColorStop(0, ['#3a4650','#4a3f38','#2f3a36','#453a4a'][kind % 4]); gr.addColorStop(1,'#15181b');
    g.fillStyle = gr; g.fillRect(-pw/2 + 12, -ph/2 + 12, pw - 24, ph - 62);
    g.fillStyle = 'rgba(0,0,0,.55)';
    if (kind % 3 === 0) { g.fillRect(-pw/2 + 30, -10, pw*0.3, ph*0.3); g.fillRect(10, -40, pw*0.25, ph*0.42); }
    else if (kind % 3 === 1) { g.beginPath(); g.moveTo(-pw/2 + 12, 30); g.lineTo(0,-30); g.lineTo(pw/2 - 12, 20); g.lineTo(pw/2 - 12, ph/2 - 50); g.lineTo(-pw/2 + 12, ph/2 - 50); g.fill(); }
    else { for (let i = 0; i < 4; i++) g.fillRect(-pw/2 + 24 + i*((pw - 48)/4), -ph/2 + 30 + (i % 2)*18, (pw - 48)/4 - 8, ph - 100); }
    g.strokeStyle = 'rgba(240,240,230,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(r()*40 - 20, 20, 34, 14, r(), 0, Math.PI*2); g.stroke();
    g.fillStyle = '#f2ead6'; g.fillRect(-14, 8, 24, 30); g.fillStyle = '#222'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText(String(1 + kind), -2, 31);
  };
  const cap = (txt, ph, size) => { g.fillStyle = '#2a2520'; g.font = (size || 26) + 'px "Courier New", monospace'; g.textAlign = 'center'; g.fillText(txt, 0, ph/2 - 18); };
  const CASES = [['VỤ 01 · BẾN CẢNG',230,210,-0.06],['VỤ 02 · KHO SỐ 9',560,160,0.05],['VỤ 03 · NHÀ GA',1500,170,-0.04],['VỤ 04 · KHÁCH SẠN',1830,230,0.07],
                 ['VỤ 05 · CẦU SẮT',200,760,0.05],['VỤ 06 · NGÂN HÀNG',1840,780,-0.05],['VỤ 07 · BẾN XE',1480,820,0.04]];
  CASES.forEach((c, i) => paper(c[1], c[2], 300, 270, c[3], '#f1ebdc', (pw, ph) => { scene2(pw, ph, i); cap(c[0], ph, 25); }));
  /* victims: faces crossed out */
  [[520,520],[700,560],[1330,520],[1150,820],[870,830]].forEach((p, i) => paper(p[0], p[1], 150, 190, (r() - 0.5) * 0.16, '#efe7d4', (pw, ph) => {
    g.fillStyle = '#c9c0ab'; g.fillRect(-pw/2 + 10, -ph/2 + 10, pw - 20, ph - 48);
    g.fillStyle = '#4b4a48'; g.beginPath(); g.arc(0, -22, 30, 0, Math.PI*2); g.fill(); g.beginPath(); g.ellipse(0, 52, 54, 40, 0, Math.PI, 0); g.fill();
    g.strokeStyle = '#b3261d'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-46,-66); g.lineTo(46,50); g.moveTo(46,-66); g.lineTo(-46,50); g.stroke();
    g.fillStyle = '#111'; g.fillRect(-48, ph/2 - 30, 96, 14);
  }));
  /* newspaper cuttings */
  [[880,170,'KẺ GIẤU MẶT','LẠI RA TAY',0.03],[1190,240,'CẢNH SÁT','VẪN BÓ TAY',-0.05],[520,860,'BẢY VỤ ÁN','MỘT CÁI TÊN',0.04]].forEach(n => paper(n[0], n[1], 280, 190, n[4], '#ddd6c2', (pw, ph) => {
    g.fillStyle = '#1d1b18'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.fillText(n[2], 0, -42); g.fillText(n[3], 0, -4);
    lines(-pw/2 + 20, 22, 5, pw - 40, 13);
  }));
  /* little maps with crosses */
  [[330,480],[1700,500]].forEach((m, k) => paper(m[0], m[1], 250, 210, k ? 0.06 : -0.07, '#d9dcc6', (pw, ph) => {
    g.strokeStyle = 'rgba(70,90,80,.7)'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-pw/2 + 8, -ph/2 + 20 + i*40 + r()*14); g.lineTo(pw/2 - 8, -ph/2 + 16 + i*40 + r()*20); g.stroke(); g.beginPath(); g.moveTo(-pw/2 + 26 + i*46, -ph/2 + 8); g.lineTo(-pw/2 + 16 + i*50, ph/2 - 8); g.stroke(); }
    g.strokeStyle = '#b3261d'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * (pw - 70), y = (r() - 0.5) * (ph - 70); g.beginPath(); g.moveTo(x-13,y-13); g.lineTo(x+13,y+13); g.moveTo(x+13,y-13); g.lineTo(x-13,y+13); g.stroke(); }
  }));
  /* sticky notes */
  [[1010,640,'J = ?',-0.08,'#f1dc6a'],[700,330,'AI?',0.1,'#f1dc6a'],[1360,300,'TẠI SAO?',-0.05,'#f4c98a']].forEach(s => paper(s[0], s[1], 150, 130, s[3], s[4], () => {
    g.fillStyle = '#3a2f1c'; g.font = 'bold 36px "Comic Sans MS", cursive'; g.textAlign = 'center'; g.fillText(s[2], 0, 14);
  }));
  /* suspect no. 1 in the middle: a face nobody has seen */
  const JX = 1024, JY = 440;
  paper(JX, JY, 330, 430, 0.01, '#f4eedf', (pw, ph) => {
    g.fillStyle = '#b3261d'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('NGHI PHẠM SỐ 1', 0, -ph/2 + 46);
    const gr = g.createRadialGradient(0,-10,10,0,-10,170); gr.addColorStop(0,'#5d5a57'); gr.addColorStop(1,'#1a1a1b');
    g.fillStyle = gr; g.fillRect(-pw/2 + 26, -ph/2 + 64, pw - 52, 270);
    g.save(); g.filter = 'blur(9px)'; g.fillStyle = '#0c0c0d';
    g.beginPath(); g.ellipse(0, -30, 58, 72, 0, 0, Math.PI*2); g.fill();
    g.beginPath(); g.ellipse(0, 150, 130, 100, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(0, -92, 86, 16, 0, 0, Math.PI*2); g.fill(); g.fillRect(-52,-150,104,60);
    g.restore();
    g.fillStyle = 'rgba(240,235,220,.5)'; g.font = 'bold 110px Georgia, serif'; g.fillText('?', 0, 12);
    g.fillStyle = '#1d1b18'; g.font = 'bold 44px "Courier New", monospace'; g.fillText('NGÀI J', 0, ph/2 - 44);
    g.font = '22px "Courier New", monospace'; g.fillText('Mặt: không rõ', 0, ph/2 - 14);
  });
  const jPin = pins.pop();
  g.strokeStyle = '#b3261d'; g.lineWidth = 12; g.beginPath(); g.ellipse(JX, JY, 220, 270, 0.05, 0.2, Math.PI*2 + 0.05); g.stroke();
  /* red thread from every pin to J, and between neighbouring cases */
  g.lineWidth = 4; g.strokeStyle = 'rgba(190,30,26,.95)'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 4; g.shadowOffsetY = 3;
  pins.forEach(p => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(jPin[0], jPin[1]); g.stroke(); });
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(pins[i][0], pins[i][1]); g.lineTo(pins[i+1][0], pins[i+1][1]); g.stroke(); }
  g.shadowColor = 'transparent';
  pins.concat([jPin]).forEach(p => { g.fillStyle = '#7d120e'; g.beginPath(); g.arc(p[0], p[1] + 2, 11, 0, Math.PI*2); g.fill(); g.fillStyle = '#e3382f'; g.beginPath(); g.arc(p[0], p[1], 10, 0, Math.PI*2); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(p[0] - 3, p[1] - 3, 3, 0, Math.PI*2); g.fill(); });
});
[[3.34,0.06,0.05, 0,0.83,0],[3.34,0.06,0.05, 0,-0.83,0],[0.06,1.72,0.05, -1.64,0,0],[0.06,1.72,0.05, 1.64,0,0]]
  .forEach((d, i) => tag(box('boardRim'+i, d[0],d[1],d[2], -1.15+d[3],1.68+d[4],2.47, mWoodD, false), 'board', 'Bảng điều tra'));
tag(box('boardBack', 3.24,1.62,0.03, -1.15,1.68,2.48, mCork, false), 'board', 'Bảng điều tra');
const board = MB.CreatePlane('board', {width:3.22, height:1.61}, scene);
board.position.set(-1.15,1.68,2.462); board.material = texMat('boardM', boardTex, {emissiveColor: C3(0.06,0.06,0.06)}); tag(board, 'board', 'Bảng điều tra');

/* ---------- West wall: city map with crosses, filing cabinets ---------- */
const mapTex = canvasTex('mapTex', 1024, 704, (g, w, h) => {
  const r = rng(31);
  g.fillStyle = '#d5d6bd'; g.fillRect(0,0,w,h);
  g.fillStyle = '#9cb9c2'; g.beginPath(); g.moveTo(0,h*0.62); g.bezierCurveTo(w*0.3,h*0.5, w*0.5,h*0.86, w,h*0.7); g.lineTo(w,h*0.8); g.bezierCurveTo(w*0.5,h*0.98, w*0.3,h*0.62, 0,h*0.74); g.fill();
  g.fillStyle = 'rgba(120,150,110,.5)'; [[150,120,90],[760,170,70],[420,560,60]].forEach(p => { g.beginPath(); g.ellipse(p[0],p[1],p[2],p[2]*0.7,0.3,0,Math.PI*2); g.fill(); });
  g.strokeStyle = 'rgba(90,85,70,.75)';
  for (let i = 0; i < 9; i++) { g.lineWidth = i % 3 ? 3 : 7; g.beginPath(); g.moveTo(0, 40 + i*78 + r()*30); g.bezierCurveTo(w*0.3, 30 + i*78 + r()*60, w*0.6, 30 + i*78 + r()*60, w, 40 + i*78 + r()*40); g.stroke(); }
  for (let i = 0; i < 12; i++) { g.lineWidth = i % 4 ? 3 : 7; g.beginPath(); g.moveTo(30 + i*88 + r()*30, 0); g.bezierCurveTo(30 + i*88 + r()*50, h*0.3, 30 + i*88 + r()*50, h*0.6, 40 + i*88 + r()*40, h); g.stroke(); }
  const X = [[170,250],[330,150],[520,300],[700,210],[840,420],[610,520],[260,470]];
  g.strokeStyle = 'rgba(190,30,26,.9)'; g.lineWidth = 4; g.beginPath(); X.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke();
  g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = '#b3261d';
  X.forEach(p => { g.beginPath(); g.moveTo(p[0]-22,p[1]-22); g.lineTo(p[0]+22,p[1]+22); g.moveTo(p[0]+22,p[1]-22); g.lineTo(p[0]-22,p[1]+22); g.stroke(); });
  g.fillStyle = '#2a2520'; g.font = 'bold 26px "Courier New", monospace';
  X.forEach((p, i) => g.fillText('0' + (i + 1), p[0] + 28, p[1] - 18));
  g.lineWidth = 6; g.strokeStyle = '#b3261d'; g.beginPath(); g.arc(480, 360, 96, 0, Math.PI*2); g.stroke();
  g.fillStyle = '#b3261d'; g.font = 'bold 54px Georgia, serif'; g.fillText('J ?', 440, 380);
  speckle(g, w, h, 5000, 0.05);
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; [w/4, w/2, w*0.75].forEach(x => { g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); }); g.beginPath(); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
});
const map = MB.CreatePlane('map', {width:1.6, height:1.1}, scene);
map.position.set(-2.985,1.75,1.25); map.rotation.y = -Math.PI/2; map.material = texMat('mapM', mapTex, {emissiveColor: C3(0.05,0.05,0.05)}); tag(map, 'map', 'Bản đồ thành phố');
[[-0.8,0.55],[0.8,0.55],[-0.8,-0.55],[0.8,-0.55]].forEach((p, i) => { const s = deco(MB.CreateSphere('mapPin'+i, {diameter:0.03}, scene)); s.position.set(-2.975,1.75 + p[1]*0.94,1.25 + p[0]*0.94); s.material = mLed; });

/* Filing cabinets: two units of drawers that all slide out */
const FC = {x:-2.69, zA:-0.55, zB:-1.07};
box('fcBlock', 0.62,1.36,1.04, FC.x,0.68,-0.81, mCab, true).visibility = 0;
scene.getMeshByName('fcBlock').isPickable = false;
tag(box('fcB', 0.6,1.35,0.5, FC.x,0.675,FC.zB, mCab, false), 'fcab', 'Tủ hồ sơ');
tag(box('fcALow', 0.6,1.0,0.5, FC.x,0.5,FC.zA, mCab, false), 'fcab', 'Tủ hồ sơ');
[['fcASideL',0.6,0.35,0.02, 0,1.175,-0.24], ['fcASideR',0.6,0.35,0.02, 0,1.175,0.24], ['fcABack',0.02,0.35,0.5, -0.29,1.175,0], ['fcATop',0.6,0.02,0.5, 0,1.34,0]]
  .forEach(d => tag(box(d[0], d[1],d[2],d[3], FC.x+d[4],d[5],FC.zA+d[6], mCab, false), 'fcab', 'Tủ hồ sơ'));
function drawerFace(parent, name, x, y, z, id, label){
  parts(parent, [[name+'F', 0.02,0.3,0.46, x,y,z, mCab], [name+'H', 0.025,0.025,0.14, x+0.02,y+0.03,z, mSteel], [name+'L', 0.004,0.05,0.09, x+0.012,y-0.07,z, mPaper]], id, label);
}
/* Seven more drawers (3 in unit A under the top one, 4 in unit B). All of them open; only one holds anything. */
const FCD = [[0.17,FC.zA],[0.5,FC.zA],[0.83,FC.zA],[0.17,FC.zB],[0.5,FC.zB],[0.83,FC.zB],[1.17,FC.zB]].map((d, i) => {
  const n = new BABYLON.TransformNode('fcd'+i, scene);
  n.position.set(FC.x, d[0], d[1]);
  drawerFace(n, 'fcd'+i, 0.305, 0, 0, 'fcd'+i, 'Ngăn tủ');
  parts(n, [['fcd'+i+'B',0.4,0.01,0.42, 0.1,-0.12,0, mSteel], ['fcd'+i+'L',0.4,0.18,0.01, 0.1,-0.03,-0.205, mSteel], ['fcd'+i+'R',0.4,0.18,0.01, 0.1,-0.03,0.205, mSteel], ['fcd'+i+'K',0.01,0.18,0.42, -0.1,-0.03,0, mSteel]], 'fcd'+i, 'Ngăn tủ');
  deco(box('fcd'+i+'Hole', 0.004,0.28,0.44, FC.x+0.303,d[0],d[1], mDark, false));
  return n;
});
const fdraw = new BABYLON.TransformNode('fdraw', scene);
fdraw.position.set(FC.x,1.17,FC.zA);
drawerFace(fdraw, 'fcTop', 0.305, 0, 0, 'fdraw', 'Ngăn tủ');
parts(fdraw, [['fcTrayB',0.56,0.01,0.44, 0.02,-0.14,0, mSteel], ['fcTrayL',0.56,0.2,0.01, 0.02,-0.04,-0.22, mSteel], ['fcTrayR',0.56,0.2,0.01, 0.02,-0.04,0.22, mSteel]], 'fdraw', 'Ngăn tủ');
/* things on top of the cabinets */
deco(box('fcBoxA', 0.36,0.22,0.3, FC.x,1.46,FC.zB, mat('carton', 0.6,0.48,0.32), false));
deco(box('fcBoxLid', 0.38,0.03,0.32, FC.x,1.585,FC.zB, mat('cartonL', 0.52,0.4,0.26), false));

/* ---------- Desk (south wall) ---------- */
tag(box('deskTop', 1.6,0.05,0.75, -0.4,0.76,-2.08, mWood, true), 'desk', 'Bàn làm việc');
[[-1.14,-2.4],[0.34,-2.4],[-1.14,-1.76],[0.34,-1.76]].forEach((p, i) => deco(box('deskLeg'+i, 0.05,0.74,0.05, p[0],0.37,p[1], mWoodD, false)));
[['deskCaseL',0.02,0.3,0.6, -0.25,0,0], ['deskCaseR',0.02,0.3,0.6, 0.25,0,0], ['deskCaseB',0.5,0.02,0.6, 0,-0.14,0], ['deskCaseK',0.5,0.3,0.02, 0,0,-0.29]]
  .forEach(d => tag(box(d[0], d[1],d[2],d[3], 0.05+d[4],0.58+d[5],-2.08+d[6], mWoodD, false), 'desk', 'Bàn làm việc'));
const drawer = new BABYLON.TransformNode('drawer', scene);
drawer.position.set(0.05,0.58,-2.08);
parts(drawer, [['deskDrFront',0.5,0.28,0.02, 0,0.005,0.3, mWoodD], ['deskDrBottom',0.45,0.012,0.56, 0,-0.115,0.01, mWood],
               ['deskDrL',0.012,0.2,0.56, -0.225,-0.02,0.01, mWood], ['deskDrR',0.012,0.2,0.56, 0.225,-0.02,0.01, mWood],
               ['deskDrBack',0.45,0.2,0.012, 0,-0.02,-0.265, mWood], ['deskDrKnob',0.1,0.02,0.02, 0,0.02,0.32, mBrass]], 'drawer', 'Ngăn kéo');
/* lamp, mug, folders, pen */
deco(cyl('lampBase', 0.02, 0.16, -1.0,0.795,-2.3, mDark));
deco(cyl('lampArm', 0.36, 0.018, -1.0,0.97,-2.3, mDark));
const lampHead = deco(MB.CreateCylinder('lampHead', {diameterTop:0.05, diameterBottom:0.16, height:0.1, tessellation:20}, scene));
lampHead.position.set(-0.95,1.15,-2.25); lampHead.rotation.z = 0.5; lampHead.material = mDark;
const lampBulb = deco(MB.CreateSphere('lampBulb', {diameter:0.045}, scene));
lampBulb.position.set(-0.935,1.125,-2.25); lampBulb.material = mat('bulb', 1,0.9,0.6, {emissiveColor: C3(1,0.85,0.55), disableLighting: true});
const mug = MB.CreateCylinder('mug', {height:0.095, diameter:0.08, tessellation:20}, scene);
mug.position.set(0.22,0.833,-2.25); mug.material = mMug; tag(mug, 'mug', 'Cốc cà phê');
const mugCoffee = deco(cyl('mugCoffee', 0.004, 0.068, 0.22,0.879,-2.25, mat('coffee', 0.12,0.07,0.04)));
const mugEar = deco(MB.CreateTorus('mugEar', {diameter:0.05, thickness:0.01, tessellation:14}, scene));
mugEar.position.set(0.265,0.835,-2.25); mugEar.rotation.x = Math.PI/2; mugEar.material = mMug;
[[0.25,0.03],[0.24,-0.02],[0.26,0.05]].forEach((d, i) => { const f = box('deskFolder'+i, 0.24,0.012,0.32, -0.02,0.792 + i*0.013,-2.12, BOOK[[3,5,1][i]], false); f.rotation.y = d[1] * 3; tag(f, 'folders', 'Chồng hồ sơ'); });
const pen = deco(cyl('pen', 0.14, 0.009, -0.3,0.79,-1.86, mDark)); pen.rotation.z = Math.PI/2; pen.rotation.y = 0.5;
/* chair */
[['chairSeat',0.44,0.05,0.42, 0,0.46,0, mLeather], ['chairBack',0.44,0.5,0.05, 0,0.78,0.21, mLeather]].forEach(d => deco(box(d[0], d[1],d[2],d[3], -0.72+d[4],d[5],-1.36+d[6], d[7], false)));
[[-0.2,-0.18],[0.2,-0.18],[-0.2,0.2],[0.2,0.2]].forEach((p, i) => deco(box('chairLeg'+i, 0.035,0.45,0.035, -0.72+p[0],0.225,-1.36+p[1], mWoodD, false)));
/* waste bin with crumpled paper */
const bin = MB.CreateCylinder('bin', {height:0.36, diameterTop:0.3, diameterBottom:0.24, tessellation:22}, scene);
bin.position.set(0.9,0.18,-2.2); bin.material = mat('binM', 0.16,0.17,0.18, {specularColor: C3(0.3,0.3,0.3)}); tag(bin, 'bin', 'Thùng rác');
[[0.86,0.33,-2.22,0.11],[0.95,0.31,-2.16,0.09],[0.9,0.3,-2.27,0.1]].forEach((d, i) => { const s = MB.CreateSphere('binPaper'+i, {diameter:d[3], segments:3}, scene); s.position.set(d[0],d[1],d[2]); s.material = mPaper; s.rotation.set(i,i*2,i*3); tag(s, 'bin', 'Thùng rác'); });

/* victims' portraits above the desk, calendar */
const vicTex = canvasTex('vicTex', 1024, 320, (g, w, h) => {
  g.fillStyle = '#2b241d'; g.fillRect(0,0,w,h);
  for (let i = 0; i < 5; i++) {
    const x = 22 + i * 200;
    g.fillStyle = '#d8d0bc'; g.fillRect(x, 20, 180, 280);
    const gr = g.createLinearGradient(0,30,0,240); gr.addColorStop(0,'#8a8780'); gr.addColorStop(1,'#55534f');
    g.fillStyle = gr; g.fillRect(x + 12, 32, 156, 200);
    g.fillStyle = '#2f2e2c'; g.beginPath(); g.arc(x + 90, 112, 40, 0, Math.PI*2); g.fill(); g.beginPath(); g.ellipse(x + 90, 232, 74, 64, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#1d1b18'; g.font = 'bold 22px "Courier New", monospace'; g.textAlign = 'center'; g.fillText('NẠN NHÂN 0' + (i + 1), x + 90, 262);
    g.fillStyle = '#111'; g.fillRect(x + 34, 274, 112, 12);
  }
});
const victims = MB.CreatePlane('victims', {width:1.6, height:0.5}, scene);
victims.position.set(-0.4,1.72,-2.485); victims.rotation.y = Math.PI; victims.material = texMat('vicM', vicTex, {emissiveColor: C3(0.05,0.05,0.05)}); tag(victims, 'victims', 'Ảnh các nạn nhân');
const DAY = new Date(2026, 10, 4);   /* Day 2: 04/11/2026 */
const calTex = canvasTex('calTex', 256, 352, (g) => {
  g.fillStyle = '#f4f0e4'; g.fillRect(0,0,256,352);
  g.fillStyle = '#b3372f'; g.fillRect(0,0,256,70);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = 'bold 27px Arial, sans-serif';
  g.fillText('Tháng ' + (DAY.getMonth()+1) + ' năm ' + DAY.getFullYear(), 128, 36);
  g.fillStyle = '#1d2226'; g.font = 'bold 170px Arial, sans-serif';
  g.fillText(String(DAY.getDate()), 128, 180);
  g.font = 'bold 36px Arial, sans-serif';
  g.fillText(['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][DAY.getDay()], 128, 304);
});
deco(box('calBack', 0.38,0.52,0.02, 1.45,1.6,-2.49, mPaper, false));
const cal = MB.CreatePlane('cal', {width:0.36, height:0.5}, scene);
cal.position.set(1.45,1.6,-2.475); cal.rotation.y = Math.PI; cal.material = texMat('calM', calTex, {emissiveColor: C3(0.14,0.14,0.14)}); tag(cal, 'cal', 'Tờ lịch');

/* ---------- East wall: the empty picture frame, bookshelf ---------- */
const FR = {x:2.975, y:1.55, z:0.3, w:0.6, h:0.45};
[[FR.w+0.1,0.05, 0,FR.h/2+0.025],[FR.w+0.1,0.05, 0,-FR.h/2-0.025],[0.05,FR.h, -FR.w/2-0.025,0],[0.05,FR.h, FR.w/2+0.025,0]]
  .forEach((d, i) => tag(box('picRim'+i, 0.04,d[1],d[0], FR.x-0.005,FR.y+d[3],FR.z+d[2], mWoodD, false), 'frame', 'Khung ảnh'));
const frameTex = new BABYLON.DynamicTexture('frameTex', {width:800, height:600}, scene, true);
const pic = MB.CreatePlane('pic', {width:FR.w, height:FR.h}, scene);
pic.position.set(FR.x-0.012,FR.y,FR.z); pic.rotation.y = Math.PI/2; pic.material = texMat('picM', frameTex, {emissiveColor: C3(0.1,0.1,0.1)}); tag(pic, 'frame', 'Khung ảnh');
/* faint words scratched into the top of the frame */
const frameWords = MB.CreatePlane('frameWords', {width:0.24, height:0.04}, scene);
frameWords.position.set(FR.x-0.0265,FR.y+FR.h/2+0.025,FR.z); frameWords.rotation.y = Math.PI/2;
const fwTex = new BABYLON.DynamicTexture('fwTex', {width:512, height:84}, scene, true);
(function(){ const g = fwTex.getContext(); g.clearRect(0,0,512,84); g.fillStyle = 'rgba(255,236,205,.3)'; g.font = 'italic 48px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('trên → dưới', 256, 44); fwTex.hasAlpha = true; fwTex.update(); })();
frameWords.material = texMat('fwM', fwTex, {useAlphaFromDiffuseTexture: true, emissiveColor: C3(0.5,0.5,0.5)}); tag(frameWords, 'frame', 'Khung ảnh');
/* bookshelf */
const SH = {x:2.8, z:-1.55, w:1.1, h:1.9, d:0.34};
box('shelfBlock', SH.d+0.04,SH.h,SH.w, SH.x,SH.h/2,SH.z, mWoodD, true).visibility = 0; scene.getMeshByName('shelfBlock').isPickable = false;
[['shelfBack',0.02,SH.h,SH.w, 0.16,SH.h/2,0], ['shelfSideA',SH.d,SH.h,0.03, 0,SH.h/2,-SH.w/2], ['shelfSideB',SH.d,SH.h,0.03, 0,SH.h/2,SH.w/2]]
  .forEach(d => tag(box(d[0], d[1],d[2],d[3], SH.x+d[4],d[5],SH.z+d[6], mWoodD, false), 'shelf', 'Kệ sách'));
(function(){
  const r = rng(9);
  for (let s = 0; s < 5; s++) {
    const y = 0.06 + s * 0.44;
    tag(box('shelfBoard'+s, SH.d,0.025,SH.w, SH.x,y,SH.z, mWoodD, false), 'shelf', 'Kệ sách');
    if (s === 4) break;
    let z = SH.z - SH.w/2 + 0.04;
    while (z < SH.z + SH.w/2 - 0.1) {
      const t = 0.03 + r() * 0.05, hgt = 0.24 + r() * 0.12;
      if (s === 2 && z > SH.z - 0.06 && z < SH.z + 0.02) { z += 0.06; continue; }   /* gap where a scrap of the photo sticks out */
      if (r() < 0.12) { z += 0.05; continue; }
      const b = box('shelfBook'+s+'_'+Math.round(z*100), 0.2 + r()*0.06,hgt,t, SH.x-0.02,y+0.0125+hgt/2,z+t/2, BOOK[Math.floor(r()*BOOK.length)], false);
      b.rotation.x = r() < 0.12 ? 0.12 : 0; tag(b, 'shelf', 'Kệ sách');
      z += t + 0.004;
    }
  }
})();

/* ---------- The eight scraps of the photo and the sheet of digits, lying around the room ---------- */
const K3 = 0.0012;   /* metres per photo pixel */
const pieceTex = PIECES.map((p, i) => new BABYLON.DynamicTexture('pieceTex'+i, {width: Math.ceil(p.bw * 2), height: Math.ceil(p.bh * 2)}, scene, true));
function paintPiece(i){
  const p = PIECES[i], t = pieceTex[i], g = t.getContext();
  g.clearRect(0,0,p.bw*2,p.bh*2); drawPieces(g, 2, [i], p.bx, p.by); t.update();
}
const pieceMesh = PIECES.map((p, i) => {
  const m = MB.CreatePlane('piece'+i, {width: p.bw * K3, height: p.bh * K3, sideOrientation: BABYLON.Mesh.DOUBLESIDE}, scene);
  pieceTex[i].hasAlpha = true;
  m.material = texMat('pieceM'+i, pieceTex[i], {useAlphaFromDiffuseTexture: true, emissiveColor: C3(0.85,0.85,0.85), disableLighting: true, backFaceCulling: false});
  tag(m, 'piece'+i, 'Mảnh ảnh');
  return m;
});
const FLAT = Math.PI/2;
/* 0: on the floor under the frame   1: in the bin   2: on the folders on the desk   3: pinned to the board   4: in the second drawer of the right cabinet   5: between books
   6: on the floor under the chair   7: propped against the carton on the filing cabinet */
pieceMesh[0].position.set(2.5,0.012,0.75); pieceMesh[0].rotation.set(FLAT,0.7,0);
pieceMesh[1].position.set(0.9,0.37,-2.2); pieceMesh[1].rotation.set(1.1,0.6,0.3); pieceMesh[1].metadata = {id:'bin', label:'Thùng rác'};
pieceMesh[2].position.set(0.02,0.826,-2.08); pieceMesh[2].rotation.set(FLAT,0.5,0);
pieceMesh[3].position.set(0.3,1.08,2.445); pieceMesh[3].rotation.set(0,0,-0.12);
pieceMesh[4].parent = FCD[4]; pieceMesh[4].position.set(0.1,-0.112,0.02); pieceMesh[4].rotation.set(FLAT,0.4,0);
[-0.18,-0.1,-0.02,0.14,0.22].forEach((x, i) => { const f = box('fcFile'+i, 0.006,0.2,0.4, x,-0.035,0, BOOK[[5,3,5,1,5][i]], false); f.parent = fdraw; f.rotation.z = (i % 2 ? 0.05 : -0.04); tag(f, 'fdraw', 'Ngăn tủ'); });
pieceMesh[5].position.set(SH.x-0.13,1.1,SH.z-0.02); pieceMesh[5].rotation.set(0,Math.PI/2,0.08);
pieceMesh[6].position.set(-0.66,0.012,-1.3); pieceMesh[6].rotation.set(FLAT,-0.9,0);
pieceMesh[7].position.set(FC.x+0.19,1.47,FC.zB+0.03); pieceMesh[7].rotation.set(0,Math.PI/2,-0.16);
const sheetTex = canvasTex('sheetTex', 800, 600, g => drawSheet(g, 2));
const sheet = MB.CreatePlane('sheet', {width:0.3, height:0.225, sideOrientation: BABYLON.Mesh.DOUBLESIDE}, scene);
sheet.position.set(-0.52,0.789,-2.02); sheet.rotation.set(FLAT,Math.PI + 0.12,0); sheet.material = texMat('sheetM', sheetTex, {emissiveColor: C3(0.8,0.8,0.8), disableLighting: true}); tag(sheet, 'sheet', 'Tờ giấy ghi số');
const pin3 = deco(MB.CreateSphere('pin3', {diameter:0.03}, scene)); pin3.position.set(0.3,1.165,2.435); pin3.material = mLed;
photoImg.onload = () => { photoReady = true; PIECES.forEach((p, i) => paintPiece(i)); paintFrame(); };
photoImg.src = PHOTO_URL;

/* ---------- Finish: surface detail, lighting and post-processing ---------- */
function detail(name, draw){
  const t = canvasTex(name, 256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0,0,w,h); draw(g, w, h); });
  t.anisotropicFilteringLevel = 8; return t;
}
/* Darker towards the border of every face: reads as worn edges and contact shadow */
function edges(g, w, h, a){
  [[0,0,0,h*0.12],[0,h,0,h*0.88],[0,0,w*0.12,0],[w,0,w*0.88,0]].forEach(d => {
    const gr = g.createLinearGradient(d[0],d[1],d[2],d[3]);
    gr.addColorStop(0,'rgba(0,0,0,'+a+')'); gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0,0,w,h);
  });
}
const dWood = detail('dWood', (g, w, h) => {
  for (let i = 0; i < 170; i++) {
    const y = Math.random()*h;
    g.strokeStyle = 'rgba(50,28,10,' + (0.05 + Math.random()*0.22) + ')'; g.lineWidth = 0.5 + Math.random()*2.2;
    g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(w*0.3,y + Math.random()*10 - 5, w*0.65,y + Math.random()*10 - 5, w,y + Math.random()*6 - 3); g.stroke();
  }
  for (let i = 0; i < 3; i++) { const x = Math.random()*w, y = Math.random()*h; g.strokeStyle = 'rgba(40,20,5,.1)'; g.lineWidth = 1.2;
    for (let r = 3; r < 14; r += 3.5) { g.beginPath(); g.ellipse(x,y,r*2.2,r,0,0,Math.PI*2); g.stroke(); } }
  speckle(g, w, h, 1800, 0.06); edges(g, w, h, 0.22);
});
const dMetal = detail('dMetal', (g, w, h) => {
  for (let i = 0; i < 420; i++) { const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.03 + Math.random()*0.08) + ')'; g.fillRect(0, Math.random()*h, w, 0.5 + Math.random()*1.4); }
  for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(0,0,0,' + (0.08 + Math.random()*0.14) + ')'; g.lineWidth = 0.7;
    const x = Math.random()*w, y = Math.random()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x + Math.random()*50 - 25, y + Math.random()*24 - 12); g.stroke(); }
  speckle(g, w, h, 1200, 0.07); edges(g, w, h, 0.18);
});
const dPaint = detail('dPaint', (g, w, h) => {
  speckle(g, w, h, 2600, 0.05);
  for (let i = 0; i < 22; i++) { g.fillStyle = 'rgba(40,36,30,' + (0.12 + Math.random()*0.2) + ')';
    const x = Math.random() < 0.5 ? Math.random()*w : (Math.random() < 0.5 ? Math.random()*10 : w - Math.random()*10), y = Math.random()*h;
    g.beginPath(); g.ellipse(x, y, 1 + Math.random()*4, 1 + Math.random()*2.5, Math.random()*3, 0, Math.PI*2); g.fill(); }
  for (let i = 0; i < 6; i++) { const x = Math.random()*w, y0 = Math.random()*h*0.5, len = 30 + Math.random()*90;
    const gr = g.createLinearGradient(0,y0,0,y0+len); gr.addColorStop(0,'rgba(70,55,35,.14)'); gr.addColorStop(1,'rgba(70,55,35,0)');
    g.fillStyle = gr; g.fillRect(x,y0,2 + Math.random()*5,len); }
  edges(g, w, h, 0.2);
});
const dCloth = detail('dCloth', (g, w, h) => {
  g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1;
  for (let x = 0; x < w; x += 3) { g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); }
  for (let y = 0; y < h; y += 3) { g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = Math.random()*w, y = Math.random()*h; const gr = g.createRadialGradient(x,y,0,x,y,26 + Math.random()*30);
    gr.addColorStop(0,'rgba(0,0,0,.07)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0,0,w,h); }
  speckle(g, w, h, 1500, 0.05);
});
[[dWood, [mWood, mWoodD, mDoor]], [dMetal, [mSteel]], [dPaint, [mCab]], [dCloth, [mLeather]]]
  .forEach(d => d[1].forEach(m => { m.diffuseTexture = d[0]; }));
const mPlastic = mat('plastic', 0.86,0.86,0.82, {specularColor: C3(0.3,0.3,0.3), specularPower: 40});
deco(box('switchPlate', 0.085,0.12,0.012, 0.62,1.25,2.49, mPlastic, false));
deco(box('vent', 0.5,0.02,0.5, -1.9,2.995,-1.1, mSteel, false));
for (let i = 0; i < 6; i++) deco(box('ventSlat'+i, 0.42,0.006,0.03, -1.9,2.983,-1.28 + i*0.072, mDark, false));
try {
  const glow = new BABYLON.GlowLayer('glow', scene); glow.intensity = 0.35;
  pieceMesh.concat([sheet, pic, board, map, victims, cal]).forEach(m => glow.addExcludedMesh(m));
} catch (e) {}
try {
  const sg = new BABYLON.ShadowGenerator(TOUCH ? 1024 : 2048, tubeLight);
  sg.usePoissonSampling = true; sg.setDarkness(0.42);
  const CAST = /^(desk|chair|fc|shelf(?!Block)|bin|lamp|picRim|boardRim|door|mug|pad$)/;
  scene.meshes.forEach(m => { if (CAST.test(m.name)) sg.addShadowCaster(m); });
  const dt = scene.getMeshByName('deskTop'); if (dt) dt.receiveShadows = true;
} catch (e) {}
/* Polished linoleum: a faint blurred reflection of the room (desktop only) */
if (!TOUCH) try {
  const mir = new BABYLON.MirrorTexture('floorMirror', 512, scene, true);
  mir.mirrorPlane = new BABYLON.Plane(0,-1,0,0.002); mir.level = 0.2; mir.adaptiveBlurKernel = 28;
  mir.renderList = scene.meshes.filter(m => m.renderingGroupId !== 1 && !/^(floor|note|strokes|skirt)/.test(m.name));
  mFloorT.reflectionTexture = mir;
} catch (e) {}
try {
  const pipe = new BABYLON.DefaultRenderingPipeline('pipe', true, scene, [cam]);
  pipe.fxaaEnabled = true;
  pipe.bloomEnabled = true; pipe.bloomThreshold = 0.78; pipe.bloomWeight = 0.22; pipe.bloomKernel = 48; pipe.bloomScale = 0.5;
  pipe.imageProcessingEnabled = true;
  const ip = pipe.imageProcessing;
  ip.toneMappingEnabled = true; ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  ip.exposure = TOUCH ? 1.9 : 1.5; ip.contrast = 1.12;
  ip.vignetteEnabled = true; ip.vignetteWeight = 1.8; ip.vignetteStretch = 0.4; ip.vignetteColor = new BABYLON.Color4(0,0,0,0);
  pipe.grainEnabled = true; pipe.grain.intensity = 5; pipe.grain.animated = true;
  if (!TOUCH) { pipe.sharpenEnabled = true; pipe.sharpen.edgeAmount = 0.18; pipe.sharpen.colorAmount = 1; }
} catch (e) {}

/* ---------- State ---------- */
const S = {hasDiary:true, hasSheet:false, sheetIn:false, fcdOpen:[0,0,0,0,0,0,0], got:PIECES.map(() => 0), placed:PIECES.map(() => 0), drawerOpen:false, fdrawOpen:false, solved:false, busy:false};
let modal = true;

/* ---------- Audio ---------- */
let AC = null, hum = null;
function audioInit(){
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = 100; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0.008;
    o.connect(f); f.connect(g); g.connect(AC.destination); o.start();
    hum = g;
  } catch (e) { AC = null; }
}
function tone(freq, dur, type, vol, delay){
  if (!AC) return;
  const t = AC.currentTime + (delay || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.07, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur, freq, vol, type){
  if (!AC) return;
  const n = Math.floor(AC.sampleRate * dur);
  const buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random()*2 - 1) * (1 - i/n);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = buf; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
}
const sfx = {
  pick(){ tone(660,0.08,'sine',0.06); tone(880,0.12,'sine',0.06,0.07); },
  click(){ tone(1300,0.03,'square',0.035); },
  metal(){ noise(0.35,900,0.18); tone(140,0.3,'triangle',0.05); },
  tap(){ tone(2100,0.05,'triangle',0.05); noise(0.05,3000,0.08,'highpass'); },
  smash(){ noise(0.5,1200,0.5); noise(0.3,4500,0.2,'highpass'); tone(90,0.4,'sawtooth',0.12); },
  snap(){ tone(1500,0.04,'square',0.05); tone(700,0.08,'triangle',0.05,0.03); },
  bad(){ tone(110,0.35,'sawtooth',0.1); },
  ok(){ tone(523,0.15,'sine',0.07); tone(659,0.15,'sine',0.07,0.12); tone(784,0.3,'sine',0.07,0.24); },
  door(){ noise(1.3,260,0.22); tone(70,1.1,'sawtooth',0.03); },
  lock(){ tone(320,0.06,'square',0.06); tone(210,0.1,'square',0.06,0.12); },
  stat(){ noise(0.3,2800,0.07,'bandpass'); }
};

/* ---------- Subtitles ---------- */
const sub = $('sub');
let typeTimer = null, hideTimer = null, typeDone = null;
function say(text, who, keep){
  clearInterval(typeTimer); clearTimeout(hideTimer);
  sub.className = who ? 'j' : '';
  sub.textContent = '';
  let holder = sub;
  if (who) { const b = document.createElement('b'); b.textContent = who; sub.appendChild(b); holder = document.createElement('span'); sub.appendChild(holder); }
  let i = 0;
  typeTimer = setInterval(() => {
    i++; holder.textContent = text.slice(0, i);
    if (i >= text.length) { clearInterval(typeTimer); typeDone = null; if (!keep) hideTimer = setTimeout(() => { sub.textContent = ''; }, 3200 + text.length * 35); }
  }, who ? 34 : 20);
  typeDone = () => { clearInterval(typeTimer); typeDone = null; holder.textContent = text; };
}
function nextLine(){
  const btn = $('next');
  btn.hidden = false; btn.focus();
  return new Promise(res => {
    const go = () => {
      if (typeDone) { typeDone(); return; }
      btn.onclick = null; window.removeEventListener('keydown', key);
      btn.hidden = true; res();
    };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    btn.onclick = go; window.addEventListener('keydown', key);
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Inventory ---------- */
const inv = $('inv');
const ITEMS = [], owned = () => false, toggleHeld = () => {};
const ICON = {
  sheet: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="9" width="34" height="30" rx="2" fill="#ece4cc" stroke="#5b523e"/><g fill="#1f2a44" font-family="Courier New,monospace" font-weight="700" font-size="8"><text x="10" y="19">3 1 7 0 4</text><text x="10" y="27">9 2 5 8 1</text><text x="10" y="35">0 6 3 2 7</text></g></svg>',
  diary: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="11" y="6" width="27" height="36" rx="3" fill="#1f3a3d" stroke="#0e1c1e" stroke-width="2"/><rect x="11" y="6" width="5" height="36" fill="#142628"/><rect x="20" y="13" width="14" height="7" rx="1" fill="#e9e2cf"/><path d="M34 7v34" stroke="#d0483f" stroke-width="2"/></svg>'
};
/* key = 'sheet' or a scrap index: those are carried to the frame; anything else just runs fn */
function invButton(html, name, note, key, fn){
  const b = document.createElement('button');
  b.innerHTML = html + '<span></span><small></small>';
  b.children[1].textContent = name; b.children[2].textContent = note;
  if (key === null) b.onclick = () => { b.blur(); fn(); };
  else {
    b.style.touchAction = 'none';
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (carry) { const same = carry.key === key; endCarry(); if (same) return; }
      if (modal || S.solved) return;
      sfx.click(); startCarry(key, 'drag', e.clientX, e.clientY, null, null, b);
    });
  }
  inv.appendChild(b);
}
function drawInv(){
  inv.textContent = '';
  const held = k => carry && carry.key === k;
  if (S.hasSheet && !S.sheetIn && !held('sheet')) invButton(ICON.sheet, 'Tờ giấy số', '', 'sheet');
  PIECES.forEach((p, i) => { if (S.got[i] && !S.placed[i] && !held(i)) invButton(pieceIcon(i), 'Mảnh ảnh', '', i); });
  if (S.hasDiary) invButton(ICON.diary, 'Cuốn sổ', 'phím N', null, openDiary);
  const n = inv.children.length;
  inv.classList.toggle('many', n > 5); inv.classList.toggle('lots', n > 8);
}
function openDiary(){
  if (!S.hasDiary || modal || S.solved) return;
  sfx.click();
  $('diaryCover').hidden = false; $('diaryPage').hidden = true;
  openModal('diary');
}

/* ---------- Movement ---------- */
const held = {}, vel = {x:0, z:0}, WALK = 2.7;
window.addEventListener('keydown', e => {
  if (modal) return;
  held[e.code] = true;
  if (e.code === 'KeyN') { openDiary(); return; }
  if (/^Digit[1-4]$/.test(e.code)) {
    const list = ITEMS.filter(it => owned(it[0])), it = list[Number(e.code.slice(5)) - 1];
    if (it) toggleHeld(it[0]);
  }
  if (e.code.indexOf('Arrow') === 0 || e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', e => { held[e.code] = false; });
window.addEventListener('blur', () => { for (const k in held) held[k] = false; });
document.querySelectorAll('.pad [data-k]').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); if (modal) return; held[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) {} };
  const off = () => { held[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on);
  ['pointerup','pointercancel','lostpointercapture'].forEach(t => b.addEventListener(t, off));
  b.addEventListener('contextmenu', e => e.preventDefault());
});
function walk(dt){
  const s = Math.min(dt, 50) / 1000;
  let fx = 0, fz = 0;
  if (!modal) {
    if (held.KeyW || held.ArrowUp) fz += 1;
    if (held.KeyS || held.ArrowDown) fz -= 1;
    if (held.KeyD || held.ArrowRight) fx += 1;
    if (held.KeyA || held.ArrowLeft) fx -= 1;
    const tr = (held.TurnR ? 1 : 0) - (held.TurnL ? 1 : 0), lk = (held.LookD ? 1 : 0) - (held.LookU ? 1 : 0);
    if (tr) cam.rotation.y += tr * 1.9 * s;
    if (lk) cam.rotation.x = Math.max(-1.2, Math.min(1.2, cam.rotation.x + lk * 1.3 * s));
  }
  const len = Math.hypot(fx, fz) || 1; fx /= len; fz /= len;
  const yaw = cam.rotation.y, sn = Math.sin(yaw), cs = Math.cos(yaw);
  const tx = (sn*fz + cs*fx) * WALK, tz = (cs*fz - sn*fx) * WALK;
  const a = 1 - Math.exp(-s * 16);
  vel.x += (tx - vel.x) * a; vel.z += (tz - vel.z) * a;
  if (Math.abs(vel.x) < 0.01 && Math.abs(vel.z) < 0.01) return;
  const k = s * (1 - cam.inertia);
  cam.cameraDirection.x += vel.x * k;
  cam.cameraDirection.z += vel.z * k;
}

/* ---------- Tweens, ambient motion ---------- */
const tweens = [];
function tween(ms, fn, done){ tweens.push({t:0, ms:ms, fn:fn, done:done}); }
const tw = (ms, fn) => new Promise(res => tween(ms, fn, res));
let flick = 1;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime();
  walk(dt);
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; w.t += dt;
    const k = Math.min(1, w.t / w.ms);
    w.fn(k*k*(3 - 2*k));
    if (k >= 1) { tweens.splice(i,1); if (w.done) w.done(); }
  }
  if (Math.random() < 0.004) flick = 0.7;
  flick += (1 - flick) * 0.2;
  tubeLight.intensity = 0.85 * flick; mTube.emissiveColor.set(flick, 0.96*flick, 0.86*flick);
  mLed.emissiveColor.r = (Date.now() % 1400 < 700) ? 1 : 0.25;
  cam.position.y = 1.6;
});

/* ---------- Actions ---------- */
function takePiece(i){
  if (S.got[i]) return;
  S.got[i] = 1; pieceMesh[i].setEnabled(false); if (i === 3) pin3.setEnabled(false);
  sfx.pick(); drawInv();
}
function slide(node, axis, from, to, flag){
  const open = !S[flag]; S[flag] = open; noise(0.3,500,0.12);
  const a = node.position[axis], b = open ? to : from;
  tween(420, k => { node.position[axis] = a + (b - a) * k; });
  return open;
}
function use(id){
  if (/^piece\d$/.test(id)) { takePiece(Number(id.slice(5))); return; }
  if (/^fcd\d$/.test(id)) {
    const i = Number(id.slice(3)), open = !S.fcdOpen[i], a = FCD[i].position.x, b = open ? FC.x + 0.34 : FC.x;
    S.fcdOpen[i] = open; noise(0.3,500,0.12);
    tween(420, k => { FCD[i].position.x = a + (b - a) * k; });
    return;
  }
  switch (id) {
    case 'pad': sfx.click(); openPad(); break;
    case 'door': if (!S.solved) { sfx.lock(); say('Cửa khoá.'); } break;
    case 'board': say('Ảnh hiện trường, bản đồ, chỉ đỏ. Sợi nào cũng dẫn về một cái tên: Ngài J.'); break;
    case 'map': say('Bản đồ thành phố. Mỗi dấu X là một vụ án.'); break;
    case 'victims': say('Ảnh các nạn nhân. Mình không nhớ nổi một gương mặt nào.'); break;
    case 'sheet': S.hasSheet = true; sheet.setEnabled(false); sfx.pick(); drawInv(); break;
    case 'cal': say('Ngày ' + DAY.getDate() + ' tháng ' + (DAY.getMonth()+1) + ' năm ' + DAY.getFullYear() + '.'); break;
    case 'desk': say('Bàn làm việc của một người điều tra.'); break;
    case 'folders': say('Hồ sơ các vụ án. Trang nào cũng có chữ J khoanh đỏ.'); break;
    case 'mug': say('Cốc cà phê đã nguội ngắt.'); break;
    case 'shelf': say('Sách luật và mấy tập hồ sơ cũ.'); break;
    case 'fcab': say('Tủ hồ sơ bằng thép.'); break;
    case 'drawer': slide(drawer, 'z', -2.08, -1.72, 'drawerOpen'); break;
    case 'fdraw': slide(fdraw, 'x', FC.x, FC.x + 0.4, 'fdrawOpen'); break;
    case 'bin':
      if (!S.got[1]) takePiece(1);
      else say('Trong thùng chỉ còn giấy vụn.');
      break;
  }
}

/* ---------- Pointer ---------- */
const hover = $('hover');
const FAR = {board:1, map:1, victims:1};
function findTag(mesh){ let m = mesh; while (m) { if (m.metadata && m.metadata.id) return m.metadata; m = m.parent; } return null; }
let downX = 0, downY = 0;
scene.onPointerObservable.add(pi => {
  if (modal) return;
  const T = BABYLON.PointerEventTypes;
  if (pi.type === T.POINTERDOWN) { downX = scene.pointerX; downY = scene.pointerY; return; }
  if (pi.type !== T.POINTERMOVE && pi.type !== T.POINTERUP) return;
  if (carry) {
    /* the window listener moves it; a tap (not a look-around drag) puts it down */
    if (pi.type === T.POINTERUP && carry.mode === 'click' && Math.hypot(scene.pointerX - downX, scene.pointerY - downY) <= 8) finishCarry(pi.event.clientX, pi.event.clientY);
    return;
  }
  const p = scene.pick(scene.pointerX, scene.pointerY);
  const t = (p && p.hit) ? findTag(p.pickedMesh) : null;
  if (pi.type === T.POINTERMOVE) {
    hover.textContent = t ? t.label : '';
    hover.style.opacity = t ? '1' : '0';
    canvas.style.cursor = t ? 'pointer' : 'grab';
    return;
  }
  if (Math.hypot(scene.pointerX - downX, scene.pointerY - downY) > 8) return;
  if (!t || S.busy) return;
  if (p.distance > 3.2 && !FAR[t.id]) { say('Xa quá. Phải lại gần hơn.'); return; }
  if (t.id === 'frame') { frameClick(scene.pointerX, scene.pointerY, pi.event.clientX, pi.event.clientY); return; }
  use(t.id);
});

/* ---------- Modals ---------- */
function openModal(id){ modal = true; cam.detachControl(); hover.style.opacity = '0'; $(id).hidden = false; }
function closeModal(id){ $(id).hidden = true; modal = false; cam.attachControl(canvas, true); canvas.focus(); }
$('diaryCover').onclick = () => { $('diaryCover').hidden = true; $('diaryPage').hidden = false; $('diaryText').focus(); };
$('diaryClose').onclick = () => closeModal('diary');
$('padClose').onclick = () => closeModal('pad');
window.addEventListener('keydown', e => { if (e.key !== 'Escape') return; ['pad','diary'].forEach(id => { if (!$(id).hidden) closeModal(id); }); });

/* ---------- The picture frame: scraps go straight onto the frame on the wall ----------
   Drag a scrap (or the sheet) from the inventory onto the frame, or tap it and then tap the frame.
   Tap a scrap already on the frame and it sticks to the pointer; tap the frame to put it down, anywhere else to pocket it. */
/* SVG defs shared by the scrap icons */
const svgDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
svgDefs.setAttribute('width', '0'); svgDefs.setAttribute('height', '0'); svgDefs.setAttribute('aria-hidden', 'true');
svgDefs.style.position = 'absolute';
svgDefs.innerHTML =
  '<defs><image id="photoArt" href="' + PHOTO_URL + '" width="400" height="300" preserveAspectRatio="xMidYMid slice"/>' +
  PIECES.map((p, i) => '<clipPath id="pc' + i + '"><path d="' + pathD(p.poly) + '"/></clipPath>').join('') +
  '<g id="holeRims" fill="none" stroke="rgba(255,250,235,.8)" stroke-width="2.4">' + HOLE_POLY.map(h => '<path d="' + pathD(h) + '"/>').join('') + '</g>' +
  '<mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="300"><rect width="400" height="300" fill="#fff"/>' + HOLE_POLY.map(h => '<path d="' + pathD(h) + '" fill="#000"/>').join('') + '</mask></defs>';
document.body.appendChild(svgDefs);
function pieceIcon(i){
  const p = PIECES[i], pad = 6;
  return '<svg viewBox="' + (p.bx - pad) + ' ' + (p.by - pad) + ' ' + (p.bw + pad*2) + ' ' + (p.bh + pad*2) + '" aria-hidden="true"><g clip-path="url(#pc' + i + ')" mask="url(#holes)"><use href="#photoArt"/><use href="#holeRims"/></g><path d="' + pathD(p.poly) + '" fill="none" stroke="#fff6e6" stroke-width="2.5"/></svg>';
}
const itemIcon = key => key === 'sheet' ? ICON.sheet : pieceIcon(key);

/* An invisible plane over the frame, larger than it, so the pointer can be tracked a little past the edge */
const HIT = 1.6;
const picHit = MB.CreatePlane('picHit', {width: FR.w * HIT, height: FR.h * HIT}, scene);
picHit.position.set(FR.x - 0.02, FR.y, FR.z); picHit.rotation.y = Math.PI/2; picHit.visibility = 0; picHit.isPickable = false;
/* Screen point (canvas pixels) -> photo coordinates, or null when the frame is not under it */
function frameAt(x, y){
  const h = scene.pick(x, y, m => m === picHit);
  if (!h || !h.hit) return null;
  if (h.distance > 3.4) return {far: true};
  const uv = h.getTextureCoordinates();
  return {x: (uv.x * HIT - (HIT - 1) / 2) * PW, y: ((1 - uv.y) * HIT - (HIT - 1) / 2) * PH};
}
const onPhoto = c => !!c && !c.far && c.x >= -8 && c.x <= PW + 8 && c.y >= -8 && c.y <= PH + 8;
function canvasXY(cx, cy){ const r = canvas.getBoundingClientRect(); return [cx - r.left, cy - r.top]; }

/* A scrap is 0 = not in the frame, 1 = lying loose in it, 2 = locked in its place. POS is its offset from that place.
   STACK is the drawing order of the scraps on the frame, bottom first. */
const POS = PIECES.map(() => [0,0]), SNAP = 12, STACK = [];
let carry = null;   /* {key, mode: 'drag' | 'click', x0, y0, at, off, ghost, btn} */
const centre = i => [PIECES[i].bx + PIECES[i].bw/2, PIECES[i].by + PIECES[i].bh/2];
function offsetFor(i, at, off){
  const c = centre(i);
  return [Math.max(0, Math.min(PW, at.x - off.x)) - c[0], Math.max(0, Math.min(PH, at.y - off.y)) - c[1]];
}
function paintFrame(){
  const g = frameTex.getContext(), k = 2;
  g.fillStyle = '#17120e'; g.fillRect(0,0,800,600);
  if (S.sheetIn) drawSheet(g, k);
  const draw = (i, o, lifted) => {
    const p = PIECES[i];
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = lifted ? 18 : 6; g.shadowOffsetY = lifted ? 8 : 2;
    g.drawImage(pieceTex[i].getContext().canvas, (p.bx + o[0]) * k, (p.by + o[1]) * k);
    g.restore();
    if (lifted) {   /* the one in hand: amber outline */
      g.save(); g.translate(o[0]*k, o[1]*k); g.strokeStyle = '#f2b84b'; g.lineWidth = 3*k; g.lineJoin = 'round';
      polyPath(g, p.poly, k); g.stroke(); g.restore();
    }
  };
  STACK.forEach(i => draw(i, POS[i]));
  if (carry && carry.key !== 'sheet' && carry.at) draw(carry.key, offsetFor(carry.key, carry.at, carry.off), true);
  if (carry && carry.key === 'sheet' && carry.at) {
    /* the sheet in hand follows the pointer, lifted off the frame with a shadow and an amber outline */
    const x = (carry.at.x - carry.off.x) * k, y = (carry.at.y - carry.off.y) * k;
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 22; g.shadowOffsetY = 10;
    g.fillStyle = '#ece4cc'; g.fillRect(x, y, PW*k, PH*k); g.restore();
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, PW*k, PH*k); g.clip(); drawSheet(g, k); g.restore();
    g.save(); g.strokeStyle = '#f2b84b'; g.lineWidth = 3*k; g.strokeRect(x + 1.5*k, y + 1.5*k, PW*k - 3*k, PH*k - 3*k); g.restore();
  }
  frameTex.update();
}
let paintQueued = false;
function requestPaint(){ if (paintQueued) return; paintQueued = true; requestAnimationFrame(() => { paintQueued = false; paintFrame(); }); }

function inPoly(pts, x, y){
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
/* the topmost scrap under photo point c */
function pieceAt(c){
  for (let s = STACK.length - 1; s >= 0; s--) {
    const i = STACK[s], x = c.x - POS[i][0], y = c.y - POS[i][1];
    if (inPoly(PIECES[i].poly, x, y) && !HOLE_POLY.some(h => inPoly(h, x, y))) return i;
  }
  return null;
}

function startCarry(key, mode, cx, cy, at, off, btn){
  const ghost = document.createElement('div'); ghost.id = 'invGhost'; ghost.innerHTML = itemIcon(key);
  document.body.appendChild(ghost);
  carry = {key: key, mode: mode, x0: cx, y0: cy, at: at || null, off: off || (key === 'sheet' ? {x: PW/2, y: PH/2} : {x:0, y:0}), ghost: ghost, btn: btn || null};
  if (btn) btn.classList.add('drag');
  moveCarry(cx, cy);
}
function moveCarry(cx, cy){
  const xy = canvasXY(cx, cy), c = frameAt(xy[0], xy[1]);
  carry.at = onPhoto(c) ? c : null;
  carry.ghost.style.left = cx + 'px'; carry.ghost.style.top = cy + 'px';
  carry.ghost.style.display = carry.at ? 'none' : '';
  requestPaint();
}
function endCarry(){ carry.ghost.remove(); carry = null; drawInv(); requestPaint(); }
/* let go: on the photo it lands there; anywhere else it goes back to the pocket */
function finishCarry(cx, cy){
  const xy = canvasXY(cx, cy), c = frameAt(xy[0], xy[1]);
  const key = carry.key, off = carry.off;
  endCarry();
  if (onPhoto(c)) dropOn(key, c, off);
  else { if (c && c.far) say('Xa quá. Phải lại gần hơn.'); sfx.tap(); }
  drawInv(); paintFrame();
}
function dropOn(key, at, off){
  if (key === 'sheet') {
    /* the sheet has to go in first: with even one scrap in the frame, it no longer slides underneath */
    if (STACK.length) { sfx.bad(); return; }
    S.sheetIn = true; sfx.snap(); return;
  }
  const o = offsetFor(key, at, off);
  if (Math.abs(o[0]) < SNAP && Math.abs(o[1]) < SNAP) {
    POS[key] = [0,0]; S.placed[key] = 2; STACK.unshift(key); sfx.snap();
  }
  else { POS[key] = o; S.placed[key] = 1; STACK.push(key); sfx.tap(); }
}
/* a tap on the frame with empty hands: lift the scrap under the pointer (or the bare sheet) */
function frameClick(px, py, cx, cy){
  const c = frameAt(px, py);
  if (!onPhoto(c)) return;
  const i = pieceAt(c);
  if (i !== null) {
    STACK.splice(STACK.indexOf(i), 1); S.placed[i] = 0;
    const ctr = centre(i);
    sfx.click(); startCarry(i, 'click', cx, cy, c, {x: c.x - ctr[0] - POS[i][0], y: c.y - ctr[1] - POS[i][1]});
    drawInv(); return;
  }
  if (S.sheetIn && !STACK.length) { S.sheetIn = false; sfx.click(); startCarry('sheet', 'click', cx, cy, c, {x: c.x, y: c.y}); drawInv(); return; }
  if (!S.sheetIn && !STACK.length) say('Một khung ảnh trống.');
}
/* the pointer anywhere on the page moves what is being carried */
window.addEventListener('pointermove', e => { if (carry) moveCarry(e.clientX, e.clientY); });
window.addEventListener('pointerup', e => {
  if (!carry || carry.mode !== 'drag') return;
  if (Math.hypot(e.clientX - carry.x0, e.clientY - carry.y0) > 6) finishCarry(e.clientX, e.clientY);
  else carry.mode = 'click';   /* it was a tap: keep it on the pointer until the next tap */
});
window.addEventListener('pointercancel', () => { if (carry && carry.mode === 'drag') endCarry(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && carry) endCarry(); });

/* ---------- Code pad on the door ---------- */
let typed = '';
const lcd = $('lcd'), keys = $('keys');
function lcdDraw(){ lcd.textContent = typed + '········'.slice(typed.length); }
function press(k){
  if (S.solved) return;
  if (k === 'C') { typed = ''; sfx.click(); }
  else if (k === 'OK') {
    if (typed === CODE) { closeModal('pad'); win(); return; }
    sfx.bad(); typed = '';
    const bx = $('padBox'); bx.classList.remove('bad'); void bx.offsetWidth; bx.classList.add('bad');
  }
  else if (typed.length < 8) { typed += k; sfx.click(); }
  lcdDraw();
}
['1','2','3','4','5','6','7','8','9','C','0','OK'].forEach(k => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.onclick = () => press(k); keys.appendChild(b);
});
function openPad(){ typed = ''; lcdDraw(); openModal('pad'); }
window.addEventListener('keydown', e => {
  if ($('pad').hidden) return;
  if (/^\d$/.test(e.key)) press(e.key);
  else if (e.key === 'Enter') press('OK');
  else if (e.key === 'Backspace') { typed = typed.slice(0, -1); lcdDraw(); }
});

/* ---------- Ending ---------- */
async function win(){
  S.solved = true; S.busy = true;
  modal = true; cam.detachControl(); hover.style.opacity = '0';
  document.body.classList.add('ending'); $('help').hidden = true;
  mLed.emissiveColor.set(0.1,1,0.3); sfx.ok();
  const p0 = cam.position.clone(), p1 = V3(1.3,1.6,0.9);
  const r0 = cam.rotation.clone(); cam.position.copyFrom(p1); cam.setTarget(V3(1.6,1.35,2.4));
  const r1 = cam.rotation.clone(); cam.position.copyFrom(p0); cam.rotation.copyFrom(r0);
  let dy = r1.y - r0.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  await tw(900, k => { BABYLON.Vector3.LerpToRef(p0, p1, k, cam.position); cam.rotation.x = r0.x + (r1.x - r0.x) * k; cam.rotation.y = r0.y + dy * k; });
  sfx.door();
  door.checkCollisions = false; exitGlow.setEnabled(true);
  tween(1600, k => { hinge.rotation.y = -1.25 * k; });
  await wait(2600);
  sfx.stat(); say('Ngày 31 tháng 1 năm 2022. Anh quên hết mọi thứ, vậy mà vẫn mò ra được cái ngày đó.', 'Ngài J', true); await nextLine();
  /* Vỹ's own thoughts as the day ends */
  say('Mình nhớ ra rồi! Giang chính là bạn gái mình.', null, true); await nextLine();
  say('Bức ảnh trên tường chính là kỉ niệm chuyến du lịch Đà Nẵng của 2 đứa.', null, true); await nextLine();
  sub.textContent = '';
  $('fade').style.opacity = '1';
  await wait(2400);
  $('end').hidden = false;
}
if ($('again')) $('again').onclick = () => { try { location.reload(); } catch (e) {} };

/* ---------- Start ---------- */
$('start').onclick = async () => {
  audioInit();
  $('intro').hidden = true;
  modal = false; cam.attachControl(canvas, true); canvas.focus();
  $('fade').style.opacity = '0';
  drawInv();
  await wait(1200);
  say('Lại là một căn phòng khác. Trên tường dán kín ảnh và chỉ đỏ.');
  setTimeout(() => { $('help').style.transition = 'opacity 2s'; $('help').style.opacity = '0.35'; }, 15000);
};
paintFrame();
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
})();
