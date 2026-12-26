// 24/12: mặt chất 3D, vẽ bằng thông số (mí, mày, tròng, miệng trượt mềm giữa các nét). Bật: &mm=1
import * as T from 'three';
import {khauHinh} from './khau_hinh.js';import {vienMieng} from './mieng_khoi.js';import {taoDien} from './dien_mat.js';
const W=1400,H=1500;
// tren: mí trên mở 0..1.2 | duoi: mí dưới đẩy lên 0..1 | ng: mí nghiêng (+ = đầu trong cụp: giận, - = đầu ngoài cụp: buồn)
// my: mày cao(+)/thấp | mn: mày nghiêng (+ = đầu trong hạ) | ml: lệch mày phải | tr: cỡ tròng | gx,gy: hướng nhìn | mc: khoé miệng (+ cười) | mw: rộng miệng | mx: lệch khoé | mo: há sẵn
// ph: mí trên phẳng ngang 0..1 (nghi ngờ / quyết đoán như mẫu 2D)
// cg: mắt cười cong híp 0..1
const DO_LUOI=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('luoi')==='do';
const BO_LUOI=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('luoi')==='0'; // 25/12 bỏ lưỡi hồng: đục chấm da trong lòng miệng
const SONG_=Math.min(1,(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('song'))||0)/2); // 25/12 &song=1|2: mặt 'có hồn' (user: mặt lì, đơ). 0 = y bản cũ
const B0_={tren:.76,duoi:.05,ng:-.04,ph:0,cg:0,my:4,mn:-.06,ml:0,tr:1,gx:0,gy:0,mc:.10,mw:.92,mx:0,mo:0,ma:.7,mk:0,mt:0};
const NET_={
 binh:{},
 lang:{tren:.74,my:14,mn:-.16,mc:.12,mw:.86,gy:-.03},
 nghi:{tren:.63,ph:.20,duoi:.14,ng:.02,my:-2,mn:.14,ml:30,mc:-.04,mw:.78,mx:.08},
 quyet:{tren:.70,ph:.10,duoi:.12,ng:.10,my:-12,mn:.40,mc:.02,mw:.88},
 buon:{tren:.68,duoi:.05,ng:-.30,my:12,mn:-.80,mc:-.50,mw:.72,gy:.14},
 giat:{tren:1.02,duoi:-.08,my:50,mn:-.12,tr:.80,mc:0,mw:.42,mo:.78},
 lo:{tren:.88,duoi:.05,ng:-.16,my:26,mn:-.74,tr:.90,mc:-.38,mw:.66},
 vui:{tren:.80,duoi:.2,cg:1,my:26,mn:-.16,mc:.55,mw:1.0,mo:.34,ma:1},
 xuong:{tren:.46,duoi:0,my:0,gy:.80,mc:.04,mw:.86}};
const DANG={hiraku:{mat:[412,1038],ym:790,rx:170*(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('ngang')||1),ry:172*(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('cao')||1),trong:['#1f0d07','#5a2f17','#8a5a33'],may:'#1b1413',ymay:584,mui:[722,1086],mieng:[724,1240]},
 // Gà: mắt tròn to nằm giữa tròng kính, tròng nâu đen, mày mảnh, miệng nhỏ; khù khờ nên mí mở, nét nào cũng tròn hơn Hiraku
 ga:{mat:[447,997],ym:700,rx:166,ry:132,toi:1,may:'#1b1413',ymay:500,Lm:120,dm:40,mui:[722,960],mieng:[722,1130],yma:935,
  nen:{tren:.92,duoi:-.02,ng:0,my:2,mn:-.14,tr:.92,mc:.04,mw:.70,ma:.8},
  net:{lang:{tren:.86,my:10,mn:-.2,mw:.62},nghi:{tren:.74,duoi:.10,my:-2,mn:.14,ml:22,mc:-.05,mw:.6,mx:.06},giat:{tren:1.10,duoi:-.10,my:26,mn:-.2,tr:.74,mc:0,mw:.40,mo:.78},
   tuoi:{tren:.94,duoi:.12,my:16,mn:-.18,mc:.42,mw:.84,ma:1},cuoi:{tren:.80,duoi:.2,cg:1,my:20,mn:-.16,mc:.55,mw:.9,mo:.34,ma:1},
   lo_nhe:{tren:.90,ng:-.10,my:14,mn:-.55,mc:-.24,mw:.60},so:{tren:1.06,duoi:-.06,ng:-.10,my:22,mn:-.75,tr:.76,mc:-.35,mw:.62,mo:.22},
   ngu:{tren:.05,my:0,mc:.05,mw:.6}}}};
// 24/12 Gà mặt khối: mọi số đo từ web/mat/ga/binh.png (mắt 208x214, mày nét cong mảnh, miệng rộng 212). gm = bản dùng khi khoi
const GA3={...DANG.ga,mat:[454,988],ym:741,rx:110,ry:112,tron:1,anMay:0,ymay:452,mui:[720,962],mieng:[720,1112],yma:935,trK:.70,lech:3,haT:30,cao:1.05,YK:470,
 TR:[[-128,32],[-85,10],[-40,-7],[5,-15],[50,-14],[100,-1],[148,24]],DU:[[-124,44],[-85,32],[-40,20],[5,14],[50,14],[100,21],[146,31]],
 nen:{tren:.90,duoi:-.02,ng:0,my:0,mn:0,tr:1,mc:-.10,mw:.57,ma:.8},
 net:{gian:{tren:.52,ph:.5,duoi:.26,my:12,mk:20,mn:1.25,tr:.80,mc:1.15,mw:1.12,ma:1},/* cười gian, trailer */binh:{},lang:{tren:.96,my:30,mn:-.22,mc:.14,mw:.52},nghi:{tren:.34,ph:.9,duoi:.10,my:0,mk:14,ml:52,mn:.16,mc:-.05,mw:.56,mx:.5},
  quyet:{tren:.50,ph:.8,duoi:.1,ng:.12,my:22,mn:.42,mc:-.2,mw:.5},buon:{tren:.56,duoi:.02,ng:-.45,my:14,mn:-1.4,mc:-.8,mw:.48,gy:.16},
  giat:{tren:1.06,duoi:-.10,my:56,mn:-.2,tr:.50,mc:0,mw:.36,mo:.70},so:{tren:1.04,duoi:-.06,my:34,mn:-1.4,tr:.44,mc:-.5,mw:.52,mo:.12},
  lo:{tren:.98,ng:-.12,my:30,mn:-1.3,tr:.70,mc:-.45,mw:.48,mo:.10},lo_nhe:{tren:.80,ng:-.25,my:18,mn:-1.0,tr:.92,mc:-.45,mw:.50},
  tuoi:{tren:.92,duoi:.14,my:26,mn:-.14,mc:.60,mw:.74,ma:1},vui:{tren:.80,duoi:.2,cg:1,my:34,mn:-.14,mc:.85,mw:.98,mo:.44,ma:1.1},cuoi:{tren:.80,duoi:.2,cg:1,my:34,mn:-.14,mc:.85,mw:.98,mo:.44,ma:1.1},
  xuong:{tren:.62,gy:.42,mn:0},ngu:{tren:.05,my:0,mc:-.05,mw:.5}}};
// &gk: kiểu mặt Gà. 0 = sát bản 2D (user chê xấu); 1 mắt to + tròng nâu có hồn; 2 như 1, mắt to hơn nữa; 3 như 1 nhưng mí hơi hạ, hiền
{const gk=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('gk')??3),K=[null,{rx:134,ry:134,ym:735,trK:.88,haT:14,day:2.0},{rx:152,ry:150,ym:730,trK:1.02,haT:12,day:2.3},{rx:112,ry:112,ym:739,trK:.736,haT:22,cao:1,mat:[454,988],lech:0,day:2.0,mi:.90,sat:1}][gk];
 if(K){Object.assign(GA3,{mat:[452,990],lech:12,cao:1.1},K,{toi:0,mau:['#654535','#483022','#2c1b13','#120a07'],ymay:440});GA3.DU=GA3.DU.map(([x,y],i)=>[x,GA3.TR[i][1]+(y-GA3.TR[i][1])*K.day*.8]);
  GA3.nen.ma=1.3;if(K.mi)GA3.nen.tren=K.mi;Object.assign(GA3.net.giat,{tr:.66});Object.assign(GA3.net.so,{tr:.62,mo:.32,mw:.46,mc:-.12});Object.assign(GA3.net.lo,{tr:.80});Object.assign(GA3.net.lang,{tren:.98,my:44,mc:.30,mw:.50});Object.assign(GA3,{mRong:.68,mCao:.74});Object.assign(GA3.net.giat,{mw:.84,mo:.98});Object.assign(GA3.net.so,{mw:.80,mo:.36});for(const k of['vui','cuoi'])Object.assign(GA3.net[k],{mw:1.55,mo:.50});{const f=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('gtr')||.82);GA3.trK*=f;GA3.haT-=(1-f)*22}if(K.sat){GA3.net.giat.tr=GA3.net.so.tr=.52;GA3.net.lo.tr=.70}}}
// 24/12 NAM: đo từ web/mat/nam/binh.png — mắt hẹp 221x107, tròng xanh rêu 112, mày ngắn dày, quầng mắt mệt, miệng 150
const NAM3={mat:[388,1055],ym:745,rx:114,ry:66,cT:1,cB:.6,tron:1,sat:1,ymay:590,mui:[714,1000],mieng:[721,1090],yma:935,trK:.55,lech:21,haT:-8,cao:1.03,YK:520,mRong:.76,mCao:.85,quang:1,may:'#1b1413',trong:['#1f0d07','#5a2f17','#8a5a33'],
 mau:['#7f936f','#596d4c','#374730','#0f140d'],tho:'150,176,128',
 TR:[[-114,-17],[-90,-19],[-65,-21],[-41,-21],[-17,-20],[8,-18],[32,-15],[56,-11],[80,-6],[105,0],[129,7]],DU:[[-112,17],[-90,20],[-65,18],[-41,17],[-17,15],[8,14],[32,13],[56,11],[80,10],[105,10],[129,11]],
 nen:{tren:.90,duoi:0,ng:0,my:0,mn:0,tr:1,mc:-.10,mw:.43,ma:0},
 net:{binh:{},lang:{tren:.98,my:24,mn:-.15,mw:.42},nghi:{tren:.66,ph:.5,my:0,mk:6,ml:34,mn:.18,mc:-.05,mw:.42,mx:.4},quyet:{tren:.70,ph:.5,ng:.12,mk:12,mn:.6,mc:-.2,mw:.40},
  buon:{tren:.74,ng:-.18,my:12,mn:-1.0,mc:-.7,mw:.40,gy:.15},giat:{tren:1.34,duoi:-.55,my:44,mn:-.15,tr:.78,mc:0,mw:.80,mo:.55},lo:{tren:1.12,duoi:-.22,ng:-.10,my:26,mn:-.95,tr:.92,mc:-.5,mw:.70,mo:.12},so:{tren:1.22,duoi:-.40,ng:-.08,my:34,mn:-1.0,tr:.80,mc:-.4,mw:.75,mo:.28},
  vui:{tren:.80,duoi:.2,cg:1,my:26,mn:-.1,mc:.8,mw:1.3,mo:.42,ma:.8},xuong:{tren:.60,gy:.40}}};
// 24/12 VY: đo từ web/mat/vy/binh.png — mắt cao 280x323, tròng đen dài dọc 144, mày mảnh cong, 3 sợi mi, miệng cười mỉm rộng 245
const VY3={mat:[373,1027],ym:698,rx:152,ry:152,cT:.98,cB:.96,tron:1,vien:1,ymay:423,mui:[712,985],mieng:[720,1120],yma:920,trK:.86,lech:20,haT:8,cao:1.22,YK:440,mRong:.60,mCao:.98,longMi:1,may:'#1b1413',trong:['#1f0d07','#5a2f17','#8a5a33'],
 mau:['#6e4129','#432516','#20110b','#0a0504'],tho:'150,96,62',catMay:[0,.45],
 TR:[[-130,0],[-101,-12],[-71,-19],[-42,-23],[-13,-24],[17,-22],[46,-17],[75,-8],[104,5],[134,21],[163,41]],DU:[[-128,14],[-101,10],[-71,3],[-42,-2],[-13,-3],[17,0],[46,6],[75,15],[104,28],[134,44],[163,54]],
 nen:{tren:.76,duoi:.08,ng:.05,my:0,mn:0,tr:1,mc:.42,mw:.66,ma:.7},
 net:{binh:{},lang:{tren:.86,my:20,mn:-.1,mc:.2,mw:.56},nghi:{tren:.78,my:4,mn:.1,ml:24,mc:.12,mw:.6,mx:.2},nghi_ngo:{tren:.42,ph:.8,my:0,ml:46,mn:.12,mc:.2,mw:.56,mx:.5},quyet:{tren:.60,ph:.6,ng:.12,mk:10,mn:.6,mc:-.2,mw:.44},
  buon:{tren:.66,ng:-.30,my:12,mn:-1.2,mc:-.7,mw:.36,gy:.08},khoc:{tren:.60,ng:-.36,my:20,mn:-1.5,mc:-.9,mw:.42,gy:.10,duoi:.10},ru:{tren:.46,duoi:.04,gy:.22,my:12,mn:-.3,mc:.45,mw:.6,ma:.9},
  giat:{tren:1.06,duoi:-.06,my:44,mn:-.1,tr:.68,mc:0,mw:.80,mo:.70},so:{tren:1.04,duoi:-.04,my:28,mn:-1.2,tr:.60,mc:-.4,mw:.7,mo:.24},lo:{tren:.98,ng:-.1,my:24,mn:-1.1,tr:.85,mc:-.4,mw:.46,mo:.08},
  vui:{tren:.80,duoi:.2,cg:1,my:26,mn:-.1,mc:.85,mw:1.25,mo:.40,ma:1.2},cuoi:{tren:.80,duoi:.2,cg:1,my:30,mn:-.1,mc:.9,mw:1.5,mo:.55,ma:1.2},xuong:{tren:.55,gy:.32}}};
// 25/12 THÉP: user chọn cách 1 — mắt thật nhưng nhỏ + hẹp dưới mày rậm; mày + ria giữ dáng 2D (đo từ web/mat/thep/binh.png), ria dựng khối
const THEP3={mat:[493,945],ym:697,rx:64,ry:40,cT:1,cB:.72,tron:1,sat:1,ymay:503,mui:[716,880],mieng:[712,1062],yma:900,ung:0,trK:.36,lech:4,haT:-2,cao:1.02,YK:450,mRong:.66,mCao:.80,may:'#141211',trong:['#1f0d07','#5a2f17','#8a5a33'],
 mau:['#4a3526','#33241a','#1d1410','#0a0706'],tho:'120,92,70',
 TR:[[-122,-17],[-60,-29],[0,-40],[60,-51],[120,-62],[180,-74],[240,-85],[272,-88]],DU:[[-122,94],[-60,82],[0,71],[60,60],[120,49],[180,38],[240,27],[272,18]],
 mayRam:1,RIA:[[302,1079,1103],[330,1004,1097],[358,960,1076],[386,931,1059],[414,909,1045],[442,892,1037],[470,880,1040],[498,871,1032],[526,864,1019],[554,861,1014],[582,859,1011],[610,860,1007],[638,864,1004],[666,870,1000],[694,880,996],[722,888,993],[750,878,997],[778,869,1001],[806,863,1004],[834,860,1008],[862,859,1012],[890,861,1015],[918,865,1022],[946,872,1032],[974,882,1038],[1002,895,1037],[1030,912,1047],[1058,935,1062],[1086,967,1080],[1114,1014,1101],[1138,1084,1106]],
 nen:{tren:.70,ph:.45,duoi:.05,ng:.08,my:0,mk:14,mn:.12,tr:1,mc:-.12,mw:.46,ma:0},
 net:{binh:{},lang:{tren:.80,my:14,mn:-.1},nghi:{tren:.52,ph:.5,my:0,ml:34,mn:.14,mc:-.2,mw:.42,mx:.3},quyet:{tren:.58,ph:.6,ng:.12,mk:12,mn:.32,mc:-.25,mw:.44},buon:{tren:.72,my:20,mn:-.9,mc:-.5,mw:.42,gy:.15},
  giat:{tren:1.45,duoi:-.5,my:75,mn:-.5,tr:.70,mc:0,mw:.62,mo:.55},so:{tren:1.35,duoi:-.4,my:60,mn:-1,tr:.72,mc:-.3,mw:.6,mo:.3},lo:{tren:1.1,my:36,mn:-.8,tr:.9,mc:-.4,mw:.5,mo:.08},vui:{tren:.8,duoi:.2,cg:1,my:30,mn:-.3,mc:.7,mw:.9,mo:.34},xuong:{tren:.6,gy:.35}}};
{ // 25/12 user: "mặt nam 3d hơi nhỏ" -> phóng mắt, mày, miệng
 const f=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nto')||1.32),m=1+(f-1)*.7;NAM3.rx*=f;NAM3.ry*=f*1.03;NAM3.trK*=f;NAM3.lech*=f;for(const k of['TR','DU'])NAM3[k]=NAM3[k].map(([x,y])=>[x*m,y*f]);NAM3.ymay-=(f-1)*55;NAM3.mRong*=f;NAM3.mCao*=f;NAM3.nen.mw*=1+(f-1)*.6}
// 25/12 BÀ TUYẾT (nhóm 'ba'): đo từ web/mat/ba/binh.png — mắt đen hiền bầu dục, chân chim đuôi mắt, mày bạc cong, miệng cười rộng 400
const BT3={mat:[440,998],ym:702,rx:102,ry:98,cT:1,cB:.86,tron:1,sat:1,ymay:538,mui:[719,965],mieng:[720,1150],yma:930,ung:.7,trK:.72,lech:8,haT:0,cao:1.14,YK:480,mRong:.82,mCao:.95,chanChim:1,mayBac:1,may:'#1b1413',trong:['#1f0d07','#5a2f17','#8a5a33'],
 mau:['#4d3426','#33211a','#1c120e','#0a0605'],tho:'130,96,74',
 TR:[[-123,-12],[-80,-19],[-40,-23],[0,-25],[40,-23],[80,-17],[118,-6],[148,9]],DU:[[-123,12],[-80,5],[-40,2],[0,0],[40,2],[80,7],[118,16],[148,26]],
 nen:{tren:.80,duoi:.10,ng:-.06,my:0,mn:0,tr:1,mc:.55,mw:.86,ma:.8},
 net:{binh:{},lang:{tren:.84,my:14,mc:.30,mw:.78},nghi:{tren:.62,ph:.3,my:0,ml:26,mn:.10,mc:.15,mw:.72,mx:.25},quyet:{tren:.62,ph:.4,mk:8,mn:.4,mc:-.1,mw:.66},buon:{tren:.60,ng:-.3,my:12,mn:-1.1,mc:-.55,mw:.6,gy:.1},
  giat:{tren:1.22,duoi:-.12,my:48,mn:-.2,tr:.70,mc:0,mw:.85,mo:.66},so:{tren:1.14,duoi:-.08,my:34,mn:-1.1,tr:.72,mc:-.3,mw:.75,mo:.28},lo:{tren:1.0,ng:-.15,my:24,mn:-1,tr:.88,mc:-.35,mw:.62,mo:.08},
  vui:{tren:.8,duoi:.2,cg:1,my:24,mn:-.1,mc:.9,mw:1.35,mo:.42,ma:1.2},cuoi:{tren:.8,duoi:.2,cg:1,my:28,mn:-.1,mc:.95,mw:1.5,mo:.55,ma:1.2},xuong:{tren:.55,gy:.32}}};
{ // 25/12 user: râu Thép ít thôi, ngắn (rk=0 giữ dáng 2D cũ)
 const r=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('rk')||1),[kx,ky,kd]=[[1,1,1],[.70,.62,.68],[.54,.48,.58]][r];if(r){THEP3.RIA=THEP3.RIA.map(([x,t,b])=>{const g=(t+b)/2,h=(b-t)/2;const G=938+(g-938)*ky;return[720+(x-720)*kx,G-h*kd,G+h*kd]});THEP3.mieng=[712,1046]}}
DANG.nam=NAM3;DANG.vy=VY3;DANG.thep=THEP3;DANG.ba=BT3;NAM3.ung=0;const BA3={ga:GA3,nam:NAM3,vy:VY3,thep:THEP3,ba:BT3};
const QM_=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1'),MI_=+(QM_.get('mi')??.13),PH_=+(QM_.get('ph')??.3);
export const coMat=ai=>!!DANG[ai];
const mem=u=>u<=0?0:u>=1?1:u*u*(3-2*u),nn=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const gian=l=>{const r=[];for(const e of l){const c=r[r.length-1];if(c&&c[1]==e[1])continue;if(c&&e[0]-c[0]<2.8&&!/^(giat|so|ngu)$/.test(e[1])&&c[1]!='giat')continue;r.push(e)}return r};
export async function taoMatMoi(ai,lich,noi,sub,khoi){
  const P2D=khoi&&ai=='hiraku'&&!new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc');/* miệng lúc thường ngang như bản dán 2D, không cười sẵn */
  const GA=khoi&&ai=='ga',G3=khoi&&BA3[ai];
  const B0=G3?{...B0_,...G3.nen}:DANG[ai].nen?{...B0_,...DANG[ai].nen}:P2D?{...B0_,mc:-.13,mw:.70}:B0_,NET=G3?G3.net:DANG[ai].net?{...NET_,...DANG[ai].net}:P2D?{...NET_, /* 24/12 user: làm RÕ từng nét, che tên vẫn đoán được. mk = mày hạ(+) thêm */
    binh:{tren:.66,ph:.12,my:0,mk:4,mn:.17,mt:1}, // mt = mày thả lỏng: bớt gập đuôi (user: "bình thường mà lông mày hơi căng")
    lang:{...NET_.lang,tren:.92,my:52,mn:-.30,mc:.16,mw:.62},
    nghi:{tren:.36,ph:.75,duoi:.20,ng:.04,my:0,mk:22,ml:72,mn:.26,mc:-.06,mw:.72,mx:.50},
    quyet:{tren:.50,ph:.50,duoi:.16,ng:.18,my:0,mk:26,mn:.72,mc:-.24,mw:.60},
    buon:{tren:.50,duoi:.04,ng:-.42,my:10,mn:-1.5,mc:-.80,mw:.60,gy:.24},
    lo:{tren:.90,duoi:.02,ng:-.20,my:30,mn:-1.35,tr:.84,mc:-.40,mw:.55,mo:.13},
    vui:{tren:.80,duoi:.2,cg:1,my:34,mn:-.16,mc:.85,mw:1.2,mo:.44,ma:1.1},
    xuong:{...NET_.xuong,mc:-.13,mw:.68}}:NET_;
  const D=G3?G3:khoi?{...DANG[ai],...(ai=='hiraku'&&!new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc')?{rx:DANG[ai].rx*.99,ry:DANG[ai].ry*1.11,ym:DANG[ai].ym+25}:{rx:DANG[ai].rx*.87})}:DANG[ai],KH=khauHinh(sub||[],noi);lich=gian(lich);{const ep=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('net');if(ep&&NET[ep])lich=[[0,ep]]}/* &net=ten: chỉ để chụp thử từng nét */for(const e of lich)if(!NET[e[1]])throw Error('thieu net '+e[1]);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;let x=cv.getContext('2d');const x1=x,cv2=khoi?Object.assign(document.createElement('canvas'),{width:W,height:H}):null,x2=cv2&&cv2.getContext('2d'),tex2=cv2&&new T.CanvasTexture(cv2);if(tex2){tex2.colorSpace=T.SRGBColorSpace;tex2.anisotropy=16}const hinh={mat:[],may:[]},tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=16;
  const chop=[];for(let t=1.3+nn(ai.length,1)*2,i=0;t<400;i++){chop.push(t);if(nn(i,7+ai.length)>.85)chop.push(t+.32);t+=3.4+nn(i,3+ai.length)*3}
  const to=t=>{for(const [s,e] of noi||[]){const q=(t-s)*24;if(q>-1&&q<e.length){const i=Math.floor(q),f=q-i,g=j=>e[Math.max(0,Math.min(e.length-1,j))]||0;return(g(i)*.6+g(i-1)*.2+g(i+1)*.2)*(1-f)+(g(i+1)*.6+g(i)*.2+g(i+2)*.2)*f}}return 0};
  // trạng thái mặt lúc t: trượt từ nét trước sang nét sau, tre = trễ, dai = thời gian trượt
  const luc=(t,tre,dai)=>{let i=0;while(i+1<lich.length&&lich[i+1][0]<=t-tre)i++;const b={...B0,...NET[lich[i][1]]};if(!i)return b;const n=lich[i][1]=='giat'?dai*.6:dai,u=(t-tre-lich[i][0])/n;if(u>=1.8)return b;const a={...B0,...NET[lich[i-1][1]]},k=u<1?mem(u)*1.05:1+.05*(1-mem((u-1)/.8)),r={};for(const q in b)r[q]=a[q]+(b[q]-a[q])*k;return r};
  // 24/12 user: Hiraku nhân vật cũ -> con ngươi nhỏ + lông mày y kiểu bản dán 2D
  const K2D=G3||khoi&&ai=='hiraku'&&!new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc');
  // tròng mắt cho bản khối: lòng trắng ngà có bóng quanh, tròng to có thớ, viền mềm, đốm sáng dịu
  const anhTrong=khoi&&(()=>{const c=document.createElement('canvas');c.width=c.height=300;const x=c.getContext('2d'),R=100;x.translate(150,150);let g;
    x.filter='blur(9px)';x.fillStyle='rgba(70,40,30,.30)';x.beginPath();x.arc(0,0,R*1.05,0,7);x.fill();
    x.filter='blur(2.5px)';g=x.createRadialGradient(0,R*.34,R*.08,0,0,R);(D.mau?D.mau:K2D?['#b87434','#935424','#6b3917','#200f09']:['#855434','#5a351f','#37200f','#1c0f09']).forEach((m,i)=>g.addColorStop([0,.5,K2D?.86:.82,1][i],m));x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
    x.filter='blur(1.2px)';for(let i=0;i<72;i++){const a=i/72*6.2832+nn(i,4)*.06,r0=R*(.40+.08*nn(i,5)),r1=R*(.70+.20*nn(i,6)),duoi=.5+.5*Math.sin(a);x.strokeStyle=nn(i,7)<.6?`rgba(${D.tho||'172,116,72'},${.05+.13*duoi})`:'rgba(30,14,7,.14)';x.lineWidth=2.2+2*nn(i,8);x.beginPath();x.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);x.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);x.stroke()}
    x.filter='blur(3px)';const rd=K2D?.50:.62;g=x.createRadialGradient(0,0,R*(rd-.22),0,0,R*rd);g.addColorStop(0,'#0c0605');g.addColorStop(.7,'rgba(12,6,5,.92)');g.addColorStop(1,'rgba(12,6,5,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,R*rd,0,7);x.fill();if(D.toi||new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('den')){x.filter='blur(1.5px)';g=x.createRadialGradient(0,R*.55,R*.1,0,0,R);g.addColorStop(0,'#3a2519');g.addColorStop(.55,'#1c110c');g.addColorStop(1,'#0e0807');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill()}return c})();
  function veTrong(x,cx,d,p,nh,lx,tr,du){const {rx,ry,ym}=D,R=106*(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('trong')||(G3?D.trK:K2D?.70:1))*p.tr,ix=cx-d*(G3?D.lech:K2D?57:17)+lx+p.gx*rx*.5,iy=ym-2+p.gy*ry*.62+(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('ha')??(G3?D.haT:K2D?26:5)));
    x.save();x.beginPath();x.rect(cx-rx-30,ym-ry*1.6,rx*2+60,ry*3.2);x.clip();
    let g=x.createRadialGradient(cx,ym+14,rx*.25,cx,ym+6,rx*1.12);(K2D?['#fbf9f6','#f7f4f0','#dccfc7']:['#f3ece4','#e9dfd6','#bfa598']).forEach((m,i)=>g.addColorStop([0,K2D?.78:.62,1][i],m));x.fillStyle=g;x.fillRect(cx-rx-30,ym-ry*1.6,rx*2+60,ry*3.2);
    g=x.createRadialGradient(cx-d*rx,ym+24,4,cx-d*rx,ym+24,rx*.5);g.addColorStop(0,`rgba(206,120,104,${K2D?.25:.55})`);g.addColorStop(1,'rgba(206,120,104,0)');x.fillStyle=g;x.fillRect(cx-rx-30,ym-ry,rx*2+60,ry*2);
    x.save();x.translate(ix,iy);x.scale(1,D.cao||1.2);
x.scale(R/100,R/100);x.drawImage(anhTrong,-150,-150);x.restore();
    const dai=(q,off,w,m,b)=>{x.save();x.filter=`blur(${b}px)`;x.strokeStyle=m;x.lineWidth=w;x.beginPath();q.forEach((z,i)=>i?x.lineTo(z[0],z[1]+off):x.moveTo(z[0],z[1]+off));x.stroke();x.restore()};
    dai(tr,8,D.tron?50:74,`rgba(52,24,18,${D.tron?.42:.62})`,20);dai(tr,2,26,'rgba(34,14,10,.55)',7);dai(du,2,22,'rgba(150,84,70,.42)',9); // bóng mí trên, mí dưới
    const dinh=tr[20][1];x.filter='blur(2.2px)';x.fillStyle='rgba(255,252,246,.93)';x.beginPath();x.ellipse(ix-R*.30,Math.max(iy-R*.36,dinh+44),R*.17,R*.20,-.3,0,7);x.fill();
    x.filter='blur(6px)';x.fillStyle='rgba(255,226,190,.26)';x.beginPath();x.ellipse(ix+R*.22,iy+R*.52,R*.34,R*.15,-.45,0,7);x.fill();x.restore()}
  // lớp da: hốc mắt ấm, sống mũi sáng, má/mũi ửng, lấm tấm rất nhẹ -> hết phẳng lì
  const lopDa=khoi&&(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const y=c.getContext('2d'),el=(a,b,r,q,m,k)=>{const g=y.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${m},${k})`);g.addColorStop(.5,`rgba(${m},${k*.55})`);g.addColorStop(1,`rgba(${m},0)`);y.save();y.translate(a,b);y.scale(r,q);y.fillStyle=g;y.fillRect(-1,-1,2,2);y.restore()};
    if(!(khoi&&D.mat[0]==412&&+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2))for(const X of D.mat){const d=X<700?-1:1;const kd=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc')?1:.35;if(!(GA&&d<0))el(X,D.ym-20,235,235,'196,118,92',.26*kd);el(X+d*10,(D.yma||1010)+20,175,120,'236,104,84',.34*kd*(D.ung??1))}
    el(D.mui[0],D.mui[1]-14-+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('muilen')||35),96,68,'232,140,124',.09);if(!(BO_LUOI&&ai=='vy'))el(D.mieng[0],D.mieng[1]+16,190,86,'214,110,94',.20);el(D.mieng[0],D.mieng[1]+130,130,60,'255,240,228',G3?0:.20);
    if(SONG_){const S=SONG_,T_='132,62,44',[ma,mb]=D.mui,[ka,kb]=D.mieng;
      for(const X of D.mat){const d=X<700?-1:1;if(!(GA&&d<0)){el(X,D.ym-D.ry*.85,D.rx*1.35,105,T_,.24*S)}el(X-d*D.rx*1.02,D.ym-6,52,92,T_,(GA&&d<0?.16:.30)*S);el(X,D.ym+D.ry*1.15,D.rx*1.05,34,T_,.20*S);
        el(X+d*34,(D.yma||1010)+72,205,135,'238,92,70',.20*S*(D.ung??1)+.05*S);el(ma+d*66,mb-22,34,72,T_,.26*S)}
      el(ma,mb+40,84,24,T_,.40*S);el(ma-6,mb-78,26,84,'255,240,226',.34*S);el(ka,kb+70,130,34,T_,.22*S);el(ka,kb-46,30,30,T_,.14*S)}
    for(let i=0;i<2600;i++){const a=230+940*nn(i,21),b=560+780*nn(i,22);if(GA&&b<880&&a<700)continue;if((ai=='vy'||ai=='thep')&&((a-720)/400)**2+((b-880)/370)**2>1)continue;/* 25/12: chấm da ngoài viền hàm lơ lửng */const r=2+5*nn(i,23);y.fillStyle=nn(i,24)<.5?`rgba(196,96,74,${.035*nn(i,25)+.01})`:`rgba(255,246,236,${.05*nn(i,25)+.01})`;y.beginPath();y.arc(a,b,r,0,7);y.fill()}return c})();
  function mat(cx,d,p,nh,lx){ // d=-1 mắt trái ảnh, 1 mắt phải ảnh; đầu trong ở phía -d
    const {rx,ry,ym}=D,to_=Math.max(0,p.tren*(K2D?.90:1)*(1-nh)),N=40,tr=[],du=[];
    const nhC=nh;if(khoi)nh=0;const to=khoi?Math.max(0,(p.tren+MI_*mem((p.tren-.45)/.2))*(K2D?.95:1)):to_,ph_=K2D?p.ph*.85:khoi?p.ph*PH_:p.ph; // khối: mí mở cao hơn, bớt phẳng -> mắt không bè
    for(let i=0;i<=N;i++){const s=-1+2*i/N,ngoai=s*d; // ngoai: +1 = khoé ngoài
      const vom=D.tron?Math.pow(1-Math.pow(Math.abs(s),2.05),.52):Math.pow(1-Math.pow(Math.abs(s),2.3),.62),yk=ym+(D.tron?0:24)+(khoi?+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('duoi')??0):-10)*ngoai+nh*34; // nhắm thì mí trên đi xuống
      const vp=vom+(Math.min(1,vom*1.9)*.9-vom)*ph_*(1-nh),ytr0=yk-vp*(ry*(D.cT||(D.tron?.98:1.12))*to)+p.ng*70*(-ngoai)*(1-nh)*Math.min(1,vom*1.4)+nh*vom*30;
      const ydu0=Math.max(ytr0,yk+vom*(ry*(D.cB||(D.tron?.95:.66))*(1-p.duoi*1.1))*(1-nh)+nh*vom*30);const yc=yk-vom*ry*.5+16,kc=p.cg*(1-nh),ytr=ytr0+(yc-ytr0)*kc,ydu=Math.max(ytr,ydu0+(yc-ydu0)*kc);
      if(khoi){const yd=ydu-nhC*vom*10;tr.push([cx+s*rx,ytr+(yd-ytr)*nhC]);du.push([cx+s*rx,yd])}else{tr.push([cx+s*rx,ytr]);du.push([cx+s*rx,ydu])}}
    nh=nhC; // khối: chớp thì mí trên sụp xuống, mí dưới gần như đứng yên
    const khung=()=>{x.beginPath();tr.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));for(let i=N;i>=0;i--)x.lineTo(...du[i]);x.closePath()};
    const dinh=Math.min(...tr.map(q=>q[1]));
    // bóng mềm hốc mắt trên da
    if(!(GA&&d<0)){x.save();x.filter='blur(16px)';x.strokeStyle='rgba(150,84,66,.42)';x.lineWidth=20;x.beginPath();tr.forEach((q,i)=>i?x.lineTo(q[0],q[1]-14):x.moveTo(q[0],q[1]-14));x.stroke();x.restore()}
    if(khoi)veTrong(x2,cx,d,p,nh,lx,tr,du);else if(nh<.93){x.save();khung();x.clip();
      let g=x.createLinearGradient(0,ym-ry,0,ym+ry*.7);g.addColorStop(0,'#e9e4e2');g.addColorStop(.5,'#fbf9f7');g.addColorStop(1,'#eee7e4');x.fillStyle=g;x.fillRect(cx-rx-9,ym-ry*1.5,rx*2+18,ry*3);
      g=x.createRadialGradient(cx,ym,rx*.55,cx,ym,rx*1.08);g.addColorStop(0,'rgba(150,110,110,0)');g.addColorStop(1,'rgba(150,110,110,.34)');x.fillStyle=g;x.fillRect(cx-rx-9,ym-ry*1.5,rx*2+18,ry*3);
      const R=80*p.tr,ix=cx-d*26+lx+p.gx*rx*.5,iy=ym-6+p.gy*ry*.62,RY=R*1.18;
      x.save();x.translate(ix,iy);x.scale(1,1.18);
      g=x.createLinearGradient(0,-R,0,R);g.addColorStop(0,D.trong[0]);g.addColorStop(.48,D.trong[1]);g.addColorStop(1,D.trong[2]);x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
      g=x.createRadialGradient(0,R*.55,2,0,R*.55,R*.75);g.addColorStop(0,'rgba(255,196,120,.30)');g.addColorStop(1,'rgba(255,196,120,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
      g=x.createRadialGradient(0,0,R*.74,0,0,R);g.addColorStop(0,'rgba(24,10,6,0)');g.addColorStop(.75,'rgba(24,10,6,.75)');g.addColorStop(1,'rgba(24,10,6,.95)');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,7);x.fill();
      x.fillStyle='#0d0605';x.beginPath();x.arc(0,0,R*.47,0,7);x.fill();x.restore();
      // bóng mí trên đổ xuống lòng mắt
      x.save();x.filter='blur(13px)';x.strokeStyle='rgba(50,24,24,.70)';x.lineWidth=46;x.beginPath();tr.forEach((q,i)=>i?x.lineTo(q[0],q[1]+4):x.moveTo(q[0],q[1]+4));x.stroke();x.restore();
      // đốm sáng: cùng một phía ở hai mắt (cùng nguồn đèn)
      x.fillStyle='#fff';x.beginPath();x.ellipse(ix-R*.34,Math.max(iy-RY*.36,dinh+38),R*.20,R*.23,-.3,0,7);x.fill();x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.arc(ix+R*.36,iy+RY*.42,R*.08,0,7);x.fill();
      x.restore();if(!khoi){
      x.strokeStyle='rgba(112,58,46,.62)';x.lineWidth=7;x.lineCap='round';x.lineJoin='round';x.beginPath();for(let i=3;i<=N-3;i++)i==3?x.moveTo(...du[i]):x.lineTo(...du[i]);x.stroke()}}
    // viền mí trên: mảng thon, dày phía khoé ngoài
    const day=i=>{const s=(-1+2*i/N)*d;return (D.sat?5:D.vien?16:khoi?7:12)+(D.sat?13:D.vien?26:khoi?25:36)*Math.pow(Math.max(0,1-Math.pow(Math.abs(s-.25)/1.25,2)),.8)};
    if(khoi){hinh.mat[d>0?1:0]={tr,du,nh,day:tr.map((_,i)=>day(i)),cg:p.cg};return}
    x.fillStyle='#21120f';x.beginPath();tr.forEach((q,i)=>i?x.lineTo(q[0],q[1]-day(i)*.75):x.moveTo(q[0],q[1]-day(i)*.75));
    const e=d>0?tr[N]:tr[0];if(d>0)x.quadraticCurveTo(e[0]+5,e[1]-2,e[0]+6,e[1]-8+nh*16);for(let i=N;i>=0;i--)x.lineTo(tr[i][0],tr[i][1]+day(i)*.3);if(d<0)x.quadraticCurveTo(e[0]-5,e[1]-2,e[0]-6,e[1]-8+nh*16);x.closePath();x.fill();
    // nếp mí
    if(nh<.5){x.strokeStyle=`rgba(140,76,60,${.5*(1-nh*2)})`;x.lineWidth=6;x.beginPath();for(let i=6;i<=N-6;i++){const q=tr[i],y=q[1]-34;i==6?x.moveTo(q[0],y):x.lineTo(q[0],y)}x.stroke()}
  }
  const KM0=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('km')||5),KN=KM0==5?2:KM0,KM=KM0==5?1:KM0;/* 5 = user chốt: ngậm kiểu 2, nói kiểu 1 */
  const muot_=(T,s)=>{const n=T.length-1,i=Math.min(n-1,Math.floor(s*n+1e-9)),t=s*n-i,q=k=>T[Math.max(0,Math.min(n,k))][1],[a,b,c,d]=[q(i-1),q(i),q(i+1),q(i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))};
  const noi_=(T,s)=>{let i=0;while(i<T.length-2&&s>T[i+1][0])i++;const [a,u]=T[i],[b,v]=T[i+1],t=(s-a)/(b-a);return u+(v-u)*t*t*(3-2*t)};
  function may(cx,d,p,dy){if(K2D){/* viền đo từ mày dán 2D của phim */const y0=D.ymay-38-((p.my<0?p.my*.3:p.my*.6)+(d>0?p.ml:0))+dy+(p.mk||0),mn=p.mn>0?p.mn*1.5:p.mn*.8,TR=D.TR||[[-184,-22],[-147,-26],[-106,-34],[-64,-46],[-23,-53],[18,-55],[60,-52],[101,-45],[143,-30],[176,-19],[205,-19],[221,40]],DU=D.DU||[[-184,0],[-147,2],[-106,3],[-64,-0],[-23,-1],[18,1],[60,2],[101,1],[134,2],[163,11],[192,32],[216,53]],a=[],b=[];for(let i=0;i<=30;i++){const s=i/30;for(const [L,o] of[[TR,a],[DU,b]]){const n=L.length-1,X=muot_(L.map((q,i)=>[i/n,q[0]]),s),Y=muot_(L.map((q,i)=>[i/n,q[1]]),s);o.push([cx+d*X,y0+Y+mn*62*(1-2*s)*(s<.5?1:.55)])}}if(p.mt)for(let i=0;i<=30;i++){const c=(a[i][1]+b[i][1])/2-(y0-14),k=c*.50*p.mt;a[i][1]-=k;b[i][1]-=k}if(SONG_&&ai!='thep')for(let i=0;i<=30;i++){const c=(a[i][1]+b[i][1])/2,k=1+(ai=='vy'?.45:ai=='ga'?.5:.22)*SONG_;a[i][1]=c+(a[i][1]-c)*k;b[i][1]=c+(b[i][1]-c)*k}hinh.may[d>0?1:0]={a,b};return}
    const L=D.Lm||176,y0=D.ymay-(p.my+(d>0?p.ml:0))+dy,N=30,a=[],b=[];
    for(let i=0;i<=N;i++){const s=i/N,k=s-.5; // s=0 đầu trong, 1 đuôi ngoài
      const X=cx-d*L*.92+d*s*L*1.95,Y=y0-30*Math.sin(Math.PI*Math.pow(s,.85))+16+p.mn*62*(-k*2)*(k<0?1:.55),w=(D.dm||62)*Math.pow(Math.min(1,s*5+.28),.6)*Math.pow(1-s,.42)+3;a.push([X,Y-w*.6]);b.push([X,Y+w*.6])}
    if(khoi){hinh.may[d>0?1:0]={a,b:b.map(q=>[...q])};x.save();x.filter='blur(14px)';x.strokeStyle='rgba(140,76,60,.34)';x.lineWidth=26;x.beginPath();b.forEach((q,i)=>i?x.lineTo(q[0],q[1]+16):x.moveTo(q[0],q[1]+16));x.stroke();x.restore();return}
    const g=x.createLinearGradient(0,y0-40,0,y0+40);g.addColorStop(0,'#3a2c29');g.addColorStop(1,D.may);
    x.beginPath();a.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));b.reverse().forEach(q=>x.lineTo(...q));x.closePath();x.save();x.shadowColor='rgba(120,64,50,.45)';x.shadowBlur=12;x.shadowOffsetY=7;x.fillStyle=g;x.lineJoin='round';x.fill();x.restore()}
  function mui(){if(khoi&&D.mat[0]==412&&+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2)return;/* mũi thật của Tripo */const [a,b]=D.mui;if(khoi&&BO_LUOI&&ai=='vy')return;/* 25/12 user: miệng Vy bẩn */if(khoi){x.save();x.filter='blur(12px)';x.fillStyle='rgba(158,82,64,.30)';x.beginPath();x.ellipse(a,b+36,66,17,0,0,7);x.fill();x.restore();return}x.save();x.filter='blur(5px)';x.strokeStyle='rgba(140,66,50,.95)';x.lineWidth=17;x.lineCap='round';x.beginPath();x.moveTo(a-27,b+4);x.quadraticCurveTo(a,b+28,a+27,b+4);x.stroke();x.filter='blur(9px)';x.fillStyle='rgba(255,240,230,.5)';x.beginPath();x.ellipse(a-2,b-20,17,13,0,0,7);x.fill();x.restore()}
  function mieng(p,mo,rong,tron){const [a,b]=D.mieng,w=(khoi?162*(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('mieng')||1.14):142)*p.mw*rong,c=p.mc*74,l=p.mx*60;
    if(K2D&&KM0==5){const g=hinh.mieng=vienMieng(D,p,mo,rong,tron),y=g.du[g.du.length>>1][1];if((ai=='hiraku'||ai=='vy')&&(BO_LUOI||DO_LUOI&&window.DO_))return;/* 25/12 user: cằm Hiraku có vệt mờ */x.save();x.filter='blur(12px)';x.fillStyle='rgba(158,92,74,.30)';x.beginPath();x.ellipse(a,y+50,g.w*.40,11,0,0,7);x.fill();x.restore();return} // miệng khối: chỉ vẽ bóng dưới môi
    const X1=a-w,X2=a+w,Y1=b-c*.6,Y2=b-c*.6-l;
    if(mo<.05&&K2D&&KN!=1){ // miệng ngậm kiểu khác: 2 nét đậm như 2D, 3 môi mềm, 4 nhỏ xinh
      const w2=w*(KN==4?.62:KN==3?.92:.95),cu=c*(KN==2?.65:1.1)-(KN==4?0:KN==2?2:5)+(KN==4?9:0),yL=b-cu*.6,yR=yL-l,ym=b+cu*.6,net=(o)=>{x.beginPath();x.moveTo(a-w2,yL);x.quadraticCurveTo(a,ym*2-(yL+yR)/2+o,a+w2,yR)};
      x.save();x.lineCap='round';
      if(KN==3){x.filter='blur(7px)';x.strokeStyle='rgba(222,120,110,.60)';x.lineWidth=34;x.beginPath();x.moveTo(a-w2*.62,b+15);x.quadraticCurveTo(a,b+28+cu*.5,a+w2*.62,b+15);x.stroke();x.filter='blur(5px)';x.strokeStyle='rgba(255,232,222,.55)';x.lineWidth=8;x.beginPath();x.moveTo(a-w2*.25,b+22);x.lineTo(a+w2*.25,b+22);x.stroke();x.filter='blur(1.5px)';x.strokeStyle='#9a5046';x.lineWidth=7}
      else{x.filter='blur(.8px)';x.strokeStyle='#2a1512';x.lineWidth=KN==4?10:11}
      net(0);x.stroke();if(KN==2){x.lineWidth=8;x.beginPath();x.moveTo(a-24,b+62);x.quadraticCurveTo(a,b+66,a+24,b+62);x.stroke()}
      x.restore();return}
    if(mo<.05&&khoi){ // theo ảnh mẫu: một nét cong mềm thon hai đầu, môi dưới hồng, lúm khoé
      const cu=c+20*(K2D?mem((p.mc-.05)/.3):mem((p.mc+.34)/.28)),yL=b-cu*.95,yR=yL-l,dg=b+cu*1.15,M=(t,o)=>{const u=1-t;return[u*u*X1+2*u*t*a+t*t*X2,u*u*yL+2*u*t*dg+t*t*yR+o]},ve1=(tr,du)=>{x.beginPath();for(let i=0;i<=30;i++){const q=M(i/30,-tr*Math.pow(Math.sin(Math.PI*i/30),.8));i?x.lineTo(...q):x.moveTo(...q)}for(let i=30;i>=0;i--)x.lineTo(...M(i/30,du*Math.pow(Math.sin(Math.PI*i/30),1.25)));x.closePath()};
      x.save();x.filter='blur(12px)';x.fillStyle='rgba(170,92,74,.34)';x.beginPath();x.ellipse(a,(b+dg)/2+62,w*.42,13,0,0,7);x.fill();
      x.filter='blur(5px)';x.fillStyle='rgba(216,122,108,.62)';ve1(0,40);x.fill();x.fillStyle='rgba(204,116,102,.42)';ve1(15,0);x.fill();
      x.filter='blur(6px)';x.fillStyle='rgba(255,226,214,.42)';x.beginPath();x.ellipse(a,(b+dg)/2+21,w*.26,6,0,0,7);x.fill();
      x.filter='blur(7px)';x.fillStyle='rgba(150,78,62,.26)';for(const [X,Y] of[[X1-3,yL],[X2+3,yR]]){x.beginPath();x.ellipse(X,Y,11,15,0,0,7);x.fill()}
      x.filter='blur(1px)';x.fillStyle='#74382e';ve1(3.5,5.5);x.fill();x.strokeStyle='#74382e';x.lineWidth=4;x.lineCap='round';x.beginPath();for(let i=0;i<=30;i++){const q=M(i/30,0);i?x.lineTo(...q):x.moveTo(...q)}x.stroke();x.lineCap='round';x.strokeStyle='#74382e';x.lineWidth=5;for(const [X,Y,k] of[[X1,yL,-1],[X2,yR,1]]){x.beginPath();const nh=K2D&&p.mc<.05?-.3:1;x.moveTo(X,Y);x.quadraticCurveTo(X+k*4,Y-2*nh,X+k*7,Y-6*nh);x.stroke()}x.restore();return}
    if(mo<.05){ // miệng khép: một đường mềm, thon hai đầu + bóng môi dưới
      x.save();x.filter='blur(9px)';x.strokeStyle='rgba(158,82,64,.42)';x.lineWidth=13;x.lineCap='round';x.beginPath();x.moveTo(a-w*.34,b+44+c*.5);x.quadraticCurveTo(a,b+54+c*.5,a+w*.34,b+44+c*.5);x.stroke();x.restore();
      x.fillStyle=khoi?'#5b2a23':'#35130f';x.beginPath();x.moveTo(X1-4,Y1);x.quadraticCurveTo(a,b+c*1.5-15,X2+4,Y2);x.quadraticCurveTo(a,b+c*1.5+31,X1-4,Y1);x.closePath();x.fill();
      for(const [X,Y] of[[X1,Y1],[X2,Y2]]){x.beginPath();x.arc(X,Y,khoi?3.5:8.5,0,7);x.fill()}x.save();x.filter='blur(3px)';x.strokeStyle='rgba(92,40,32,.62)';x.lineWidth=9;x.lineCap='round';x.beginPath();x.moveTo(a-24,b+66+c*.6);x.quadraticCurveTo(a,b+70+c*.6,a+24,b+66+c*.6);x.stroke();x.restore();return}
    if(K2D){ // há kiểu bản dán 2D của phim: mép trên gần ngang, khoé nhếch, đáy tròn, răng trắng, lưỡi hồng
      const e=Math.max(0,rong-1)*10,w1=(KM==4?.70:KM==3?.94:1)*(142-43*tron+6*e)*(1+(p.mw-.9)*.25),h=(KM==4?.80:1)*(16+132*Math.pow(mo,.95)),yt=b-14-h*.10,kn=(KM==4?-h*.10:0)+5+Math.max(-4,Math.min(8,c*.2)),A=a-w1,B=a+w1,yA=yt-kn,yB=yt-kn-l*.4,
      day=()=>{x.bezierCurveTo(B-w1*.04,yB+h*.66,a+w1*.58,yt+h,a,yt+h);x.bezierCurveTo(a-w1*.58,yt+h,A+w1*.04,yA+h*.66,A,yA)},tr=()=>KM==4?x.bezierCurveTo(A+w1*.10,yt-h*.10,B-w1*.10,yt-h*.10,B,yB):KM==3?x.bezierCurveTo(a-w1*.50,yt-9,a+w1*.50,yt-9,B,yB):x.bezierCurveTo(a-w1*.55,yt+3,a+w1*.55,yt+3,B,yB),ca=()=>{x.beginPath();x.moveTo(A,yA);tr();day();x.closePath()};
      x.save();x.lineJoin='round';x.lineCap='round';x.filter='blur(11px)';x.fillStyle='rgba(170,92,74,.28)';x.beginPath();x.ellipse(a,yt+h+34,w1*.42,11,0,0,7);x.fill();
      if(KM==3){x.filter='blur(3.5px)';x.strokeStyle='rgba(220,122,112,.85)';x.lineWidth=30;ca();x.stroke()}x.filter='blur(4px)';x.strokeStyle=`rgba(214,124,110,${KM==2||KM==4?0:.55})`;x.lineWidth=17;x.beginPath();x.moveTo(B-w1*.12,yB+h*.45);x.bezierCurveTo(a+w1*.62,yt+h+7,a-w1*.62,yt+h+7,A+w1*.12,yA+h*.45);x.stroke();
      x.filter='blur(.8px)';ca();x.fillStyle='#5c1815';x.fill();x.save();ca();x.clip();
      let g=x.createLinearGradient(0,yt,0,yt+h);g.addColorStop(0,'#3f0f0e');g.addColorStop(1,'#7a2420');x.fillStyle=g;x.fillRect(A-20,yt-40,w1*2+40,h+80);
      x.filter='blur(2px)';g=x.createLinearGradient(0,yt+h*.62,0,yt+h);g.addColorStop(0,'#e39a94');g.addColorStop(1,'#cf726d');x.fillStyle=g;x.beginPath();x.ellipse(a,yt+h*1.04,w1*(KM==2?.66:.52),h*(KM==2||KM==4?.50:.36),0,0,7);x.fill();
      const rg=KM==2||KM==4?0:mem((h-34)/26);if(rg>.02){x.filter='blur(1px)';x.fillStyle=`rgba(248,244,238,${.96*rg})`;x.beginPath();x.moveTo(A,yA-12);x.lineTo(B,yB-12);x.lineTo(B-w1*.05,yB+h*.17+6);x.quadraticCurveTo(a,yt+h*.24+7,A+w1*.05,yA+h*.17+6);x.closePath();x.fill()}
      x.filter='blur(5px)';x.strokeStyle='rgba(40,10,8,.42)';x.lineWidth=9;ca();x.stroke();x.restore();
      x.filter='blur(.8px)';x.strokeStyle=KM==3?'rgba(130,56,48,.55)':KM==1?'#4a211b':'#2a1512';x.lineWidth=KM==3?4:KM==1?7:10;ca();x.stroke();x.restore();return}
    if(khoi){ // há: khoé hơi nhếch, môi trên cong mềm, môi dưới đầy, lòng miệng nâu đỏ ấm (24/12 user chê miệng kì)
      const m=mem(mo/.9),w1=w*(.80+.06*m)*(1+.08*tron),h=16+112*Math.pow(mo,.9),kc=b+4-(10+c*.55)*(1-tron*.8)+h*.16,yt=b-3-h*(.07+.20*tron),yd=b+h*(1-.10*tron),A=a-w1,B=a+w1,yB=kc-l*.5,
      tren=o=>{x.bezierCurveTo(a-w1*(.72+.1*tron),yt-o+(kc-yt)*.30*(1-tron),a-w1*.34,yt-o-3,a,yt-o+3);x.bezierCurveTo(a+w1*.34,yt-o-3,a+w1*(.72+.1*tron),yt-o+(yB-yt)*.30*(1-tron),B,yB)},
      duoi=o=>{x.bezierCurveTo(B-w1*.03,yB+(yd-yB)*.62+o*.5,a+w1*.56,yd+o,a,yd+o);x.bezierCurveTo(a-w1*.56,yd+o,A+w1*.03,kc+(yd-kc)*.62+o*.5,A,kc)},long=(o,q)=>{x.beginPath();x.moveTo(A,kc);tren(o);duoi(q);x.closePath()};
      x.save();x.lineJoin='round';x.lineCap='round';x.filter='blur(12px)';x.fillStyle='rgba(170,92,74,.32)';x.beginPath();x.ellipse(a,yd+46,w1*.46,12,0,0,7);x.fill();
      x.filter='blur(4px)';x.fillStyle='rgba(212,122,108,.80)';long(13,22);x.fill();x.filter='blur(5px)';x.fillStyle='rgba(255,222,210,.40)';x.beginPath();x.ellipse(a,yd+13,w1*.30,4.5,0,0,7);x.fill();
      x.filter='blur(1.2px)';long(0,0);x.fillStyle='#5a2420';x.fill();x.filter='none';x.save();long(0,0);x.clip();
      let g=x.createLinearGradient(0,yt,0,yd);g.addColorStop(0,'#431917');g.addColorStop(1,'#7c3531');x.fillStyle=g;x.fillRect(A-20,yt-40,w1*2+40,h*2+80);
      x.filter='blur(3px)';g=x.createLinearGradient(0,yd-h*.5,0,yd);g.addColorStop(0,'#c76a64');g.addColorStop(1,'#df8b82');x.fillStyle=g;x.beginPath();x.ellipse(a,yd+h*.10,w1*.60,h*.42,0,0,7);x.fill();
      const rg=mem((h-40)/30)*(1-tron*.75);if(rg>.02){x.filter='blur(1.5px)';x.fillStyle=`rgba(246,238,230,${.94*rg})`;x.beginPath();x.ellipse(a,yt-2,w1*.70,h*.20+5,0,0,7);x.fill()}
      x.filter='blur(6px)';x.strokeStyle='rgba(52,16,14,.50)';x.lineWidth=11;long(0,0);x.stroke();x.restore();
      x.filter='blur(1px)';x.strokeStyle='rgba(116,56,46,.92)';x.lineWidth=6;x.beginPath();x.moveTo(A,kc);tren(0);x.stroke();x.strokeStyle='rgba(150,78,66,.55)';x.lineWidth=4;x.beginPath();x.moveTo(B,yB);duoi(0);x.stroke();x.restore();return}
    const h=112*mo,vom=tron*h*.42,ve_=()=>{x.beginPath();x.moveTo(X1,Y1);x.bezierCurveTo(a-w*.6,b-vom-c*.1-7,a+w*.6,b-vom-c*.1-7,X2,Y2);x.bezierCurveTo(X2+3,b+h*.75,a+w*.55,b+h,a,b+h);x.bezierCurveTo(a-w*.55,b+h,X1-3,b+h*.75,X1,Y1);x.closePath()};
    x.save();x.filter='blur(10px)';x.strokeStyle='rgba(158,82,64,.45)';x.lineWidth=14;x.beginPath();x.moveTo(a-w*.4,b+h+26);x.quadraticCurveTo(a,b+h+36,a+w*.4,b+h+26);x.stroke();x.restore();
    x.save();ve_();x.clip();const g=x.createLinearGradient(0,b-vom,0,b+h);g.addColorStop(0,'#2a0b0c');g.addColorStop(1,'#6d2422');x.fillStyle=g;x.fillRect(a-w-20,b-90,w*2+40,h+130);
    const t=x.createRadialGradient(a,b+h*1.0,4,a,b+h*1.05,w*.8);t.addColorStop(0,'#ea8a83');t.addColorStop(1,'#c9565a');x.fillStyle=t;x.beginPath();x.ellipse(a,b+h*1.12,w*.66,h*.50,0,0,7);x.fill();
    if(h>26&&w>95){x.fillStyle='#f7f2ec';x.beginPath();x.ellipse(a,b-vom-c*.1-8,w*.84,Math.min(30,h*.30)+6,0,0,7);x.fill()}
    x.filter='blur(7px)';x.strokeStyle='rgba(30,6,8,.6)';x.lineWidth=16;ve_();x.stroke();x.restore();
    if(khoi){x.save();x.filter='blur(3px)';x.strokeStyle='rgba(206,112,98,.75)';x.lineWidth=22;x.lineJoin='round';x.globalCompositeOperation='destination-over';ve_();x.stroke();x.restore()}x.strokeStyle=khoi?'#8a4a40':'#4f1d19';x.lineWidth=khoi?7:12;x.lineJoin='round';ve_();x.stroke()}
  const HK={a:[1,1,0],e:[1.1,.62,0],o:[.60,.95,1]};
  if(SONG_&&khoi){const S=SONG_,G_={mn:.45,ml:.5,mc:.9,mx:.5,ng:.45,my:.35},RIENG={
      hiraku:{nghi:{tren:.24,ph:.95,duoi:.24,mc:.22,mx:.55,ml:88,mw:.80},quyet:{tren:.42,mk:32,mn:.95,mc:-.42,mw:.66},lang:{mc:.22,ml:26},binh:{mc:.06,ml:14}},
      ga:{binh:{my:30,ml:14,mc:-.16,mw:.66},lang:{my:52,ml:22,mc:.18,mw:.60,mn:-.40,mo:.10},nghi:{tren:.36,ml:74,mk:4,mx:.8,mc:-.30,mw:.66},lo_nhe:{my:44,mn:-1.7,mc:-.80,mw:.64}},
      nam:{binh:{ml:12,mc:-.22,mw:.50}},vy:{},thep:{},ba:{binh:{mc:.62}}}[ai]||{};
    for(const n in NET){const o={...NET[n]};for(const k in G_)if(typeof o[k]=='number')o[k]+=(o[k]-(B0[k]||0))*G_[k]*S;const r=RIENG[n];if(r)for(const k in r){const c=NET[n][k]??B0[k]??0;o[k]=c+(r[k]-c)*S}NET[n]=o}}
  const DIEN=taoDien(ai,lich,KH,B0,NET);
  function ve(t){
    let so=0,mo=0,ro=0,tr=0;const a=to(t);for(const [dt,k] of SONG_&&khoi?[[-.085,.13],[-.045,.22],[0,.30],[.045,.22],[.085,.13]]:[[-.05,.25],[0,.5],[.05,.25]]){const q=a<.05?null:KH.mieng(t+dt);if(q){const h=HK[q.k]||HK.a;so+=k;mo+=k*h[1]*q.c;ro+=k*h[0];tr+=k*h[2]}}
    const {pm,pb,pk,nh,lx}=DIEN(t,Math.min(1,mo));
    x.clearRect(0,0,W,H);if(lopDa)x.drawImage(lopDa,0,0);
    for(const X of D.mat){const cx=X+(X<700?-10:10),g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(238,112,98,${(khoi?(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2?.03:.16):.34)*pk.ma})`);g.addColorStop(1,'rgba(238,112,98,0)');x.save();x.translate(cx,D.yma||1010);x.scale(125,72);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()}
    if(khoi&&D.chanChim)D.mat.forEach((X,i)=>{const d=i?1:-1;x.save();x.filter='blur(2.5px)';x.lineCap='round';x.strokeStyle='rgba(150,88,70,.55)';x.lineWidth=7;for(const [a,b,c,e] of[[125,-6,163,-24],[129,16,171,16],[123,38,161,54]]){x.beginPath();x.moveTo(X+d*a,D.ym+b);x.quadraticCurveTo(X+d*(a+c)/2,D.ym+(b+e)/2+4,X+d*c,D.ym+e);x.stroke()}
      x.filter='blur(6px)';x.strokeStyle='rgba(160,96,78,.34)';x.lineWidth=10;x.beginPath();x.moveTo(720+d*128,1010);x.quadraticCurveTo(720+d*212,1060,720+d*226,1130);x.stroke();x.restore()}); // bà Tuyết: chân chim + nếp cười má
    if(khoi&&D.quang)for(const X of D.mat){x.save();x.filter='blur(5px)';x.lineCap='round';x.strokeStyle='rgba(150,84,78,.34)';x.lineWidth=11;x.beginPath();x.moveTo(X-78,D.ym+80);x.quadraticCurveTo(X,D.ym+106,X+78,D.ym+80);x.stroke();x.restore()} // quầng mắt mệt của Nam
    mui();D.mat.forEach((X,i)=>{const d=i?1:-1;mat(X,d,pm,nh,lx);may(X,d,pb,0)});
    if(so>0)mieng({...pk,mw:1+(pk.mw-1)*.4,mc:pk.mc*.7,mx:pk.mx*(1-.85*SONG_)},Math.max(mo,.05),ro/so,tr/so);else mieng(pk,pk.mo,1,pk.mo>.05?1:0);
    if((SONG_||BO_LUOI)&&khoi){const duc=(a,b)=>{x.beginPath();a.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));for(let i=b.length-1;i>=0;i--)x.lineTo(b[i][0],b[i][1]);x.closePath();x.fill();x.stroke()};
      x.save();x.globalCompositeOperation='destination-out';x.filter='blur(2px)';x.lineWidth=8;x.lineJoin='round';const g=hinh.mieng;if(g?.tr)duc(g.tr,g.du);if(SONG_)for(const h of hinh.mat)if(h?.tr&&h.nh<.6)duc(h.tr,h.du);x.restore()}
    tex.needsUpdate=true}
  return{lopDa,tex,ve,cv,KH,tex2,hinh,D}}
