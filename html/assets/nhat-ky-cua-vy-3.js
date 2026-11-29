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

/* ---------- Materials ---------- */
const mWall = mat('wall', 0.6,0.64,0.62);
const mFloor = mat('floor', 0.3,0.33,0.33);
const mCeil = mat('ceil', 0.55,0.57,0.57, {emissiveColor: C3(0.3,0.32,0.32)});
const mSteel = mat('steel', 0.5,0.54,0.56, {specularColor: C3(0.3,0.3,0.3)});
const mDark = mat('dark', 0.07,0.08,0.09);
const mDoor = mat('door', 0.74,0.78,0.76, {specularColor: C3(0.15,0.15,0.15)});
const mCab = mat('cab', 0.62,0.68,0.66, {specularColor: C3(0.2,0.2,0.2)});
const mPaper = mat('paper', 0.9,0.87,0.78);
const mWhite = mat('white', 0.92,0.93,0.92);
const mSheet = mat('sheet', 0.42,0.6,0.56);
const mWood = mat('wood', 0.5,0.34,0.2);
const mWoodD = mat('woodD', 0.3,0.19,0.1);
const mRed = mat('red', 0.7,0.13,0.1, {specularColor: C3(0.25,0.2,0.2)});
const mBrass = mat('brass', 0.85,0.68,0.25, {specularColor: C3(0.8,0.7,0.35), specularPower: 50, emissiveColor: C3(0.2,0.15,0.03)});
const mMagnet = mat('magnet', 0.16,0.16,0.18, {specularColor: C3(0.6,0.6,0.65), specularPower: 70});
const mGlass = mat('glass', 0.75,0.9,0.95, {alpha: 0.16, specularColor: C3(1,1,1), specularPower: 100, backFaceCulling: false});
const mWater = mat('water', 0.25,0.55,0.7, {alpha: 0.3, specularColor: C3(0.4,0.4,0.4)});
const mGravel = mat('gravel', 0.5,0.46,0.38);
const mFish = mat('fish', 1,0.45,0.08, {emissiveColor: C3(0.3,0.1,0)});
const mTube = mat('tube', 1,1,1, {emissiveColor: C3(0.92,0.98,1), disableLighting: true});
const mExit = mat('exit', 1,1,1, {emissiveColor: C3(1,1,0.95), disableLighting: true});
const mLed = mat('led', 0.2,0,0, {emissiveColor: C3(1,0.1,0.1), disableLighting: true});
const mLens = mat('lens', 0.04,0.06,0.08, {specularColor: C3(0.9,0.9,0.9), specularPower: 90});
const FOLDER = [[0.72,0.62,0.4],[0.45,0.55,0.62],[0.62,0.4,0.36],[0.5,0.6,0.45],[0.75,0.72,0.6]]
  .map((c, i) => mat('folder'+i, c[0],c[1],c[2]));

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

/* ---------- Room: 6 x 5 x 3 m ---------- */
box('floor', 6.4,0.2,5.4, 0,-0.1,0, mFloor, false);
box('ceil', 6.4,0.2,5.4, 0,3.1,0, mCeil, false);
box('wallN', 6.4,3,0.2, 0,1.5,2.6, mWall, true);
box('wallS', 6.4,3,0.2, 0,1.5,-2.6, mWall, true);
box('wallE', 0.2,3,5.4, 3.1,1.5,0, mWall, true);
box('wallW', 0.2,3,5.4, -3.1,1.5,0, mWall, true);
/* Hospital walls: off-white above, pale green tiles below */
const wallTex = canvasTex('wallTex', 1024, 512, (g, w, h) => {
  g.fillStyle = '#d5dad2'; g.fillRect(0,0,w,h);
  g.fillStyle = '#8fb3a6'; g.fillRect(0,h*0.58,w,h*0.42);
  g.strokeStyle = 'rgba(40,70,60,.35)'; g.lineWidth = 2;
  for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x,h*0.58); g.lineTo(x,h); g.stroke(); }
  for (let y = h*0.58; y <= h; y += 54) { g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); }
  g.fillStyle = '#5f8275'; g.fillRect(0,h*0.58-5,w,7);
  speckle(g, w, h, 8000, 0.06);
  for (let i = 0; i < 9; i++) {
    const x = Math.random()*w, y0 = Math.random()*h*0.4, len = 40 + Math.random()*120;
    const gr = g.createLinearGradient(0,y0,0,y0+len);
    gr.addColorStop(0,'rgba(60,60,40,.06)'); gr.addColorStop(1,'rgba(60,60,40,0)');
    g.fillStyle = gr; g.fillRect(x,y0,3 + Math.random()*9,len);
  }
});
const mWallT = new BABYLON.StandardMaterial('wallT', scene);
mWallT.diffuseTexture = wallTex; mWallT.specularColor = C3(0.05,0.05,0.05);
[[6,0,2.497,0],[6,0,-2.497,Math.PI],[5,2.997,0,Math.PI/2],[5,-2.997,0,-Math.PI/2]].forEach((d, i) => {
  const p = deco(MB.CreatePlane('wallSkin'+i, {width:d[0], height:3}, scene));
  p.position.set(d[1],1.5,d[2]); p.rotation.y = d[3]; p.material = mWallT; p.receiveShadows = true;
});
/* Checkered linoleum */
const floorTex = canvasTex('floorTex', 256, 256, (g, w, h) => {
  g.fillStyle = '#9aa39c'; g.fillRect(0,0,w,h);
  g.fillStyle = '#7f8a85'; g.fillRect(0,0,w/2,h/2); g.fillRect(w/2,h/2,w/2,h/2);
  speckle(g, w, h, 2400, 0.08);
});
floorTex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE; floorTex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
floorTex.uScale = 6; floorTex.vScale = 5;
const mFloorT = new BABYLON.StandardMaterial('floorT', scene);
mFloorT.diffuseTexture = floorTex; mFloorT.specularColor = C3(0.2,0.2,0.2); mFloorT.specularPower = 50;
const floorSkin = deco(MB.CreatePlane('floorSkin', {width:6, height:5}, scene));
floorSkin.rotation.x = Math.PI/2; floorSkin.position.y = 0.002; floorSkin.material = mFloorT; floorSkin.receiveShadows = true;
[[4.1,0.1,0.02, -0.95,0.05,2.487],[0.9,0.1,0.02, 2.55,0.05,2.487],[6,0.1,0.02, 0,0.05,-2.487],[0.02,0.1,5, 2.987,0.05,0],[0.02,0.1,5, -2.987,0.05,0]]
  .forEach((d, i) => deco(box('skirt'+i, d[0],d[1],d[2], d[3],d[4],d[5], mSteel, false)));

/* Ceiling tube */
deco(box('tubeBase', 1.3,0.05,0.2, 0,2.975,0, mSteel, false));
deco(box('tube', 1.2,0.035,0.06, 0,2.94,0, mTube, false));

/* ---------- Door (north wall) with key lock ---------- */
const hinge = new BABYLON.TransformNode('hinge', scene);
hinge.position.set(2.075,0,2.44);
const door = box('door', 0.95,2.1,0.08, 0,0,0, mDoor, true);
door.parent = hinge; door.position.set(-0.475,1.05,0);
tag(door, 'door', 'Cửa');
const exitGlow = box('exit', 0.95,2.1,0.01, 1.6,1.05,2.492, mExit, false);
exitGlow.isPickable = false; exitGlow.setEnabled(false);
[[0.06,2.16,0.07, 1.095,1.08,2.465],[0.06,2.16,0.07, 2.105,1.08,2.465],[1.07,0.06,0.07, 1.6,2.13,2.465]]
  .forEach((d, i) => deco(box('frame'+i, d[0],d[1],d[2], d[3],d[4],d[5], mSteel, false)));
parts(door, [['doorPlate',0.07,0.2,0.02, -0.37,-0.05,-0.045, mSteel], ['doorLever',0.13,0.025,0.02, -0.32,0,-0.065, mSteel],
             ['doorHole',0.018,0.035,0.004, -0.37,-0.1,-0.057, mDark], ['doorWin',0.3,0.4,0.01, 0,0.55,-0.042, mLens]], 'door', 'Cửa');
const doorKey = new BABYLON.TransformNode('doorKey', scene);
doorKey.parent = door; doorKey.position.set(-0.37,-0.1,-0.075); doorKey.setEnabled(false);

/* ---------- Cot (west wall), toolbox underneath ---------- */
tag(box('cotMat', 0.86,0.12,1.9, -2.5,0.5,-1.2, mWhite, true), 'cot', 'Giường sắt');
tag(box('cotFrame', 0.9,0.05,1.95, -2.5,0.42,-1.2, mSteel, false), 'cot', 'Giường sắt');
[[-2.93,-2.15],[-2.07,-2.15],[-2.93,-0.25],[-2.07,-0.25]].forEach((p, i) => deco(box('cotLeg'+i, 0.04,0.4,0.04, p[0],0.2,p[1], mSteel, false)));
[[0.9,0.03,0.03, -2.5,0.95,-2.17],[0.03,0.56,0.03, -2.93,0.68,-2.17],[0.03,0.56,0.03, -2.07,0.68,-2.17],[0.9,0.03,0.03, -2.5,0.75,-2.17]]
  .forEach((d, i) => deco(box('cotRail'+i, d[0],d[1],d[2], d[3],d[4],d[5], mSteel, false)));
tag(box('tbox', 0.44,0.18,0.22, -2.2,0.09,-0.75, mRed, false), 'tbox', 'Hộp đồ nghề');
const tLid = new BABYLON.TransformNode('tLid', scene);
tLid.position.set(-2.2,0.18,-0.86);
parts(tLid, [['tboxLid',0.45,0.03,0.23, 0,0.015,0.115, mRed], ['tboxHandle',0.16,0.02,0.03, 0,0.04,0.115, mDark], ['tboxLock',0.07,0.07,0.012, 0,0.0,0.236, mBrass]], 'tbox', 'Hộp đồ nghề');
/* Hammer */
const HAM_REST = 0.75;
const mHamSteel = mat('hamSteel', 0.36,0.38,0.41, {specularColor: C3(0.85,0.85,0.9), specularPower: 90});
const mHamFace = mat('hamFace', 0.7,0.72,0.75, {specularColor: C3(1,1,1), specularPower: 120});
const mHamWood = mat('hamWood', 0.72,0.5,0.27, {specularColor: C3(0.25,0.2,0.12), specularPower: 40});
const mHamGrip = mat('hamGrip', 0.1,0.1,0.11, {specularColor: C3(0.2,0.2,0.2), specularPower: 20});
/* Claw hammer. The head lies along local x (face at +x); `yaw` turns the whole tool inside its pivot */
function makeHammer(name, id, yaw){
  const n = new BABYLON.TransformNode(name, scene);
  const body = new BABYLON.TransformNode(name+'Body', scene); body.parent = n; body.rotation.y = yaw || 0;
  const all = [];
  const add = m => { m.parent = body; all.push(m); return m; };
  const tube = (nm, len, d0, d1, tess) => MB.CreateCylinder(name+nm, {height:len, diameterTop:d1, diameterBottom:d0, tessellation:tess || 18}, scene);
  const handle = add(tube('Handle', 0.21, 0.03, 0.024)); handle.position.y = 0.045; handle.scaling.z = 0.78; handle.material = mHamWood;
  const grip = add(tube('Grip', 0.13, 0.036, 0.033)); grip.position.y = -0.115; grip.scaling.z = 0.8; grip.material = mHamGrip;
  [-0.16,-0.13,-0.1,-0.07].forEach((y, i) => { const r = add(MB.CreateTorus(name+'Rib'+i, {diameter:0.034, thickness:0.005, tessellation:18}, scene)); r.position.y = y; r.scaling.z = 0.8; r.material = mHamGrip; });
  const butt = add(MB.CreateSphere(name+'Butt', {diameter:0.04, segments:10}, scene)); butt.position.y = -0.18; butt.scaling.set(1,0.5,0.8); butt.material = mHamGrip;
  const eye = add(box(name+'Eye', 0.046,0.05,0.034, 0,0.165,0, mHamSteel, false));
  const wedge = add(box(name+'Wedge', 0.022,0.004,0.018, 0,0.191,0, mHamWood, false));
  const neck = add(tube('Neck', 0.03, 0.026, 0.032, 8)); neck.position.set(0.036,0.165,0); neck.rotation.z = -Math.PI/2; neck.material = mHamSteel;
  const poll = add(tube('Poll', 0.034, 0.042, 0.042, 8)); poll.position.set(0.066,0.165,0); poll.rotation.z = -Math.PI/2; poll.material = mHamSteel;
  const face = add(tube('Face', 0.007, 0.042, 0.035, 20)); face.position.set(0.0865,0.165,0); face.rotation.z = -Math.PI/2; face.material = mHamFace;
  [-1, 1].forEach(sd => {
    const c = add(MB.CreateTube(name+'Claw'+sd, {path: [V3(-0.018,0.172,sd*0.007), V3(-0.05,0.176,sd*0.009), V3(-0.074,0.168,sd*0.011), V3(-0.09,0.152,sd*0.0125), V3(-0.097,0.134,sd*0.014)],
      radiusFunction: i => 0.011 - i * 0.0013, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL}, scene));
    c.material = mHamSteel;
  });
  all.forEach(m => { if (id) tag(m, id, 'Cây búa'); else m.isPickable = false; });
  return {node:n, meshes:all};
}
const hammerItem = makeHammer('hammerItem', 'hammerItem').node;
hammerItem.position.set(-2.2,0.215,-0.75); hammerItem.rotation.z = Math.PI/2; hammerItem.setEnabled(false);
/* Drip stand next to the cot */
deco(cyl('ivPole', 1.75, 0.025, -1.85,0.875,-2.2, mSteel));
deco(cyl('ivBase', 0.03, 0.4, -1.85,0.015,-2.2, mSteel));
deco(box('ivArm', 0.3,0.02,0.02, -1.85,1.74,-2.2, mSteel, false));
tag(box('ivBag', 0.13,0.2,0.04, -1.74,1.6,-2.2, mat('ivBagM', 0.85,0.9,0.92, {alpha:0.75}), false), 'iv', 'Túi dịch truyền');

/* ---------- Desk (south wall) with the radio ---------- */
tag(box('deskTop', 1.5,0.05,0.7, -0.35,0.76,-2.1, mWood, true), 'desk', 'Bàn làm việc');
[[-1.05,-2.4],[0.35,-2.4],[-1.05,-1.8],[0.35,-1.8]].forEach((p, i) => deco(box('deskLeg'+i, 0.05,0.74,0.05, p[0],0.37,p[1], mWoodD, false)));
/* Drawer: a fixed case and a tray that slides out (empty) */
[['deskCaseL',0.02,0.3,0.6, -0.25,0,0], ['deskCaseR',0.02,0.3,0.6, 0.25,0,0], ['deskCaseB',0.5,0.02,0.6, 0,-0.14,0], ['deskCaseK',0.5,0.3,0.02, 0,0,-0.29]]
  .forEach(d => tag(box(d[0], d[1],d[2],d[3], 0.05+d[4],0.58+d[5],-2.1+d[6], mWoodD, false), 'desk', 'Bàn làm việc'));
const drawer = new BABYLON.TransformNode('drawer', scene);
drawer.position.set(0.05,0.58,-2.1);
parts(drawer, [['deskDrFront',0.5,0.28,0.02, 0,0.005,0.3, mWoodD], ['deskDrBottom',0.45,0.012,0.56, 0,-0.115,0.01, mWood],
               ['deskDrL',0.012,0.2,0.56, -0.225,-0.02,0.01, mWood], ['deskDrR',0.012,0.2,0.56, 0.225,-0.02,0.01, mWood],
               ['deskDrBack',0.45,0.2,0.012, 0,-0.02,-0.265, mWood], ['deskDrKnob',0.1,0.02,0.02, 0,0.02,0.32, mBrass]], 'drawer', 'Ngăn kéo');
/* Patient file on the desk */
const fileTex = canvasTex('fileTex', 256, 352, (g, w, h) => {
  g.fillStyle = '#d9c9a0'; g.fillRect(0,0,w,h);
  g.fillStyle = '#3a3226'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center';
  g.fillText('BỆNH ÁN', w/2, 60);
  g.fillStyle = '#3a3226'; g.font = '17px Arial, sans-serif'; g.fillText('Bệnh nhân', w/2, 172);
  g.font = 'bold 24px Arial, sans-serif'; g.fillText('Phạm Quang Vỹ', w/2, 204);
  g.fillStyle = '#111'; g.fillRect(63,222,130,18);
});
const mFile = new BABYLON.StandardMaterial('fileM', scene);
mFile.diffuseTexture = fileTex; mFile.specularColor = C3(0,0,0);
tag(box('file', 0.24,0.012,0.33, -0.85,0.791,-2.05, mat('fileBody', 0.82,0.76,0.6), false), 'file', 'Tập bệnh án');
const fileTop = MB.CreatePlane('fileTop', {width:0.24, height:0.33}, scene);
fileTop.rotation.x = Math.PI/2; fileTop.position.set(-0.85,0.7985,-2.05); fileTop.material = mFile; tag(fileTop, 'file', 'Tập bệnh án');
/* Desk lamp */
deco(cyl('lampBase', 0.02, 0.14, 0.25,0.795,-2.3, mDark));
deco(cyl('lampArm', 0.36, 0.018, 0.25,0.97,-2.3, mDark));
const lampHead = deco(MB.CreateCylinder('lampHead', {diameterTop:0.05, diameterBottom:0.15, height:0.1, tessellation:20}, scene));
lampHead.position.set(0.2,1.15,-2.25); lampHead.rotation.z = -0.5; lampHead.material = mDark;
/* Radio */
const radio = new BABYLON.TransformNode('radio', scene);
radio.position.set(-0.3,0.785,-2.2); radio.rotation.y = 0.15;
const mRadio = mat('radioM', 0.36,0.22,0.12, {specularColor: C3(0.2,0.15,0.1)});
const mGrille = mat('grille', 0.13,0.11,0.09);
parts(radio, [['radioBody',0.38,0.22,0.12, 0,0.11,0, mRadio], ['radioPanel',0.14,0.16,0.006, 0.1,0.11,0.062, mPaper],
              ['radioNeedle',0.006,0.12,0.004, 0.12,0.11,0.066, mRed], ['radioTop',0.4,0.012,0.13, 0,0.226,0, mWoodD],
              ['radioNote',0.12,0.002,0.08, -0.08,0.233,0.0, mPaper]], 'radio', 'Chiếc radio');
const radioSpk = cyl('radioSpk', 0.008, 0.15, -0.09,0.11,0.063, mGrille);
radioSpk.parent = radio; radioSpk.rotation.x = Math.PI/2; tag(radioSpk, 'radio', 'Chiếc radio');
[[0.07,0.03],[0.14,0.03]].forEach((p, i) => { const k = cyl('radioKnob'+i, 0.02, 0.03, p[0],p[1],0.07, mBrass); k.parent = radio; k.rotation.x = Math.PI/2; tag(k, 'radio', 'Chiếc radio'); });
const radioAnt = cyl('radioAnt', 0.4, 0.006, 0.17,0.4,-0.04, mSteel);
radioAnt.parent = radio; radioAnt.rotation.z = -0.25; tag(radioAnt, 'radio', 'Chiếc radio');
const radioLed = MB.CreateSphere('radioLed', {diameter:0.014}, scene);
radioLed.parent = radio; radioLed.position.set(0.035,0.19,0.064); const mRadioLed = mat('radioLed', 0.1,0.1,0.08, {emissiveColor: C3(0.05,0.05,0.04), disableLighting: true});
radioLed.material = mRadioLed; radioLed.isPickable = false;
tag(scene.getMeshByName('radioNote'), 'rnote', 'Mẩu giấy');
/* Music notes drifting up from the speaker, and three sound strokes beside it, only while it plays */
function glyphMat(name, draw, col){
  const t = canvasTex(name + 'T', 128, 128, (g, w, h) => { g.clearRect(0,0,w,h); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; draw(g); });
  t.hasAlpha = true;
  const m = new BABYLON.StandardMaterial(name, scene);
  m.opacityTexture = t; m.diffuseColor = C3(0,0,0); m.specularColor = C3(0,0,0);
  m.emissiveColor = col || C3(1,0.93,0.72); m.disableLighting = true; m.backFaceCulling = false;
  return m;
}
function head(g, x, y){ g.save(); g.translate(x,y); g.rotate(-0.4); g.beginPath(); g.ellipse(0,0,17,12,0,0,Math.PI*2); g.fill(); g.restore(); }
const mNote1 = glyphMat('note1', g => {
  head(g, 48, 98); g.lineWidth = 7; g.beginPath(); g.moveTo(62,94); g.lineTo(62,22); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(62,24); g.quadraticCurveTo(92,34,88,64); g.stroke();
});
const mNote2 = glyphMat('note2', g => {
  head(g, 30, 104); head(g, 88, 92); g.lineWidth = 7;
  g.beginPath(); g.moveTo(44,100); g.lineTo(44,30); g.moveTo(102,88); g.lineTo(102,18); g.stroke();
  g.lineWidth = 13; g.beginPath(); g.moveTo(44,32); g.lineTo(102,20); g.stroke();
});
const mStrokes = glyphMat('strokes', g => {
  g.lineWidth = 10;
  [[-0.55,0],[0,0],[0.55,0]].forEach(a => { g.save(); g.translate(64,118); g.rotate(a[0]); g.beginPath(); g.moveTo(0,-48); g.lineTo(0,-100); g.stroke(); g.restore(); });
});
function crackDraw(big){
  return g => {
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const arm = (x, y, a, len, wd, depth, extra) => {
      g.lineWidth = wd + extra; g.beginPath(); g.moveTo(x,y);
      const kids = [];
      for (let d = 0; d < len; d += 7) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x,y);
        if (depth && rnd() < 0.18) kids.push([x, y, a + (rnd() < 0.5 ? 0.8 : -0.8)]); }
      g.stroke();
      kids.forEach(k => arm(k[0], k[1], k[2], len * 0.4, wd * 0.65, depth - 1, extra));
    };
    const arms = big ? [[0.3,118,4.6,2],[1.4,64,3.8,2],[2.3,100,4.4,2],[3.6,74,3.6,1],[4.6,34,3.2,1],[5.5,58,3.8,1]]
                     : [[0.45,78,3.6,1],[1.9,56,3.2,1],[3.5,40,2.8,0],[5.2,30,2.6,0]];
    g.lineJoin = g.lineCap = 'round';
    /* pale torn wood first, the dark split on top */
    [['rgba(232,212,170,.95)', 4.5], ['#090604', 0]].forEach(pass => {
      seed = 7; g.strokeStyle = g.fillStyle = pass[0];
      arms.forEach(a => arm(74, 34, a[0], a[1], a[2], a[3], pass[1]));
      g.beginPath(); g.arc(74, 34, (big ? 7 : 5) + pass[1] / 2, 0, Math.PI*2); g.fill();
    });
  };
}
const cracks = [false, true].map((big, i) => {
  const c = deco(MB.CreatePlane('radioCrack'+i, {width:0.38, height:0.22}, scene));
  const t = canvasTex('crackT'+i, 256, 256, (g, w, h) => { g.clearRect(0,0,w,h); g.scale(2,2); crackDraw(big)(g); });
  t.hasAlpha = true;
  const m = new BABYLON.StandardMaterial('crack'+i, scene);
  m.diffuseTexture = t; m.useAlphaFromDiffuseTexture = true; m.specularColor = C3(0,0,0); m.backFaceCulling = false;
  c.material = m; c.parent = radio; c.position.set(0,0.11,0.0705); c.rotation.y = Math.PI; c.setEnabled(false);
  return c;
});
const notes = [0,1,2,3,4].map(i => {
  const n = deco(MB.CreatePlane('note'+i, {size:0.11}, scene));
  n.material = i % 2 ? mNote2 : mNote1; n.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; n.visibility = 0;
  return n;
});
const strokes = deco(MB.CreatePlane('strokes', {size:0.16}, scene));
strokes.material = mStrokes; strokes.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; strokes.visibility = 0;
strokes.position.set(-0.38,1.13,-2.12);
/* Speaker magnet, drops out when the radio is smashed */
const magnetItem = cyl('magnetItem', 0.022, 0.075, -0.2,0.797,-1.95, mMagnet);
tag(magnetItem, 'magnetItem', 'Cục nam châm'); magnetItem.setEnabled(false);
const magnetHit = cyl('magnetHit', 0.08, 0.16, 0,0.03,0, mMagnet); magnetHit.parent = magnetItem; magnetHit.visibility = 0; tag(magnetHit, 'magnetItem', 'Cục nam châm');
const magnetHole = cyl('magnetHole', 0.024, 0.03, 0,0,0, mDark); magnetHole.parent = magnetItem; magnetHole.isPickable = false;
tag(cyl('bin', 0.4, 0.3, 0.8,0.2,-2.25, mDark), 'bin', 'Thùng rác');

/* ---------- Tall cabinet (south wall) with the fish tank on top ---------- */
const TANK = {x:1.75, z:-2.2, y0:2.2, w:0.72, h:0.5, d:0.38};
/* Hollow shell so the two doors can swing open; an invisible block keeps the player out */
const cabBlock = box('cabBlock', 0.9,2.2,0.5, TANK.x,1.1,TANK.z, mCab, true); cabBlock.visibility = 0; cabBlock.isPickable = false;
[['cabBack',0.9,2.2,0.02, 0,1.1,-0.24], ['cabSideL',0.02,2.2,0.5, -0.44,1.1,0], ['cabSideR',0.02,2.2,0.5, 0.44,1.1,0],
 ['cabTop',0.9,0.05,0.5, 0,2.175,0], ['cabBottom',0.9,0.06,0.5, 0,0.03,0], ['cabMid',0.015,2.09,0.44, -0.03,1.105,-0.01],
 ['cabShelf0',0.39,0.015,0.42, -0.235,0.55,-0.02], ['cabShelf1',0.39,0.015,0.42, -0.235,1.05,-0.02], ['cabShelf2',0.39,0.015,0.42, -0.235,1.55,-0.02]]
  .forEach(d => tag(box(d[0], d[1],d[2],d[3], TANK.x+d[4],d[5],TANK.z+d[6], mCab, false), 'cab', 'Tủ hồ sơ'));
[[0.06,5],[0.558,3],[1.058,6],[1.558,2]].forEach((r, j) => {
  for (let i = 0; i < r[1]; i++) tag(box('cabFile'+j+'_'+i, 0.3,0.022,0.24, TANK.x-0.24+(i%2)*0.015,r[0]+0.011+i*0.023,TANK.z-0.03, FOLDER[(i+j) % FOLDER.length], false), 'cab', 'Tủ hồ sơ').rotation.y = (i % 3 - 1) * 0.07;
});
const cabHinge = [-1, 1].map(sd => {
  const h = new BABYLON.TransformNode('cabHinge'+sd, scene);
  h.position.set(TANK.x + sd*0.44, 0, TANK.z + 0.26);
  parts(h, [['cabDoor'+sd, 0.435,2.1,0.02, -sd*0.2175,1.1,0, mCab], ['cabHandle'+sd, 0.02,0.16,0.03, -sd*0.4,1.15,0.025, mSteel]], 'cab', 'Tủ hồ sơ');
  return h;
});
const tankFront = TANK.z + TANK.d/2, tankBottom = TANK.y0 + 0.02;
tag(box('tankWater', TANK.w-0.03,TANK.h-0.1,TANK.d-0.03, TANK.x,TANK.y0+(TANK.h-0.1)/2+0.01,TANK.z, mWater, false), 'tank', 'Bể cá');
tag(box('tankGlass', TANK.w,TANK.h,TANK.d, TANK.x,TANK.y0+TANK.h/2,TANK.z, mGlass, false), 'tank', 'Bể cá');
tag(box('tankBase', TANK.w+0.02,0.02,TANK.d+0.02, TANK.x,TANK.y0+0.005,TANK.z, mDark, false), 'tank', 'Bể cá');
deco(box('tankGravel', TANK.w-0.04,0.025,TANK.d-0.14, TANK.x,TANK.y0+0.03,TANK.z-0.05, mGravel, false));
/* Lid with a narrow feeding slot along the front edge */
tag(box('tankLid', TANK.w+0.02,0.02,TANK.d-0.05, TANK.x,TANK.y0+TANK.h+0.01,TANK.z-0.035, mDark, false), 'tank', 'Bể cá');
[-1,1].forEach(s => deco(box('tankLidEnd'+s, 0.06,0.02,0.06, TANK.x+s*(TANK.w/2-0.02),TANK.y0+TANK.h+0.01,tankFront-0.02, mDark, false)));
const fish = MB.CreateSphere('fish', {diameterX:0.11, diameterY:0.05, diameterZ:0.03, segments:8}, scene);
fish.material = mFish; fish.isPickable = false;
const fishTail = MB.CreateCylinder('fishTail', {height:0.05, diameterTop:0.05, diameterBottom:0.001, tessellation:3}, scene);
fishTail.parent = fish; fishTail.rotation.z = -Math.PI/2; fishTail.position.x = -0.07; fishTail.scaling.z = 0.3; fishTail.material = mFish; fishTail.isPickable = false;
function makeKey(name){
  const n = new BABYLON.TransformNode(name, scene);
  const ring = MB.CreateTorus(name+'Ring', {diameter:0.05, thickness:0.012, tessellation:16}, scene);
  ring.parent = n; ring.material = mBrass; ring.rotation.x = Math.PI/2;
  const shaft = box(name+'Shaft', 0.07,0.012,0.01, 0.06,0,0, mBrass, false); shaft.parent = n;
  const bit = box(name+'Bit', 0.02,0.025,0.01, 0.085,-0.015,0, mBrass, false); bit.parent = n;
  [ring, shaft, bit].forEach(m => { m.isPickable = false; });
  return {node:n, meshes:[ring, shaft, bit]};
}
const tankKey = makeKey('tankKey').node;
const KEY0 = V3(TANK.x-0.06, tankBottom+0.04, tankFront-0.07);
tankKey.position.copyFrom(KEY0); tankKey.rotation.z = 0.25;
const dkey = makeKey('dkey'); dkey.node.parent = doorKey; dkey.node.rotation.y = -Math.PI/2;

/* ---------- File shelves (north wall) ---------- */
function makeShelf(name, x0, w){
  const z = 2.3, d = 0.38, H = 2.15;
  [x0, x0+w].forEach((x, i) => tag(box(name+'Side'+i, 0.03,H,d, x,H/2,z, mSteel, false), 'shelf', 'Kệ bệnh án'));
  tag(box(name+'Back', w,H,0.02, x0+w/2,H/2,z+d/2-0.01, mSteel, true), 'shelf', 'Kệ bệnh án');
  for (let r = 0; r < 6; r++) {
    const y = 0.08 + r*0.41;
    tag(box(name+'Board'+r, w,0.025,d, x0+w/2,y,z, mSteel, false), 'shelf', 'Kệ bệnh án');
    if (r === 5) break;
    let x = x0 + 0.05;
    while (x < x0 + w - 0.1) {
      const fw = 0.05 + Math.random()*0.09, fh = 0.26 + Math.random()*0.09;
      if (Math.random() < 0.82) {
        const f = box(name+'F'+r+'_'+Math.round(x*100), fw-0.008,fh,0.26, x+fw/2,y+0.0125+fh/2,z-0.02, FOLDER[Math.floor(Math.random()*FOLDER.length)], false);
        if (Math.random() < 0.15) f.rotation.z = 0.12;
        tag(f, 'shelf', 'Kệ bệnh án');
      }
      x += fw;
    }
  }
}
makeShelf('shA', -2.9, 1.5);
makeShelf('shB', -1.35, 1.5);
const shelfBlock = box('shelfBlock', 3.1,2.15,0.4, -1.35,1.075,2.3, mSteel, true); shelfBlock.visibility = 0; shelfBlock.isPickable = false;

/* ---------- Coat stand and the hook pole (north-east corner) ---------- */
deco(cyl('standBase', 0.03, 0.45, 2.6,0.015,2.05, mWoodD));
tag(cyl('standPole', 1.8, 0.04, 2.6,0.9,2.05, mWoodD), 'coat', 'Cây treo áo');
[[0.22,0],[-0.22,0],[0,0.22],[0,-0.22]].forEach((p, i) => deco(box('standArm'+i, Math.abs(p[0])*1+0.02,0.02,Math.abs(p[1])*1+0.02, 2.6+p[0]/2,1.72,2.05+p[1]/2, mWoodD, false)));
/* Blouse: thin cloth panels hanging from one arm of the stand, front left open */
const coat = new BABYLON.TransformNode('coatN', scene);
coat.position.set(2.56,0,1.9); coat.rotation.y = 0.12;
const mCloth = mat('cloth', 0.9,0.91,0.9, {specularColor: C3(0.03,0.03,0.03)});
const mClothS = mat('clothS', 0.84,0.85,0.85, {specularColor: C3(0,0,0)});
const coatPaths = [];
for (let j = 0; j <= 16; j++) {
  const k = j / 16, y = 0.7 + k * 0.96, row = [];
  const hw = 0.2 + 0.03 * (1 - k) - (k > 0.88 ? (k - 0.88) * 0.5 : 0), rz = 0.062 - 0.022 * k, gap = 0.1 + 0.22 * (1 - k);
  for (let i = 0; i <= 36; i++) {
    const f = gap + (Math.PI * 2 - gap * 2) * i / 36;
    const r = 1 + 0.09 * (1 - k) * Math.sin(f * 7 + 1) + 0.03 * Math.sin(f * 3 + k * 4);
    row.push(V3(hw * r * Math.sin(f), y + (k < 0.02 ? Math.sin(f * 5) * 0.008 : 0), -rz * r * Math.cos(f)));
  }
  coatPaths.push(row);
}
const coatCloth = MB.CreateRibbon('coatCloth', {pathArray: coatPaths, sideOrientation: BABYLON.Mesh.DOUBLESIDE}, scene);
coatCloth.parent = coat; coatCloth.material = mCloth; tag(coatCloth, 'coat', 'Áo blouse trắng');
[-1, 1].forEach(sd => {
  const sl = MB.CreateTube('coatSleeve' + sd, {path: [V3(sd*0.185,1.63,0), V3(sd*0.225,1.45,0.004), V3(sd*0.245,1.22,0), V3(sd*0.252,1.0,-0.012)],
    radiusFunction: i => 0.056 - i * 0.005, tessellation: 14, cap: BABYLON.Mesh.CAP_END, sideOrientation: BABYLON.Mesh.DOUBLESIDE}, scene);
  sl.parent = coat; sl.scaling.z = 0.62; sl.material = mCloth; tag(sl, 'coat', 'Áo blouse trắng');
});
const coatBits = parts(coat, [
  ['coatLapL',  0.05,0.2,0.008, -0.045,1.53,-0.05, mClothS],
  ['coatLapR',  0.05,0.2,0.008,  0.045,1.53,-0.05, mClothS],
  ['coatPkL',   0.1,0.11,0.004, -0.115,0.94,-0.063, mClothS],
  ['coatPkR',   0.1,0.11,0.004,  0.115,0.94,-0.063, mClothS],
  ['coatPkT',   0.07,0.08,0.004, 0.11,1.42,-0.05, mClothS]
], 'coat', 'Áo blouse trắng');
const cb = n => coatBits.find(m => m.name === n);
cb('coatLapL').rotation.z = 0.25; cb('coatLapR').rotation.z = -0.25;
cb('coatPkL').rotation.y = 0.35; cb('coatPkR').rotation.y = -0.35; cb('coatPkT').rotation.y = -0.3;
[1.4,1.25,1.1,0.95].forEach((y, i) => { const b = cyl('coatBtn'+i, 0.006, 0.018, 0.045,y,-0.062 + (1.4 - y) * 0.012, mClothS); b.parent = coat; b.rotation.x = Math.PI/2; b.isPickable = false; });
const mHookSteel = mat('hookSteel', 0.7,0.72,0.75, {specularColor: C3(0.7,0.7,0.7), specularPower: 60});
function makePole(name, len, id){
  const n = new BABYLON.TransformNode(name, scene);
  const shaft = cyl(name+'Shaft', len, 0.028, 0,len/2,0, mWood); shaft.parent = n;
  const hook = MB.CreateTorus(name+'Hook', {diameter:0.07, thickness:0.012, tessellation:20}, scene);
  hook.parent = n; hook.position.set(0.035,len+0.02,0); hook.rotation.x = Math.PI/2; hook.material = mHookSteel;
  const cap = cyl(name+'Cap', 0.05, 0.034, 0,len-0.01,0, mHookSteel); cap.parent = n;
  const mag = cyl(name+'Mag', 0.022, 0.075, 0.035,len+0.06,0, mMagnet); mag.parent = n; mag.setEnabled(false);
  [shaft, hook, cap, mag].forEach(m => { if (id) tag(m, id, 'Gậy móc đồ'); else m.isPickable = false; });
  return {node:n, meshes:[shaft, hook, cap, mag], mag:mag};
}
const poleItem = makePole('poleItem', 1.75, 'poleItem').node;
poleItem.position.set(TANK.x+0.2,0.06,TANK.z+0.05); poleItem.rotation.x = -0.06; poleItem.rotation.z = -0.07;
/* Thin things get a wider invisible hit area so they are easy to click or tap */
const poleHit = cyl('poleHit', 1.85, 0.2, 0,0.925,0, mWood); poleHit.parent = poleItem; poleHit.visibility = 0; tag(poleHit, 'poleItem', 'Gậy móc đồ');

/* ---------- East wall: X-ray light box, calendar, clock ---------- */
const xrayTex = canvasTex('xrayTex', 256, 320, (g, w, h) => {
  g.fillStyle = '#0c1a22'; g.fillRect(0,0,w,h);
  g.fillStyle = '#b9d8e6'; g.beginPath(); g.ellipse(128,130,78,96,0,0,Math.PI*2); g.fill();
  g.fillStyle = '#0c1a22'; g.beginPath(); g.ellipse(128,128,62,80,0,0,Math.PI*2); g.fill();
  g.fillStyle = 'rgba(185,216,230,.35)'; g.beginPath(); g.ellipse(128,128,62,80,0,0,Math.PI*2); g.fill();
  g.fillStyle = '#0c1a22';
  g.beginPath(); g.ellipse(100,140,16,13,0,0,Math.PI*2); g.fill();
  g.beginPath(); g.ellipse(156,140,16,13,0,0,Math.PI*2); g.fill();
  g.beginPath(); g.moveTo(128,160); g.lineTo(118,184); g.lineTo(138,184); g.fill();
  g.fillStyle = '#b9d8e6'; g.fillRect(92,214,72,40);
  g.strokeStyle = '#0c1a22'; g.lineWidth = 2;
  for (let x = 100; x < 164; x += 9) { g.beginPath(); g.moveTo(x,214); g.lineTo(x,254); g.stroke(); }
  g.beginPath(); g.moveTo(92,234); g.lineTo(164,234); g.stroke();
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(74,104,7,5,0.5,0,Math.PI*2); g.fill();
  g.fillStyle = 'rgba(185,216,230,.8)'; g.font = '16px "Courier New", monospace';
});
const mXray = new BABYLON.StandardMaterial('xrayM', scene);
mXray.diffuseTexture = xrayTex; mXray.emissiveTexture = xrayTex; mXray.disableLighting = true;
deco(box('lbBox', 0.05,0.74,0.62, 2.975,1.6,-0.4, mSteel, false));
const xray = MB.CreatePlane('xray', {width:0.52, height:0.65}, scene);
xray.position.set(2.948,1.6,-0.4); xray.rotation.y = Math.PI/2; xray.material = mXray; tag(xray, 'xray', 'Phim chụp');
const TOMORROW = new Date(2026, 10, 5);   /* Day 3: 05/11/2026 */
const WEEKDAY = ['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][TOMORROW.getDay()];
const calTex = canvasTex('calTex', 256, 352, (g) => {
  g.fillStyle = '#f4f0e4'; g.fillRect(0,0,256,352);
  g.fillStyle = '#b3372f'; g.fillRect(0,0,256,70);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = 'bold 27px Arial, sans-serif';
  g.fillText('Tháng ' + (TOMORROW.getMonth()+1) + ' năm ' + TOMORROW.getFullYear(), 128, 36);
  g.fillStyle = '#1d2226'; g.font = 'bold 170px Arial, sans-serif';
  g.fillText(String(TOMORROW.getDate()), 128, 180);
  g.font = 'bold 36px Arial, sans-serif';
  g.fillText(WEEKDAY, 128, 304);
});
const mCal = new BABYLON.StandardMaterial('calM', scene);
mCal.diffuseTexture = calTex; mCal.specularColor = C3(0,0,0); mCal.emissiveColor = C3(0.14,0.14,0.14);
deco(box('calBack', 0.02,0.52,0.38, 2.99,1.6,0.9, mPaper, false));
const cal = MB.CreatePlane('cal', {width:0.36, height:0.5}, scene);
cal.position.set(2.975,1.6,0.9); cal.rotation.y = Math.PI/2; cal.material = mCal; tag(cal, 'cal', 'Tờ lịch');
const clock = cyl('clock', 0.03, 0.34, -2.98,2.2,0.6, mWhite);
clock.rotation.z = Math.PI/2; tag(clock, 'clock', 'Đồng hồ treo tường');
/* The clock is dead: both hands frozen at one o'clock */
const clockHands = [[0.085,0.014, Math.PI/6], [0.135,0.009, 0]].map((d, i) => {
  const pv = new BABYLON.TransformNode('clockPv'+i, scene); pv.position.set(-2.962 + i*0.004,2.2,0.6); pv.rotation.x = d[2];
  const h = deco(box('clockHand'+i, 0.004,d[0],d[1], 0,d[0]/2 - 0.012,0, mDark, false)); h.parent = pv;
  return pv;
});
deco(cyl('clockHub', 0.012, 0.02, -2.957,2.2,0.6, mDark)).rotation.z = Math.PI/2;

/* Speaker and camera */
tag(box('speaker', 0.3,0.2,0.2, -2.8,2.8,2.3, mDark, false), 'speaker', 'Loa');
const cctv = new BABYLON.TransformNode('cctv', scene);
cctv.position.set(2.72,2.78,-2.25); cctv.rotation.y = -0.75; cctv.rotation.x = 0.35;
const cctvBody = box('cctvBody', 0.1,0.09,0.22, 0,0,0, mDark, false); cctvBody.parent = cctv;
const cctvLens = cyl('cctvLens', 0.05, 0.06, 0,0,0.13, mLens); cctvLens.parent = cctv; cctvLens.rotation.x = Math.PI/2;
const cctvLed = MB.CreateSphere('cctvLed', {diameter:0.022}, scene);
cctvLed.parent = cctv; cctvLed.position.set(0.032,0.03,0.112); cctvLed.material = mLed;
[cctvBody, cctvLens, cctvLed].forEach(m => tag(m, 'cctv', 'Camera'));
deco(box('cctvMount', 0.03,0.2,0.03, 2.72,2.9,-2.25, mDark, false));

/* ---------- Items held in hand (first-person view) ---------- */
const handHammer = makeHammer('handHammer', null, -Math.PI/2);
handHammer.node.parent = cam; handHammer.node.position.set(0.24,-0.26,0.5); handHammer.node.rotation.z = -0.12; handHammer.node.rotation.x = HAM_REST;
const handPole = makePole('handPole', 0.95, null);
handPole.node.parent = cam; handPole.node.position.set(0.3,-0.62,0.6); handPole.node.rotation.z = 0.2; handPole.node.rotation.x = 0.3;
const handMagnet = cyl('handMagnet', 0.022, 0.075, 0.2,-0.17,0.42, mMagnet);
handMagnet.parent = cam; handMagnet.rotation.x = 1.15; handMagnet.isPickable = false;
const handKey = makeKey('handKey');
handKey.node.parent = cam; handKey.node.position.set(0.17,-0.15,0.4); handKey.node.rotation.z = 0.5; handKey.node.scaling.setAll(1.3);
[].concat(handHammer.meshes, handPole.meshes, handKey.meshes, [handMagnet]).forEach(m => { m.renderingGroupId = 1; });
[handHammer.node, handPole.node, handKey.node, handMagnet].forEach(n => n.setEnabled(false));

/* Pole used in the world when fishing the key out; its origin is the tip */
const wPole = new BABYLON.TransformNode('wPole', scene);
(function(){
  const shaft = cyl('wPoleShaft', 2.4, 0.028, 0,0,-1.25, mWood); shaft.parent = wPole; shaft.rotation.x = Math.PI/2;
  const hook = MB.CreateTorus('wPoleHook', {diameter:0.07, thickness:0.012, tessellation:20}, scene);
  hook.parent = wPole; hook.position.set(0,0.035,-0.04); hook.rotation.z = Math.PI/2; hook.material = mHookSteel;
  const mag = cyl('wPoleMag', 0.022, 0.075, 0,0,-0.012, mMagnet); mag.parent = wPole; mag.rotation.x = Math.PI/2;
  [shaft, hook, mag].forEach(m => { m.isPickable = false; });
})();
wPole.setEnabled(false);

/* Soft glow, shadows from the ceiling tube */
/* ---------- Finish: surface detail, small fixtures, lighting and post-processing ---------- */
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
[[dWood, [mWood, mWoodD, mRadio, mHamWood]], [dMetal, [mSteel, mHookSteel, mHamSteel]], [dPaint, [mCab, mDoor, mRed]], [dCloth, [mSheet, mWhite, mCloth, mClothS]]]
  .forEach(d => d[1].forEach(m => { m.diffuseTexture = d[0]; }));
mSteel.specularColor = C3(0.45,0.47,0.5); mSteel.specularPower = 48;
mCab.specularPower = 30; mDoor.specularPower = 30;
mFloorT.specularColor = C3(0.32,0.34,0.34); mFloorT.specularPower = 90;

/* Small fixtures */
const mPlastic = mat('plastic', 0.86,0.86,0.82, {specularColor: C3(0.3,0.3,0.3), specularPower: 40});
deco(box('switchPlate', 0.085,0.12,0.012, 0.85,1.25,2.49, mPlastic, false));
deco(box('switchKey', 0.03,0.05,0.012, 0.85,1.25,2.483, mWhite, false)).rotation.x = 0.15;
deco(box('outlet', 0.085,0.085,0.012, 0.7,0.32,-2.49, mPlastic, false));
[-0.015,0.015].forEach((x, i) => deco(box('outletHole'+i, 0.008,0.02,0.004, 0.7 + x,0.32,-2.482, mDark, false)));
deco(MB.CreateTube('radioCord', {path: [V3(-0.14,0.83,-2.27), V3(-0.05,0.775,-2.4), V3(0.2,0.78,-2.44), V3(0.62,0.7,-2.47), V3(0.7,0.45,-2.475), V3(0.7,0.33,-2.47)], radius: 0.005, tessellation: 6}, scene)).material = mDark;
deco(box('vent', 0.5,0.02,0.5, -1.9,2.995,1.1, mSteel, false));
for (let i = 0; i < 6; i++) deco(box('ventSlat'+i, 0.42,0.006,0.03, -1.9,2.983,0.92 + i*0.072, mDark, false));
[-0.62,0.62].forEach((x, i) => deco(box('tubeCap'+i, 0.05,0.06,0.08, x,2.94,0, mSteel, false)));
const clockRim = deco(MB.CreateTorus('clockRim', {diameter:0.34, thickness:0.022, tessellation:32}, scene));
clockRim.position.set(-2.975,2.2,0.6); clockRim.rotation.z = Math.PI/2; clockRim.material = mDark;
[0.35,1.75].forEach((y, i) => deco(cyl('doorHinge'+i, 0.1, 0.022, 2.082,y,2.415, mSteel)));
/* Warm pool of light under the desk lamp against the cold tube */
const lampBulb = deco(MB.CreateSphere('lampBulb', {diameter:0.045}, scene));
lampBulb.position.set(0.185,1.125,-2.25); lampBulb.material = mat('bulb', 1,0.9,0.6, {emissiveColor: C3(1,0.85,0.55), disableLighting: true});
const lampL = new BABYLON.PointLight('lampL', V3(0.15,1.08,-2.2), scene);
lampL.diffuse = C3(1,0.78,0.48); lampL.specular = C3(1,0.85,0.6); lampL.intensity = 0.75; lampL.range = 2.4;

try { const glow = new BABYLON.GlowLayer('glow', scene); glow.intensity = 0.35; } catch (e) {}
try {
  const sg = new BABYLON.ShadowGenerator(TOUCH ? 1024 : 2048, tubeLight);
  sg.usePoissonSampling = true; sg.setDarkness(0.42);
  const CAST = /^(cot|tbox|desk|radio(?!Crack)|cab|sh[AB](Side|Board)|stand|coat|bin|iv|lamp|file|poleItem|door|frame|hammerItem|xray|cal|clock)/;
  scene.meshes.forEach(m => { if (CAST.test(m.name)) sg.addShadowCaster(m); });
  ['deskTop','cotMat'].forEach(n => { const m = scene.getMeshByName(n); if (m) m.receiveShadows = true; });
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
const S = {hasDiary:true, hasHammer:false, hasPole:false, hasMagnet:false, combined:false, hasKey:false,
           boxOpen:false, cabOpen:false, drawerOpen:false, radioOn:false, radioHits:0, radioDead:false, tankSeen:false, gotKey:false, held:null, solved:false, busy:false};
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

/* ---------- Radio: no music, only the hiss of a small speaker while it is on ---------- */
const BEAT = 0.44;
let radioOut = null, radioBand = null;
function radioStart(){
  if (!AC) return;
  if (!radioOut) radioBuild();
  radioOut.gain.cancelScheduledValues(AC.currentTime); radioOut.gain.setValueAtTime(0.16, AC.currentTime);
}
function radioBuild(){
  const band = AC.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.7;
  radioOut = AC.createGain(); radioOut.gain.value = 0.16;
  band.connect(radioOut); radioOut.connect(AC.destination);
  const n = AC.sampleRate * 2, buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random()*2 - 1;
  const hiss = AC.createBufferSource(), hg = AC.createGain();
  hiss.buffer = buf; hiss.loop = true; hg.gain.value = 0.05; hiss.connect(hg); hg.connect(band); hiss.start();
  radioBand = band;
}
function radioStop(){
  if (radioOut) { radioOut.gain.cancelScheduledValues(AC.currentTime); radioOut.gain.setValueAtTime(0, AC.currentTime); }
}
/* Lời chạy trong khung thoại khi radio bật, mỗi câu một dòng. Thay lời ở đây. */
const LYRICS = [
  'Những cánh hoa phai tàn thật nhanh, em có bay xa, em có đi xa mãi?',
  'Tháng tư đôi khi thật mong manh để mình nói ra những câu chân thật',
  'Giá như tôi một lần tin em, cô gái tôi thương, nay hóa theo mây gió',
  'Để lại tháng tư ở đó',
  'Và tôi sẽ sống như những gì em từng mong',
  'Và tôi sẽ bước tiếp trên con đường mình đã chọn',
  'Và khi tôi chết sẽ mỉm cười khi gặp em',
  'Khẽ chào cô gái tháng tư của tôi',
  'Những cánh hoa phai tàn thật nhanh, em có bay xa, em có đi xa mãi? ',
  'Tháng tư đôi khi thật mong manh để mình nói ra những câu chân thật',
  'Giá như tôi một lần tin em, cô gái tôi thương, nay hóa theo mây gió',
  'Để lại tháng tư ở đó'
];  
const LINE_MS = BEAT * 12 * 1000;
let lyricRun = 0;
async function radioOn(){
  S.radioOn = true; sfx.click(); sfx.stat();
  mRadioLed.emissiveColor.set(1,0.75,0.2);
  radioStart();
  const run = ++lyricRun, alive = () => run === lyricRun && S.radioOn && !S.radioDead;
  say('Đây là bài nhạc mà ngày xưa anh rất thích, anh còn nhớ không? ...', 'Giang', true);
  await wait(5600);
  for (let i = 0; alive(); i++) {
    if (i && i % LYRICS.length === 0) { sub.textContent = ''; await wait(BEAT * 4000); if (!alive()) break; }
    say(LYRICS[i % LYRICS.length], '♪', true);
    await wait(LINE_MS);
  }
}
function radioOff(){
  const was = S.radioOn;
  S.radioOn = false; lyricRun++; radioStop();
  mRadioLed.emissiveColor.set(0.05,0.05,0.04);
  if (was) { clearInterval(typeTimer); clearTimeout(hideTimer); typeDone = null; sub.textContent = ''; }
}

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
const ITEMS = [['hammer','Cây búa'], ['pole','Gậy móc đồ'], ['magnet','Nam châm'], ['key','Chìa khóa']];
function owned(id){
  if (id === 'hammer') return S.hasHammer;
  if (id === 'pole') return S.hasPole;
  if (id === 'magnet') return S.hasMagnet && !S.combined;
  return S.hasKey;
}
const ICON = {
  hammer: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="21" y="16" width="6" height="28" rx="2" fill="#a8743f" stroke="#4a2f14"/><rect x="8" y="6" width="32" height="12" rx="2" fill="#8d979d" stroke="#2b3136"/><rect x="8" y="6" width="8" height="12" rx="2" fill="#6a757d"/></svg>',
  pole: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44L30 12" stroke="#a8743f" stroke-width="4" stroke-linecap="round"/><path d="M30 12c2-6 11-6 11 1 0 4-4 6-7 4" fill="none" stroke="#c9d1d4" stroke-width="3" stroke-linecap="round"/></svg>',
  polemag: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44L30 12" stroke="#a8743f" stroke-width="4" stroke-linecap="round"/><path d="M30 12c2-6 11-6 11 1 0 4-4 6-7 4" fill="none" stroke="#c9d1d4" stroke-width="3" stroke-linecap="round"/><circle cx="37" cy="9" r="6" fill="#2b2d33" stroke="#9aa3ab" stroke-width="2"/><circle cx="37" cy="9" r="2" fill="#9aa3ab"/></svg>',
  magnet: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="27" rx="16" ry="9" fill="#1b1c20" stroke="#9aa3ab" stroke-width="2"/><ellipse cx="24" cy="22" rx="16" ry="9" fill="#2b2d33" stroke="#9aa3ab" stroke-width="2"/><ellipse cx="24" cy="22" rx="5" ry="3" fill="#0e0f11" stroke="#9aa3ab"/></svg>',
  key: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="14" cy="24" r="8" fill="none" stroke="#e8b45a" stroke-width="4"/><path d="M22 24h20M36 24v8M42 24v6" stroke="#e8b45a" stroke-width="4" stroke-linecap="round"/></svg>',
  diary: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="11" y="6" width="27" height="36" rx="3" fill="#1f3a3d" stroke="#0e1c1e" stroke-width="2"/><rect x="11" y="6" width="5" height="36" fill="#142628"/><rect x="20" y="13" width="14" height="7" rx="1" fill="#e9e2cf"/><path d="M34 7v34" stroke="#d0483f" stroke-width="2"/></svg>'
};
/* Joining: hold the pole, then drag the magnet's slot onto the hook at the head of the pole in your hand */
let drag = null;
function joinMagnet(){
  S.combined = true; sfx.snap(); setHeld('pole');
  say('Cục nam châm hít chặt vào cái móc sắt.');
}
/* where the hook of the pole in hand is on screen (page pixels) */
function hookOnScreen(){
  const hook = handPole.meshes[1]; hook.computeWorldMatrix(true);
  const w = engine.getRenderWidth(), h = engine.getRenderHeight();
  const p = BABYLON.Vector3.Project(hook.getAbsolutePosition(), BABYLON.Matrix.Identity(), scene.getTransformMatrix(), cam.viewport.toGlobal(w, h));
  const r = canvas.getBoundingClientRect();
  return [r.left + p.x * r.width / w, r.top + p.y * r.height / h];
}
function overHook(id, cx, cy){
  if (id !== 'magnet' || S.held !== 'pole' || S.combined) return false;
  const c = hookOnScreen();
  return Math.hypot(cx - c[0], cy - c[1]) < Math.max(60, Math.min(innerWidth, innerHeight) * 0.09);
}
function invDrag(b, id){
  b.dataset.id = id; b.style.touchAction = 'none';
  b.addEventListener('pointerdown', e => {
    if (modal || S.busy || S.solved) return;
    drag = {id:id, src:b, x:e.clientX, y:e.clientY, ghost:null};
    try { b.setPointerCapture(e.pointerId); } catch (_) {}
  });
  b.addEventListener('pointermove', e => {
    if (!drag || drag.src !== b) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
      const g = document.createElement('div'); g.id = 'invGhost'; g.innerHTML = b.querySelector('svg').outerHTML;
      document.body.appendChild(g); drag.ghost = g; b.classList.add('drag');
    }
    if (drag.ghost) {
      drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
      drag.ghost.style.boxShadow = overHook(drag.id, e.clientX, e.clientY) ? '0 0 0 3px #f2b84b, 0 8px 20px rgba(0,0,0,.5)' : '';
    }
  });
  const end = e => {
    if (!drag || drag.src !== b) return;
    const d = drag; drag = null; b.classList.remove('drag');
    if (!d.ghost) return;
    d.ghost.remove(); b._dragged = true; setTimeout(() => { b._dragged = false; }, 0);
    if (e.type !== 'pointerup') return;
    if (overHook(d.id, e.clientX, e.clientY)) joinMagnet();
  };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
}
function invButton(icon, name, note, on, fn, id){
  const b = document.createElement('button');
  b.innerHTML = ICON[icon] + '<span></span><small></small>';
  b.children[1].textContent = name; b.children[2].textContent = note;
  if (on) b.className = 'on';
  b.onclick = () => { b.blur(); if (b._dragged) return; fn(); };
  if (id) invDrag(b, id);
  inv.appendChild(b);
}
function drawInv(){
  inv.textContent = '';
  ITEMS.forEach(it => {
    if (!owned(it[0])) return;
    const on = S.held === it[0], mag = it[0] === 'pole' && S.combined;
    invButton(mag ? 'polemag' : it[0], mag ? 'Gậy gắn nam châm' : it[1], on ? 'đang cầm' : '', on, () => toggleHeld(it[0]), it[0]);
  });
  if (S.hasDiary) invButton('diary', 'Cuốn sổ', 'phím N', false, openDiary);
}
function openDiary(){
  if (!S.hasDiary || modal || S.solved) return;
  sfx.click();
  $('diaryCover').hidden = false; $('diaryPage').hidden = true;
  openModal('diary');
}
function setHeld(id){
  S.held = (id && owned(id)) ? id : null;
  handHammer.node.setEnabled(S.held === 'hammer');
  handPole.node.setEnabled(S.held === 'pole'); handPole.mag.setEnabled(S.combined);
  handMagnet.setEnabled(S.held === 'magnet');
  handKey.node.setEnabled(S.held === 'key');
  drawInv();
}
function toggleHeld(id){
  if (!owned(id) || S.solved || modal || S.busy) return;
  sfx.click(); setHeld(S.held === id ? null : id);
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

/* ---------- Tweens, debris, ambient motion ---------- */
const tweens = [], debris = [];
function tween(ms, fn, done){ tweens.push({t:0, ms:ms, fn:fn, done:done}); }
const tw = (ms, fn) => new Promise(res => tween(ms, fn, res));
let flick = 1, clockT = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime();
  walk(dt);
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; w.t += dt;
    const k = Math.min(1, w.t / w.ms);
    w.fn(k*k*(3 - 2*k));
    if (k >= 1) { tweens.splice(i,1); if (w.done) w.done(); }
  }
  for (let i = debris.length - 1; i >= 0; i--) {
    const s = debris[i]; s.v.y -= 9.8 * dt / 1000;
    s.m.position.addInPlace(s.v.scale(dt / 1000));
    s.m.rotation.x += 0.2; s.m.rotation.z += 0.15;
    if (s.m.position.y < s.floor) { s.m.position.y = s.floor; debris.splice(i,1); }
  }
  if (Math.random() < 0.006) flick = 0.6;
  flick += (1 - flick) * 0.2;
  tubeLight.intensity = 0.85 * flick; mTube.emissiveColor.set(0.92*flick, 0.98*flick, flick);
  const t = Date.now() / 1000;
  fish.position.set(TANK.x + Math.sin(t*0.5)*0.22, TANK.y0 + 0.25 + Math.sin(t*0.9)*0.05, TANK.z + Math.cos(t*0.5)*0.06);
  fish.rotation.y = Math.cos(t*0.5) > 0 ? 0 : Math.PI;
  mLed.emissiveColor.r = (Date.now() % 1400 < 700) ? 1 : 0.12;
  const on = S.radioOn && !S.radioDead;
  notes.forEach((n, i) => {
    const q = (t * 0.3 + i / notes.length) % 1;
    n.visibility = on ? Math.sin(q * Math.PI) : 0;
    n.position.set(-0.4 + Math.sin(i * 2.3 + q * 5) * 0.09 + (i - 2) * 0.03, 0.98 + q * 0.6, -2.1 + q * 0.12);
    n.rotation.z = Math.sin(t * 1.5 + i) * 0.25;
  });
  strokes.visibility = on ? 0.55 + 0.45 * Math.sin(t / BEAT * Math.PI) : 0;
  cam.position.y = 1.6;
});

/* ---------- Actions ---------- */
const HAM_Y = () => handHammer.node.position.y;
let hamY = 0;
async function swing(){
  const n = handHammer.node; hamY = HAM_Y();
  /* Raise it high over the shoulder, hang for a beat, then bring it down */
  await tw(420, k => { n.rotation.x = HAM_REST - 1.75*k; n.position.y = hamY + 0.24*k; n.position.z = 0.5 - 0.06*k; });
  await wait(90);
  await tw(130, k => { n.rotation.x = HAM_REST - 1.75 + 2.6*k; n.position.y = hamY + 0.24 - 0.3*k; n.position.z = 0.44 + 0.2*k; });
}
async function unswing(){
  const n = handHammer.node;
  await wait(110);
  await tw(460, k => { n.rotation.x = HAM_REST + 0.85 - 0.85*k; n.position.y = hamY - 0.06 + 0.06*k; n.position.z = 0.64 - 0.14*k; });
}
function kick(a){ const r0 = cam.rotation.x; tween(160, k => { cam.rotation.x = r0 + Math.sin(k * Math.PI) * a; }); }
/* While the hammer is in hand every click is a blow */
async function hammerHit(t, p){
  S.busy = true;
  await swing();
  const id = t && (p.distance <= 3.2 || FAR[t.id]) ? t.id : null;
  if (!t || p.distance > 3.2) noise(0.12,500,0.05);
  else if ((id === 'radio' || id === 'rnote') && !S.radioDead) radioHit();
  else if (id === 'tank') say('Cao quá, búa không với tới.');
  else { kick(0.006); tone(120,0.12,'triangle',0.1); noise(0.08,1400,0.16); }
  await unswing();
  S.busy = false;
}
function radioHit(){
  S.radioHits++;
  kick(0.012);
  if (S.radioHits >= 3) { smashRadio(); return; }
  const big = S.radioHits === 2;
  cracks[0].setEnabled(!big); cracks[1].setEnabled(big);
  noise(0.1,2600,0.3,'highpass'); tone(160,0.14,'triangle',0.12); tone(big ? 520 : 780,0.07,'square',0.04,0.02);
  if (S.radioOn) sfx.stat();
  const y0 = radio.position.y, tilt = big ? 0.035 : 0.012;
  tween(220, k => { radio.position.y = y0 + Math.sin(k * Math.PI) * 0.012; radio.rotation.z = tilt * k; });
  if (big) { radioAnt.rotation.z = -0.55; }
}
function smashRadio(){
  S.radioDead = true; radioOff(); sfx.smash();
  const fl = $('flash'); fl.style.transition = 'none'; fl.style.opacity = '0.25';
  setTimeout(() => { fl.style.transition = 'opacity .4s'; fl.style.opacity = '0'; }, 40);
  radio.getChildMeshes().forEach(m => m.setEnabled(false));
  /* Wreck: the cracked case stays on the desk, splinters fly */
  const w = [['wreckA',0.2,0.1,0.11, -0.4,0.84,-2.21, mRadio, 0.3], ['wreckB',0.15,0.07,0.1, -0.2,0.82,-2.24, mRadio, -0.5], ['wreckC',0.12,0.006,0.09, -0.3,0.79,-2.1, mPaper, 0.8]];
  w.forEach(d => { const m = box(d[0], d[1],d[2],d[3], d[4],d[5],d[6], d[7], false); m.rotation.y = d[8]; m.rotation.z = d[8]*0.4; tag(m, 'radio', 'Chiếc radio vỡ'); });
  for (let i = 0; i < 12; i++) {
    const m = box('chip'+i, 0.02 + Math.random()*0.04,0.006,0.02 + Math.random()*0.03, -0.3,0.9,-2.2, i % 3 ? mRadio : mGrille, false);
    m.isPickable = false;
    debris.push({m:m, v:V3((Math.random()-0.5)*1.6, 0.6 + Math.random()*1.2, Math.random()*1.3), floor: 0.012});
  }
  magnetItem.setEnabled(true); magnetItem.position.set(-0.3,0.9,-2.15);
  debris.push({m:magnetItem, v:V3(0.25,0.9,0.5), floor: 0.797});
  setTimeout(() => { magnetItem.rotation.set(0,0,0); tone(900,0.05,'triangle',0.05); }, 420);
}
/* Magnet on the pole: pull the key up the inside of the glass and out through the lid slot */
async function fishKey(){
  S.busy = true; modal = true; cam.detachControl(); hover.style.opacity = '0';
  setHeld(null);
  const fwd = cam.getDirection(V3(0,0,1)); fwd.y = 0; fwd.normalize();
  const base = cam.position.add(fwd.scale(0.25)).add(V3(0.12,-0.75,0));
  const place = tip => { wPole.position.copyFrom(tip); wPole.lookAt(tip.add(tip.subtract(base))); };
  const lerp = (a, b, k) => BABYLON.Vector3.Lerp(a, b, k);
  const gx = KEY0.x + 0.03, out = tankFront + 0.016, inn = tankFront - 0.022;
  const p0 = base.add(V3(0,1.0,0.1)), p1 = V3(gx, tankBottom + 0.05, out), p2 = V3(gx, TANK.y0 + TANK.h - 0.03, out);
  const p3 = V3(gx, TANK.y0 + TANK.h + 0.03, out + 0.05), p4 = V3(gx, 1.75, tankFront + 0.5);
  wPole.setEnabled(true); place(p0);
  await tw(900, k => place(lerp(p0, p1, k)));
  sfx.tap();
  /* The key jumps to the glass */
  const k0 = tankKey.position.clone(), k1 = V3(gx, tankBottom + 0.05, inn);
  await wait(250);
  await tw(220, k => { tankKey.position = lerp(k0, k1, k); tankKey.rotation.z = 0.25 + (Math.PI/2 - 0.25)*k; });
  sfx.snap();
  await wait(350);
  await tw(1500, k => { const t = lerp(p1, p2, k); place(t); tankKey.position.set(gx, t.y, inn); });
  tone(1700,0.05,'triangle',0.05);
  await tw(450, k => { const t = lerp(p2, p3, k); place(t); tankKey.position.set(gx, t.y - 0.01*k, inn + (out - inn - 0.03)*k); });
  await tw(1000, k => { const t = lerp(p3, p4, k); place(t); tankKey.position.set(t.x, t.y, t.z - 0.03); });
  wPole.setEnabled(false); tankKey.setEnabled(false);
  S.gotKey = true; S.hasKey = true; sfx.pick();
  modal = false; S.busy = false; cam.attachControl(canvas, true);
  setHeld('key');
  say('Chiếc chìa khóa trượt dọc mặt kính, chui qua khe trên nắp rồi rơi vào tay mình.');
}

function nearTank(){ return Math.hypot(cam.position.x - TANK.x, cam.position.z - tankFront) < 1.7; }
function use(id){
  switch (id) {
    case 'cot': say('Một chiếc giường sắt. Nệm vẫn còn ấm.'); break;
    case 'iv': say('Túi dịch truyền đã cạn. Mình sờ lên tay, có một vết kim.'); break;
    case 'desk': say('Bàn làm việc của ai đó.'); break;
    case 'drawer': {
      const open = !S.drawerOpen, z0 = drawer.position.z, z1 = -2.1 + (open ? 0.36 : 0);
      S.drawerOpen = open; noise(0.3,500,0.12);
      tween(420, k => { drawer.position.z = z0 + (z1 - z0) * k; });
      if (open) say('Ngăn kéo trống.');
      break;
    }
    case 'file': sfx.click(); openModal('filep'); break;
    case 'shelf': say('Hàng trăm tập bệnh án, xếp theo số.'); break;
    case 'bin': say('Thùng rác trống.'); break;
    case 'cab':
      if (S.cabOpen) say(S.hasPole ? 'Trong tủ chỉ còn mấy tập hồ sơ cũ.' : 'Mấy tập hồ sơ cũ, và một cây gậy dựng trong góc.');
      else {
        S.cabOpen = true; sfx.metal();
        tween(900, k => { cabHinge[0].rotation.y = -1.85 * k; cabHinge[1].rotation.y = 1.85 * k; });
      }
      break;
    case 'coat': say('Một chiếc áo blouse trắng. Không có bảng tên.'); break;
    case 'xray': say('Phim chụp sọ. Có một đốm trắng bên thái dương.'); break;
    case 'clock': say('Đồng hồ đã chết. Kim dừng ở một giờ.'); break;
    case 'cal': say('Ngày ' + TOMORROW.getDate() + ' tháng ' + (TOMORROW.getMonth()+1) + '. Mình không nhớ gì về ngày hôm qua.'); break;
    case 'speaker': say('Một cái loa gắn trên trần. Nó đang im lặng.'); break;
    case 'cctv': say('Một cái camera. Đèn đỏ vẫn nhấp nháy.'); break;
    case 'radio':
      if (S.radioDead) say('Chỉ còn một đống gỗ vụn và dây đồng.');
      else if (S.radioOn) { sfx.click(); radioOff(); }
      else radioOn();
      break;
    case 'rnote':
      say('Mẩu giấy dán trên nắp radio: “Tháng 4 là lời nói dối của em.”');
      break;
    case 'magnetItem':
      S.hasMagnet = true; magnetItem.setEnabled(false); sfx.pick(); setHeld('magnet');
      say('Một cục nam châm tròn, rơi ra từ cái loa của radio.');
      break;
    case 'tbox':
      if (!S.boxOpen) { sfx.click(); openModal('ringp'); }
      else if (!S.hasHammer) use('hammerItem');
      else say('Hộp đồ nghề trống.');
      break;
    case 'hammerItem':
      S.hasHammer = true; hammerItem.setEnabled(false); sfx.pick(); setHeld('hammer');
      say('Một cây búa. Cầm khá đầm tay.');
      break;
    case 'poleItem':
      S.hasPole = true; poleItem.setEnabled(false); sfx.pick(); setHeld('pole');
      say('Một cây gậy móc đồ, đầu có cái móc bằng kim loại.');
      break;
    case 'tank':
      if (S.gotKey) say('Trong bể chỉ còn con cá.');
      else if (S.held === 'pole' && S.combined) { if (nearTank()) fishKey(); else say('Xa quá. Phải lại gần hơn.'); }
      else if (S.held === 'pole') { sfx.tap(); say('Cái móc không lọt qua khe hẹp trên nắp bể.'); }
      else if (S.held === 'hammer') say('Cao quá, búa không với tới.');
      else if (!S.tankSeen) { S.tankSeen = true; say('Một bể cá thủy tinh đặt tít trên nóc tủ. Dưới đáy có một chiếc chìa khóa.'); }
      else say('Cao quá, không với tới.');
      break;
    case 'door':
      if (S.solved) break;
      if (S.held === 'key') win();
      else { sfx.lock(); say('Cửa khoá, cần có chìa.'); }
      break;
  }
}

/* ---------- Pointer ---------- */
const hover = $('hover');
const FAR = {tank:1, speaker:1, cctv:1, clock:1};
function findTag(mesh){ let m = mesh; while (m) { if (m.metadata && m.metadata.id) return m.metadata; m = m.parent; } return null; }
let downX = 0, downY = 0;
scene.onPointerObservable.add(pi => {
  if (modal) return;
  const T = BABYLON.PointerEventTypes;
  if (pi.type === T.POINTERDOWN) { downX = scene.pointerX; downY = scene.pointerY; return; }
  if (pi.type !== T.POINTERMOVE && pi.type !== T.POINTERUP) return;
  const p = scene.pick(scene.pointerX, scene.pointerY);
  const t = (p && p.hit) ? findTag(p.pickedMesh) : null;
  if (pi.type === T.POINTERMOVE) {
    hover.textContent = t ? t.label : '';
    hover.style.opacity = t ? '1' : '0';
    canvas.style.cursor = t ? 'pointer' : 'grab';
    return;
  }
  if (Math.hypot(scene.pointerX - downX, scene.pointerY - downY) > 8) return;
  if (S.busy) return;
  if (S.held === 'hammer') { hammerHit(t, p); return; }
  if (!t) return;
  if (p.distance > 3.2 && !FAR[t.id]) { say('Xa quá. Phải lại gần hơn.'); return; }
  use(t.id);
});

/* ---------- Modals ---------- */
function openModal(id){ modal = true; cam.detachControl(); hover.style.opacity = '0'; $(id).hidden = false; }
function closeModal(id){ $(id).hidden = true; modal = false; cam.attachControl(canvas, true); canvas.focus(); }
$('ringClose').onclick = () => closeModal('ringp');
$('fileClose').onclick = () => closeModal('filep');
$('diaryCover').onclick = () => { $('diaryCover').hidden = true; $('diaryPage').hidden = false; $('diaryText').focus(); };
$('diaryClose').onclick = () => {
  closeModal('diary');
  if (!S.diarySeen) { S.diarySeen = true; say('Trang đầu đã bị xé mất.'); }
};

/* ---------- Toolbox lock: three rings, turn each until the picture lines up ---------- */
const RING_R = [[40,74],[74,108],[108,140]];
const ringRot = [3, 6, 5], ringEls = [];
let ringDone = false;
function ringMsg(t){ $('ringMsg').textContent = t || ''; }
function ringTurn(i){
  if (ringDone) return;
  ringRot[i]++; noise(0.07, 1100, 0.1);
  ringEls[i].style.transform = 'rotate(' + ringRot[i]*45 + 'deg)';
  if (ringRot.every(r => r % 8 === 0)) {
    ringDone = true;
    setTimeout(() => { sfx.metal(); ringMsg('Cạch. Ổ khóa bật ra.'); }, 300);
    setTimeout(() => {
      closeModal('ringp'); S.boxOpen = true; sfx.ok(); hammerItem.setEnabled(true);
      tween(600, k => { tLid.rotation.x = -1.9 * k; });
      say('Nắp hộp bật mở. Bên trong có một cây búa.');
    }, 1300);
  }
}
(function(){
  const NS = 'http://www.w3.org/2000/svg', svg = $('ringSvg');
  const circ = r => 'M' + (150-r) + ',150a' + r + ',' + r + ' 0 1,0 ' + 2*r + ',0a' + r + ',' + r + ' 0 1,0 ' + (-2*r) + ',0z';
  const PIC =
    '<polyline points="6,150 62,150 76,150 86,126 98,150 136,150 164,150 178,150 190,92 204,200 216,150 250,150 294,150" fill="none" stroke="#b3372f" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<path d="M150,108V22M150,16l-15,22h30z" fill="#23455a" stroke="#23455a" stroke-width="7" stroke-linejoin="round"/>' +
    '<circle cx="150" cy="262" r="9" fill="#23455a"/><circle cx="150" cy="226" r="6" fill="#23455a"/><circle cx="150" cy="196" r="4" fill="#23455a"/>';
  let defs = '';
  RING_R.forEach((r, i) => { defs += '<clipPath id="rc' + i + '"><path clip-rule="evenodd" d="' + circ(r[1]) + circ(r[0]) + '"/></clipPath>'; });
  defs += '<clipPath id="rcc"><circle cx="150" cy="150" r="40"/></clipPath>';
  svg.innerHTML = '<defs>' + defs + '</defs><circle cx="150" cy="150" r="147" fill="#3b2f1d" stroke="#1d1509" stroke-width="3"/>';
  const TONE = ['#e2d9c2','#efe8d6','#e2d9c2'];
  RING_R.forEach((r, i) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('clip-path', 'url(#rc' + i + ')');
    const inner = document.createElementNS(NS, 'g');
    inner.setAttribute('class', 'ring');
    inner.innerHTML = '<circle cx="150" cy="150" r="' + r[1] + '" fill="' + TONE[i] + '"/>' + PIC;
    inner.style.transform = 'rotate(' + ringRot[i]*45 + 'deg)';
    g.appendChild(inner); svg.appendChild(g); ringEls.push(inner);
  });
  const c = document.createElementNS(NS, 'g');
  c.setAttribute('clip-path', 'url(#rcc)');
  c.innerHTML = '<circle cx="150" cy="150" r="40" fill="#efe8d6"/>' + PIC;
  svg.appendChild(c);
  [40,74,108,140].forEach(r => { const o = document.createElementNS(NS, 'circle'); o.setAttribute('cx',150); o.setAttribute('cy',150); o.setAttribute('r',r); o.setAttribute('fill','none'); o.setAttribute('stroke','#3b2f1d'); o.setAttribute('stroke-width','3'); svg.appendChild(o); });
  RING_R.forEach((r, i) => {
    const h = document.createElementNS(NS, 'circle');
    h.setAttribute('cx',150); h.setAttribute('cy',150); h.setAttribute('r',(r[0]+r[1])/2);
    h.setAttribute('fill','none'); h.setAttribute('stroke','transparent'); h.setAttribute('stroke-width', r[1]-r[0]);
    h.setAttribute('class','hit'); h.setAttribute('pointer-events','stroke'); h.setAttribute('tabindex','0'); h.setAttribute('role','button');
    h.setAttribute('aria-label', 'Xoay vòng ' + ['trong','giữa','ngoài'][i]);
    h.addEventListener('click', () => ringTurn(i));
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ringTurn(i); } });
    svg.appendChild(h);
  });
})();
window.addEventListener('keydown', e => { if (e.key !== 'Escape') return; ['ringp','filep'].forEach(id => { if (!$(id).hidden) closeModal(id); }); });

/* ---------- Ending ---------- */
async function win(){
  S.solved = true; S.busy = true; setHeld(null);
  modal = true; cam.detachControl(); hover.style.opacity = '0';
  document.body.classList.add('ending'); $('help').hidden = true;
  /* Step up to the lock, push the key in, then turn it */
  const LOCK = V3(1.23,0.95,2.36), p0 = cam.position.clone(), p1 = V3(1.32,1.6,1.55);
  const r0 = cam.rotation.clone(); cam.position.copyFrom(p1); cam.setTarget(LOCK);
  const r1 = cam.rotation.clone(); cam.position.copyFrom(p0); cam.rotation.copyFrom(r0);
  let dy = r1.y - r0.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  await tw(800, k => { BABYLON.Vector3.LerpToRef(p0, p1, k, cam.position); cam.rotation.x = r0.x + (r1.x - r0.x) * k; cam.rotation.y = r0.y + dy * k; });
  doorKey.setEnabled(true); doorKey.position.z = -0.3;
  await tw(600, k => { doorKey.position.z = -0.3 + 0.16 * k; });
  await wait(150);
  await tw(260, k => { doorKey.position.z = -0.14 + 0.065 * k; });
  sfx.snap(); await wait(350);
  sfx.lock();
  await tw(500, k => { doorKey.rotation.z = -Math.PI/2 * k; });
  sfx.ok(); await wait(500);
  sfx.door();
  door.checkCollisions = false; exitGlow.setEnabled(true);
  tween(1600, k => { hinge.rotation.y = -1.25 * k; });
  say('Chìa khóa vừa khít. Cánh cửa mở ra.');
  await wait(4000);
  const lines = [
    'Mở được rồi à. Nhanh hơn hôm qua đấy, thanh tra.',
    'Ngươi cảm thấy thế nào khi tự tay đập nát món quà mà cô người yêu tặng?',
    'Hãy nhớ rằng kí ức và kỉ niệm là những thứ người ta dễ lãng quên nhất, haha.'
  ];
  for (const l of lines) { sfx.stat(); say(l, 'Ngài J', true); await nextLine(); }
  sub.textContent = '';
  say('Hắn nói như thể mình đã ở đây rất nhiều lần rồi…');
  await wait(4200);
  $('fade').style.opacity = '1';
  await wait(2400);
  sub.textContent = '';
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
  say('Lại một căn phòng lạ. Mình đã ngủ bao lâu rồi?');
  setTimeout(() => { $('help').style.transition = 'opacity 2s'; $('help').style.opacity = '0.35'; }, 15000);
};

/* Keep held items inside the frame on narrow (portrait) screens */
const HELD = [[handHammer.node, 0.24, -0.26], [handPole.node, 0.3, -0.62], [handMagnet, 0.2, -0.17], [handKey.node, 0.17, -0.15]];
function fitHeld(){
  const th = Math.tan(cam.fov / 2) * engine.getAspectRatio(cam);
  const narrow = th < 0.8;
  HELD.forEach(([m, x, y]) => {
    m.position.x = Math.min(x, m.position.z * th * 0.5);
    m.position.y = narrow ? y * 0.8 : y;
  });
}
fitHeld();
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => { engine.resize(); fitHeld(); });
})();
