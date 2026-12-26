// 24/12: mắt, mí, mày, mũi là KHỐI THẬT nổi trên lưới mặt (ăn đèn, bám đầu từng khung). Bật: &mm=2. Miệng + má vẫn vẽ ở mat_moi.js
import * as T from 'three';import {taoMiengKhoi,taoGoMa} from './mieng_khoi.js';
import {taoToc,GIO} from './toc_that.js';
const SAN=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc')=='5'?await import('./toc_san.js'):null; // tóc hoạ sĩ làm sẵn
const W=1400,H=1500,kep=(a,b,c)=>Math.max(a,Math.min(b,c)),mem=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
// thông số khối, đơn vị mét
const KT={hiraku:{cau:.0013,mi:.0007,may:.0024,mui:.0024,mui2:.0062,rmui:[52,44],nham:.3},ga:{cau:.0013,mi:.0007,may:.0018,tren:330,noi:.0008},nam:{cau:.0011,mi:.0007,may:.0020,tren:330,noi:.0006},vy:{cau:.0013,mi:.0007,may:.0018,tren:330,noi:.0006},thep:{cau:.0008,mi:.0008,may:.0110,tren:330,noi:.0006},ba:{cau:.0012,mi:.0008,may:.0030,tren:330,noi:.0006}},MOI3=/^(ga|nam|vy|thep|ba)$/;
// da ấm: nhuộm đào phần màu da, chỗ khuất sáng ngả đỏ cam như máu dưới da (không xám nhựa). Chỉ đụng da, chừa tóc + áo + cổ trắng
const MUI_LEN=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('muilen')||35); // user 24/12: nâng mũi lên (điểm ảnh)
// vệt nâu ở thái dương = bóng lọn tóc đổ lên da -> bỏ bóng riêng chỗ đó, chừa tóc
function xoaVet(m,U){if(m.userData.xoaVet)return;m.userData.xoaVet=1;U.vet=U.vet||{value:new T.Vector4(0,0,0,0)};const cu=m.onBeforeCompile,k=m.customProgramCacheKey?.bind(m);m.onBeforeCompile=(s,r)=>{cu?.call(m,s,r);s.uniforms.vet=U.vet;
  s.vertexShader='attribute vec4 goc;varying vec4 vGo2;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGo2=goc;');
  const n0=T.ShaderChunk.lights_fragment_begin,n1=n0.replace(/receiveShadow \) \? (.*) : 1\.0;/g,'receiveShadow ) ? mix($1,1.,rVet_) : 1.0;');window.VETN_=n1.split('rVet_').length-1;
  s.fragmentShader='varying vec4 vGo2;uniform vec4 vet;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>','float rVet_=vet.z*(1.-smoothstep(.5,1.,length((vGo2.xy-vet.xy)/vec2(.026,.044))))*step(1.5,vGo2.w)*step(vGo2.z,vet.w)*step(.2,diffuseColor.g);\n'+n1)};m.customProgramCacheKey=()=>(k?k():'')+'|vet3';m.needsUpdate=true}
const DA_PHIM=!new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc'); // 24/12 user: nhân vật cũ thì da giữ đúng màu phim (bản dán mặt 2D)
export function daAm(m){if(DA_PHIM||m.userData.daAm)return;m.userData.daAm=1;const cu=m.onBeforeCompile,k=m.customProgramCacheKey?.bind(m);m.onBeforeCompile=(s,r)=>{cu?.call(m,s,r);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','float dA=smoothstep(.22,.38,diffuseColor.g)*smoothstep(.05,.14,diffuseColor.r-diffuseColor.b);diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.90,.79),dA);\n#include <lights_physical_fragment>')
   .replace('#include <opaque_fragment>','{float aL=dot(outgoingLight,vec3(.3,.6,.1))/max(dot(diffuseColor.rgb,vec3(.3,.6,.1)),.02);outgoingLight*=mix(vec3(1.),mix(vec3(1.16,.95,.86),vec3(1.),smoothstep(.05,.75,aL)),dA);}\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>(k?k():'')+'|daAm';m.needsUpdate=true}
// tóc: bớt bóng nhựa, thêm sợi mảnh chạy từ đỉnh đầu xuống. 'goc' = vị trí trong hệ trục mặt (không đổi khi đầu cử động), w=2 là có dữ liệu
const KTOC=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc')??'2'; // 1 sợi thật gọn, 0 khối + vân sợi, 2 khối lì mềm
export function tocMem(m,DINH,U){if(m.userData.toc)return;m.userData.toc=1;const cu=m.onBeforeCompile,k=m.customProgramCacheKey?.bind(m);m.onBeforeCompile=(s,r)=>{cu?.call(m,s,r);s.uniforms.dinhToc=DINH;Object.assign(s.uniforms,U);
  s.vertexShader=(KTOC=='5'?'attribute vec3 keo;attribute vec3 nTron;':'')+'attribute vec4 goc;varying vec4 vGoc;uniform mat3 xGio;uniform vec4 co;varying vec3 vTron;\n'+GIO+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(KTOC=='5'?'{float lt=length(nTron);objectNormal=normalize(mix(objectNormal,xGio*nTron/lt,smoothstep(.02,1.,lt)));}':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvGoc=goc;'+(KTOC=='5'?'vTron=(modelViewMatrix*vec4(xGio*nTron,0.)).xyz;transformed+=xGio*keo;':'vTron=vec3(0.);')+'if('+(KTOC=='5'?'false&&':'')+'goc.w>1.5&&goc.y<.085)transformed+=xGio*(gioToc(goc.xyz)+(co.xyz-goc.xyz)*(.015+(co.w-.015)*smoothstep(-.185,-.105,goc.y))*(1.-smoothstep(.02,.05,goc.y)))*(goc.w-2.);');
  s.fragmentShader=`varying vec4 vGoc;varying vec3 vTron;uniform vec4 co;uniform vec3 daTr;uniform vec3 dinhToc;float hT(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nT(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hT(i),hT(i+vec2(1,0)),f.x),mix(hT(i+vec2(0,1)),hT(i+vec2(1,1)),f.x),f.y);}
float soiT(float g,float d,float k){float w=k*fwidth(g);return mix(nT(vec2(g*k,d*22.)),.5,smoothstep(.35,1.1,w));}
`+s.fragmentShader.replace('#include <lights_physical_fragment>',`${SAN?.DAU?`if(vGoc.y<${new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')?(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('cc')||(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2?.09:.07))).toFixed(4):new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('bodau')?'.100':'-.035'})discard;${new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('ep')>0?'if(vGoc.w>1.5&&vGoc.y<.036&&abs(atan(vGoc.x-co.x,-(vGoc.z-co.z)))*57.3>67.)discard;'+(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('gr')||0)?'if(vGoc.w>1.5&&vGoc.y>=.036&&vGoc.y<.080&&abs(atan(vGoc.x-co.x,-(vGoc.z-co.z)))*57.3>84.&&length(vGoc.xz-co.xz)>'+(+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('gr')).toFixed(4)+')discard;':''):''}`:''}float laToc=0.,soi=.5;{vec3 c=diffuseColor.rgb;laToc=(1.-smoothstep(.05,.13,max(c.r,max(c.g,c.b))))*step(1.5,vGoc.w)*(1.-smoothstep(.085,.095,vGoc.y))*(1.-smoothstep(.008,.02,diffuseColor.r-diffuseColor.b));
 vec3 q=vGoc.xyz-dinhToc;float d=length(q),g=atan(q.x,-q.z*sign(dinhToc.z))+(nT(q.xy*24.)-.5)*.05;soi=.24*soiT(g,d,30.)+.36*soiT(g,d+3.,95.)+.40*soiT(g,d+7.,210.);
 float ro=length(q.xz)*length(vec2(dFdx(g),dFdy(g)))/max(length(vec2(length(dFdx(q)),length(dFdy(q)))),1e-7);soi=mix(.5,soi,smoothstep(.25,.6,ro)*${KTOC=='2'?'.12':KTOC=='3'||KTOC=='5'?'.0':'1.'}); // chỗ sợi bị xoáy thì tan đi
 float m_=smoothstep(.30,.72,soi);diffuseColor.rgb=mix(c,${KTOC=='3'?'.45':KTOC=='5'?'.42':'1.'}*mix(vec3(.0062,.0058,.0060),vec3(.0165,.0145,.0140),m_),laToc);roughnessFactor=mix(roughnessFactor,.78,laToc);
 ${KTOC=='5'?`// chân tóc cũ lởm chởm: phần tóc cũ nằm DƯỚI đường chân tóc mới thì tô thành da trán, mặt trơn
 {float gd=abs(atan(vGoc.x-co.x,-(vGoc.z-co.z)))*57.3,line=-.070+.028*smoothstep(25.,50.,gd)+.040*smoothstep(48.,66.,gd)+.050*smoothstep(64.,76.,gd);
 float toi=1.-smoothstep(.16,.34,max(c.r,max(c.g,c.b))),vung=${SAN?.DAU?'min(1.,':'('}${SAN?.THANG?'smoothstep(-.091,-.087,vGoc.y)*(1.-smoothstep(.070,.080,vGoc.y))*(1.-smoothstep(82.,86.,gd-8.*smoothstep(-.050,-.035,vGoc.y)+10.*(1.-smoothstep(-.07,-.05,vGoc.y))))'+(SAN?.DAU?'+smoothstep(.010,.025,vGoc.y)*(1.-smoothstep(.088,.096,vGoc.y))':''):'smoothstep(-.0015,.0015,vGoc.y-line)*(1.-smoothstep(76.,79.,gd))*(1.-smoothstep(-.016,-.012,vGoc.y)*(1.-smoothstep(44.,50.,gd)))'})*step(1.5,vGoc.w);
 toi=max(toi,max(smoothstep(2.0,2.35,vGoc.w),1.-smoothstep(-.046,-.020,vGoc.y)));float dd=toi*vung;diffuseColor.rgb=mix(diffuseColor.rgb,daTr*vec3(0.9913,0.8101,0.6904),dd);dA=mix(dA,1.,dd);normal=normalize(mix(normal,normalize(vTron),dd));${SAN?.DAU?'{float v=(1.-step(1.5,vGoc.w))*smoothstep(-.085,-.075,vGoc.y)*(1.-smoothstep(-.018,-.006,vGoc.y))*smoothstep(30.,38.,gd);diffuseColor.rgb=mix(diffuseColor.rgb,daTr*vec3(0.9913,0.8101,0.6904),v);dA=mix(dA,1.,v);}':''}laToc*=1.-dd;roughnessFactor=mix(roughnessFactor,.8,dd);}`:''}}
#include <lights_physical_fragment>`).replace('#include <opaque_fragment>','outgoingLight-=totalSpecular*laToc*(1.-.55*smoothstep(.30,.75,soi));\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>(k?k():'')+'|toc';m.needsUpdate=true}
const Q_YMIN=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('tran')||700);
window.daAm_=daAm;const NG=!!new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen');const KHONG_MAT=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('ks')=='1'; // &ks=1: giấu mặt khối để soi mặt in sẵn của Tripo
const SONG_=Math.min(1,(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('song'))||0)/2); // 25/12 &song=1|2: mặt 'có hồn' (user: mặt lì, đơ). 0 = y bản cũ
export const coKhoi=ai=>!!KT[ai];
export function taoKhoi(c,q,ai){
  const k=KT[ai],D=q.D,o=c.DONG.find(o=>o.d.nhom==q.nh&&o.d.nhm[0][2]?.startsWith('mat2d'));if(!o)throw Error('khong thay luoi mat '+q.nh);
  o.m.material.alphaTest=0;o.m.material.depthWrite=false;{const po=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('po');o.m.material.polygonOffsetFactor=po?0:-1;o.m.material.polygonOffsetUnits=po?-+po:-6}o.m.material.needsUpdate=true; // má hồng loang mềm, không rách viền
  const ge=o.m.geometry,P=ge.attributes.position,uv=ge.attributes.uv.array,ix=ge.index.array,n=P.count;
  // màu da (má hồng, sống mũi) tan hết TRƯỚC mép lưới, không bị cắt cụt
  if(0&&q.lopDa){const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return[c,c.getContext('2d')]},[a,x]=mk(),[b,y]=mk(),U=i=>[uv[i*2]*W,(1-uv[i*2+1])*H];
    x.fillStyle='#000';x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-out';x.lineWidth=1.5;for(let f=0;f<ix.length;f+=3){x.beginPath();x.moveTo(...U(ix[f]));x.lineTo(...U(ix[f+1]));x.lineTo(...U(ix[f+2]));x.closePath();x.fill();x.stroke()}
    y.drawImage(a,0,0);for(let i=0;i<16;i++)y.drawImage(a,Math.cos(i*.3927)*34,Math.sin(i*.3927)*34);
    const z=q.lopDa.getContext('2d');z.save();z.globalCompositeOperation='destination-out';z.filter='blur(26px)';z.drawImage(b,0,0);z.restore()}
  // tra điểm ảnh -> tam giác trên lưới mặt
  const O=25,o_=new Map(),X=i=>uv[i*2]*W,Y=i=>(1-uv[i*2+1])*H;
  for(let f=0;f<ix.length;f+=3){const a=ix[f],b=ix[f+1],d=ix[f+2],xs=[X(a),X(b),X(d)],ys=[Y(a),Y(b),Y(d)];for(let i=Math.floor(Math.min(...xs)/O);i<=Math.floor(Math.max(...xs)/O);i++)for(let j=Math.floor(Math.min(...ys)/O);j<=Math.floor(Math.max(...ys)/O);j++){const g=i*1000+j;o_.has(g)?o_.get(g).push(f):o_.set(g,[f])}}
  let R=null,N=null,TAM=null; // hình mẫu (khung đầu tiên) + pháp tuyến mịn tự tính
  const mau=()=>{R=new Float32Array(P.array);N=new Float32Array(n*3);const v=(i,j)=>R[i*3+j],gop=new Map(),kh=i=>Math.round(R[i*3]*2e4)+'_'+Math.round(R[i*3+1]*2e4)+'_'+Math.round(R[i*3+2]*2e4),id=Array.from({length:n},(_,i)=>{const s=kh(i);gop.has(s)||gop.set(s,[0,0,0]);return gop.get(s)});
    for(let f=0;f<ix.length;f+=3){const [a,b,d]=[ix[f],ix[f+1],ix[f+2]],e=[0,1,2].map(j=>v(b,j)-v(a,j)),g=[0,1,2].map(j=>v(d,j)-v(a,j)),m=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]];for(const i of[a,b,d])for(let j=0;j<3;j++)id[i][j]+=m[j]}
    // phía ngoài mặt = (hướng sang phải ảnh) x (hướng lên ảnh), không phụ thuộc vị trí đầu
    let dau=0;const nTB=[0,0,0],pTB=[0,0,0];for(let f=0;f<ix.length;f+=3){const a=ix[f],b=ix[f+1],d=ix[f+2];dau+=(X(b)-X(a))*(Y(a)-Y(d))-(X(d)-X(a))*(Y(a)-Y(b))}
    dau=dau<0?-1:1;
    for(let i=0;i<n;i++){const l=Math.hypot(...id[i])||1;for(let j=0;j<3;j++){N[i*3+j]=id[i][j]/l*dau;nTB[j]+=N[i*3+j]/n;pTB[j]+=R[i*3+j]/n}}TAM=pTB.map((v,j)=>v-nTB[j]*.12)};
  // LƯỚI MẶT LIỀN: chiếu điểm ảnh lên chính bề mặt đầu (lưới mat2d gốc khuyết quanh mũi, khoé miệng)
  const LX=150,NG0=ai=='hiraku'&&!!new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen'),LY=NG0?440:k.tren||560,BU=12,NX=96,NY=NG0?83:k.tren?92:73;let LP=null,LN=null;
  const dungLuoi=()=>{let sx=0,sy=0,sp=[0,0,0];for(let i=0;i<n;i++){sx+=X(i)/n;sy+=Y(i)/n;for(let j=0;j<3;j++)sp[j]+=R[i*3+j]/n}
    let xx=0,xy=0,yy=0;const bx=[0,0,0],by=[0,0,0];for(let i=0;i<n;i++){const a=X(i)-sx,b=Y(i)-sy;xx+=a*a;xy+=a*b;yy+=b*b;for(let j=0;j<3;j++){const d=R[i*3+j]-sp[j];bx[j]+=a*d;by[j]+=b*d}}
    const dt=xx*yy-xy*xy,U=bx.map((v,j)=>(v*yy-by[j]*xy)/dt),V=by.map((v,j)=>(v*xx-bx[j]*xy)/dt),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    let Z=cr(U,V);const l=Math.hypot(...Z);Z=Z.map(v=>v/l);if(Z.reduce((s,v,j)=>s+v*[0,1,2].map(j=>{let q=0;for(let i=0;i<n;i+=7)q+=N[i*3+j];return q})[j],0)<0)Z=Z.map(v=>-v);
    let CX=0,CY=0;const M3=new T.Matrix3().set(U[0],V[0],Z[0],U[1],V[1],Z[1],U[2],V[2],Z[2]).invert(),v3=new T.Vector3(),qua=(a,i)=>{v3.set(a[i*3]-sp[0],a[i*3+1]-sp[1],a[i*3+2]-sp[2]).applyMatrix3(M3);return[v3.x+sx-CX*v3.z,v3.y+sy-CY*v3.z,v3.z]};
    // Gà: mặt dán chiếu chéo so với pháp tuyến -> bù theo độ sâu, không thì mắt bị xếch
    if(MOI3.test(ai)){let zz=0,xz=0,yz=0;for(let i=0;i<n;i++){const q=qua(R,i);zz+=q[2]*q[2];xz+=q[2]*(q[0]-X(i));yz+=q[2]*(q[1]-Y(i))}CX=xz/zz;CY=yz/zz}
    const MR=[];let sai=0;for(let i=0;i<n;i++){const q=qua(R,i);sai=Math.max(sai,Math.abs(q[0]-X(i)),Math.abs(q[1]-Y(i)));MR.push([X(i),Y(i),q[2]])}
    const o2=new Map();for(const e of c.DONG)if(e.d.nhom==q.nh&&/^tripo_material/.test(e.d.nhm[0][2]||'')){const a=e.m.geometry.attributes.position.array,I=e.m.geometry.index?.array,m=I?I.length:a.length/3,P2=[];for(let i=0;i<a.length/3;i++)P2.push(qua(a,i));for(let f=0;f<m;f+=3){const t=[0,1,2].map(k=>P2[I?I[f+k]:f+k]),x0=Math.min(...t.map(p=>p[0])),x1=Math.max(...t.map(p=>p[0])),y0=Math.min(...t.map(p=>p[1])),y1=Math.max(...t.map(p=>p[1]));if(x1<LX-60||x0>LX+NX*BU+60||y1<LY-60||y0>LY+NY*BU+60)continue;for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(y0/40);j<=Math.floor(y1/40);j++){const k=i*1000+j;o2.has(k)?o2.get(k).push(t):o2.set(k,[t])}}}
    let D2=new Float32Array(NX*NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=LX+i*BU,y=LY+j*BU;let b=9e9,z=0;for(const m of MR){const e=(m[0]-x)**2+(m[1]-y)**2;if(e<b){b=e;z=m[2]}}let tot=null;for(const [A,B,C] of o2.get(Math.floor(x/40)*1000+Math.floor(y/40))||[]){const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-9)continue;const u=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/d,w=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/d;if(u<-1e-4||w<-1e-4||u+w>1.0001)continue;const h=u*A[2]+w*B[2]+(1-u-w)*C[2];if(tot===null||Math.abs(h-z)<Math.abs(tot-z))tot=h}
      D2[j*NX+i]=tot!==null&&Math.abs(tot-z)<.012?tot:z}
    // Gà: lọn tóc mái phủ mắt trái ảnh -> lưới da bị leo lên tóc. Lấy độ sâu bên phải soi gương sang, tóc tự che lên trên
    // Gà: vùng mũi + chân mày lưới bám nhầm lớp trong -> căng phẳng theo da quanh đó, rồi làm mịn
    if(MOI3.test(ai)){const G_=ai=='ga',I=[];for(let j=1;j<NY-1;j++)for(let i=1;i<NX-1;i++){const x=LX+i*BU,y=LY+j*BU;if(G_?((x-720)/215)**2+((y-950)/150)**2<1||x>820&&x<1170&&y>370&&y<530:((x-D.mui[0])/190)**2+((y-D.mui[1]+45)/115)**2<1)I.push(j*NX+i)}
      for(let l=0;l<900;l++)for(const k of I)D2[k]+=1.7*((D2[k-1]+D2[k+1]+D2[k-NX]+D2[k+NX])/4-D2[k]);
      for(let l=0;l<3;l++){const E=D2.slice();for(let j=1;j<NY-1;j++)for(let i=1;i<NX-1;i++){const k=j*NX+i;D2[k]=.4*E[k]+.15*(E[k-1]+E[k+1]+E[k-NX]+E[k+NX])}}}
    if(ai=='ga'){let a=0,b=0;for(let j=0;j<NY;j++){const y=LY+j*BU;if(y<900||y>1240)continue;for(let i=30;i<47;i++){const x=i-47.5;a+=x*(D2[j*NX+i]-D2[j*NX+95-i]);b+=x*x}}const ng=a/b,D3=D2.slice();
      for(let j=0;j<NY;j++)for(let i=0;i<48;i++){const x=LX+i*BU,y=LY+j*BU,w=mem((715-x)/70)*mem((930-y)/80);D3[j*NX+i]+=(D2[j*NX+95-i]+ng*(i-47.5)-D2[j*NX+i])*w}D2=D3}
    window.LUOI_={sai,max:Math.max(...D2),min:Math.min(...D2)};
    LP=new Float32Array(NX*NY*3);LN=new Float32Array(NX*NY*3);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=LX+i*BU-sx+CX*D2[k],y=LY+j*BU-sy+CY*D2[k];for(let e=0;e<3;e++)LP[k*3+e]=sp[e]+U[e]*x+V[e]*y+Z[e]*D2[k]}
    const at=(i,j)=>{const k=(kep(0,j,NY-1)*NX+kep(0,i,NX-1))*3;return[LP[k],LP[k+1],LP[k+2]]},hs=(a,b)=>a.map((v,e)=>v-b[e]);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){let m=cr(hs(at(i+3,j),at(i-3,j)),hs(at(i,j+3),at(i,j-3)));const l=Math.hypot(...m)*(dot(m,Z)<0?-1:1);LN.set(m.map(v=>v/l),(j*NX+i)*3)}};
  const tam2=(x,y,out,h)=>{const a=kep(0,(x-LX)/BU,NX-1.001),b=kep(0,(y-LY)/BU,NY-1.001),i=a|0,j=b|0,u=a-i,w=b-j,k=j*NX+i;for(let e=0;e<3;e++){const f=A=>(A[k*3+e]*(1-u)+A[(k+1)*3+e]*u)*(1-w)+(A[(k+NX)*3+e]*(1-u)+A[(k+NX+1)*3+e]*u)*w;out[e]=f(LP)+f(LN)*h}};
  const tam=(x,y,out,h)=>{if((k.tren||NG&&ai=='hiraku'&&window.NGUYEN_)&&LP)return tam2(x,y,out,h+(k.noi||0)); // điểm trên mặt tại (x,y) ảnh, nhô lên h mét
    let f=-1,l=[0,0,0],tot=-9;const t=o_.get(Math.floor(x/O)*1000+Math.floor(y/O));if(t)for(const g of t){const a=ix[g],b=ix[g+1],d=ix[g+2],x0=X(d),y0=Y(d),a1=X(a)-x0,a2=X(b)-x0,b1=Y(a)-y0,b2=Y(b)-y0,dt=a1*b2-a2*b1;if(Math.abs(dt)<1e-9)continue;const u=((x-x0)*b2-(y-y0)*a2)/dt,w=((y-y0)*a1-(x-x0)*b1)/dt,m=Math.min(u,w,1-u-w);if(m>tot){tot=m;f=g;l=[u,w,1-u-w];if(m>=-1e-6)break}}
    if(f<0||tot<-1e-6){if(y>LY+BU)return tam2(x,y,out,h);let b=9e9,i0=0;for(let i=0;i<n;i++){const e=(X(i)-x)**2+(Y(i)-y)**2;if(e<b){b=e;i0=i}}for(let j=0;j<3;j++)out[j]=R[i0*3+j]+N[i0*3+j]*h;return}
    for(let j=0;j<3;j++){let p=0,q=0;for(let e=0;e<3;e++){const i=ix[f+e];p+=R[i*3+j]*l[e];q+=N[i*3+j]*l[e]}out[j]=p+q*h}};
  // màu da lấy từ ảnh da của đầu, chỗ gần nhất
  const mauDa=(()=>{let px=null,dau=null;return(p)=>{if(!px){dau=c.DONG.find(e=>e.d.nhom==q.nh&&/^tripo_node/.test(e.d.ten));const im=dau.m.material.map.image,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);px=g.getImageData(0,0,im.width,im.height)}
    const A=dau.m.geometry.attributes,a=A.position.array,u=A.uv.array,gan=[];for(let i=0;i<A.position.count;i++){const e=(a[i*3]-p[0])**2+(a[i*3+1]-p[1])**2+(a[i*3+2]-p[2])**2;if(e<8e-5)gan.push([e,i])}gan.sort((x,y)=>x[0]-y[0]);const m=gan.slice(0,60).map(([,i])=>{const fr=v=>v-Math.floor(v),x=Math.min(px.width-1,Math.floor(fr(u[i*2])*px.width)),y=Math.min(px.height-1,Math.floor((1-fr(u[i*2+1]))*px.height)),z=(y*px.width+x)*4;return[px.data[z],px.data[z+1],px.data[z+2]]}).sort((x,y)=>x[0]+x[1]+x[2]-y[0]-y[1]-y[2]);return m[m.length>>1]||[232,205,190]}})();
  const texCfg=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;t.needsUpdate=true;return t};
  const MUI_X0=-128,MUI_X1=128,MUI_Y0=-155,MUI_Y1=115;
  const muiH=(X,Y)=>{const gs=(x,y,r,q)=>Math.exp(-(x*x)/(r*r)-(y*y)/(q*q));
    const chop=gs(X,Y*(Y>0?1.00:.96),60,52)*.0068;
    const canh=(gs(X-46,Y-12,36,28)+gs(X+46,Y-12,36,28))*.0022;
    const song=gs(X,Y+38,44,48)*.0011;
    const ria=mem((128-Math.abs(X))/54)*mem((Y+155)/80)*mem((115-Y)/62);
    return{h:(chop+canh+song)*ria,ria}};
  const texMui=texCfg((()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
    const img=x.createImageData(512,512),d=img.data;
    const gs=(x0,y0,r,q)=>Math.exp(-(x0*x0)/(r*r)-(y0*y0)/(q*q));
    for(let j=0;j<512;j++){const Y=MUI_Y0+(MUI_Y1-MUI_Y0)*j/511;
      for(let i=0;i<512;i++){const X=MUI_X0+(MUI_X1-MUI_X0)*i/511;
        const {h,ria}=muiH(X,Y);
        const hong=gs(X,Y-2,66,48)*ria;
        const sang=gs(X+5,Y+8,26,20)*ria;
        const bongDuoi=gs(X,Y-46,44,15)*ria;
        // two small faint soft warm-brown nostrils cleanly separated under wings
        const lx1=(X+26)*.98+(Y-31)*.18,ly1=-(X+26)*.18+(Y-31)*.98;
        const rx1=(X-26)*.98-(Y-31)*.18,ry1=(X-26)*.18+(Y-31)*.98;
        const lo=(gs(lx1,ly1,9.0,5.8)+gs(rx1,ry1,9.0,5.8))*ria;
        let r=1.0+.025*hong+.068*sang-.022*bongDuoi-.15*lo;
        let g=1.0-.085*hong+.058*sang-.060*bongDuoi-.24*lo;
        let b=1.0-.100*hong+.048*sang-.068*bongDuoi-.25*lo;
        const a=mem(ria/.34);
        const k=(j*512+i)*4;
        d[k]=Math.round(kep(0,r,1)*255);d[k+1]=Math.round(kep(0,g,1)*255);d[k+2]=Math.round(kep(0,b,1)*255);d[k+3]=Math.round(kep(0,a,1)*255)}}
    x.putImageData(img,0,0);return c})());
  const VLda=()=>new T.MeshPhysicalMaterial({color:0xffffff,roughness:.8,specularIntensity:.1,vertexColors:true,side:T.DoubleSide}),daM=v=>(daAm(v),v);
  const vMat=new T.MeshPhysicalMaterial({map:q.tex2,roughness:.5,specularIntensity:.06,side:T.DoubleSide}),K2D=ai=='hiraku'&&DA_PHIM||MOI3.test(ai),vMay=new T.MeshPhysicalMaterial({color:new T.Color(K2D?'#9c8b80':'#1f1613'),vertexColors:K2D,roughness:.9,specularIntensity:.12,side:T.DoubleSide}),vMi=new T.MeshPhysicalMaterial({color:new T.Color(D.vien?'#140b0a':'#2b1712'),roughness:.85,specularIntensity:.12,side:T.DoubleSide});
  if(SONG_)vMat.color.setScalar(1+(ai=='ga'?.38:.10)*SONG_);const DINH={value:new T.Vector3()},U={co:{value:new T.Vector4()},tGio:{value:0},mGio:{value:0}/* 24/12 user: tóc KHÔNG bay */,dGio:DINH,xGio:{value:new T.Matrix3()},daTr:{value:new T.Color()}};let TOC=null;
  for(const e of c.DONG)if(e.d.nhom==q.nh&&/^tripo_material/.test(e.d.nhm[0][2]||'')){daAm(e.m.material);if(ai=='hiraku'&&new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('toc'))tocMem(e.m.material,DINH,U);if(ai=='hiraku'&&DA_PHIM)xoaVet(e.m.material,U)/* 24/12 user: không có &toc thì giữ y tóc phim */}
  const G=c.NHOM[q.nh],L=[];
  const datGoc=()=>{const v=new T.Vector3(),mx=[];for(const e of c.DONG)if(e.d.nhom==q.nh&&/^tripo_material/.test(e.d.nhm[0][2]||'')){const g=e.m.geometry,A=g.attributes.position,o=new Float32Array(A.count*4);for(let i=0;i<A.count;i++){v.fromArray(A.array,i*3).applyMatrix4(M0);o.set([v.x,v.y,v.z,2],i*4);mx.push([v.y,v.x,v.z])}g.setAttribute('goc',new T.BufferAttribute(o,4))}
    if(U.vet){const p=(x,y)=>{tam2(x,y,t3,0);return new T.Vector3(...t3).applyMatrix4(M0)},A=p(412,790),B=p(1038,790),k=(B.x-A.x)/626,Q=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1');U.vet.value.set((A.x+B.x)/2+(+(Q.get('vx')||1440)-725)*k,A.y+(+(Q.get('vy')||350)-790)*k*Math.sign(p(725,1000).y-A.y),1,A.z+.09);}
    const cat=j=>{const a=mx.filter(e=>e[0]<.03).map(e=>e[j]).sort((x,y)=>x-y);return[a[a.length*.005|0],a[a.length*.995|0]]},[x0,x1]=cat(1),[z0,z1]=cat(2),[y1]=cat(0);DINH.value.set((x0+x1)/2,y1+.012,(z0+z1)/2);window.DINH_=[x0,x1,z0,z1,y1]};
  function luoi(a,b,vl){const g=new T.BufferGeometry(),p=new Float32Array(a*b*3),u=new Float32Array(a*b*2),I=[];for(let i=0;i<a-1;i++)for(let j=0;j<b-1;j++){const s=i*b+j;I.push(s,s+b,s+1,s+1,s+b,s+b+1)}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(a*b*3),3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(new Float32Array(a*b*3).fill(1),3));g.setIndex(I);const m=new T.Mesh(g,vl);m.matrixAutoUpdate=false;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;G.add(m);const r={m,a,b,p,u,xong(){g.attributes.position.needsUpdate=g.attributes.uv.needsUpdate=true;g.computeVertexNormals();if(!r.kt){r.kt=1;const v=g.attributes.normal.array;let e=0;for(let i=0;i<p.length;i+=3)for(let j=0;j<3;j++)e+=v[i+j]*(p[i+j]-TAM[j]);if(e<0){const x=g.index.array;for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t}g.index.needsUpdate=true;g.computeVertexNormals()}}}};L.push(r);return r}
  const t3=[0,0,0],dat=(r,i,j,x,y,h)=>{tam(x,y,t3,h);const s=i*r.b+j;r.p.set(t3,s*3);r.u[s*2]=x/W;r.u[s*2+1]=1-y/H};
  const datL=(r,i,j,x,y,h)=>{tam2(x,y,t3,h);r.p.set(t3,(i*r.b+j)*3)};
  const NS=41,mat=D.mat.map(()=>({cau:luoi(NS,15,vMat),mi:luoi(NS,13,daM(VLda())),vien:luoi(NS,9,vMi),duoi:luoi(NS,7,daM(VLda()))})),may=D.mat.map(()=>D.mayRam?luoi(111,31,new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.8,specularIntensity:.22,side:T.DoubleSide})):luoi(31,11,vMay)),mui=luoi(59,43,daM(new T.MeshPhysicalMaterial({color:0xffffff,map:texMui,roughness:.86,specularIntensity:.08,transparent:true,depthWrite:true,side:T.DoubleSide})));mui.m.renderOrder=6;
  let khopDa_=null;const mieng3=K2D?taoMiengKhoi({D,luoi,tam2,daAm,mauDa:p=>khopDa_(p)}):null,goMa=K2D?taoGoMa({D,luoi,tam2,mauDa:p=>khopDa_(p)}):null;
  // nét sáng nhỏ trong lông mày như bản 2D
  if(K2D&&!D.mayRam)for(const r of may){const C=r.m.geometry.attributes.color;for(let i=0;i<31;i++)for(let j=0;j<11;j++){const s=i/30,w=(1-Math.cos(Math.PI*j/10))/2,v=(t,g)=>Math.max(0,1-Math.abs(s-t)/.13)*Math.max(0,1-Math.abs(w-g-(s-t)*.9)/.13),k=D.RIA?.06*Math.max(0,Math.sin(w*26+s*7)):Math.min(1,1.5*(v(.2,.42)+v(.77,.45)));D.mayBac?C.setXYZ(i*11+j,.62+.4*k,.66+.4*k,.72+.4*k):C.setXYZ(i*11+j,.014+.2*k,.012+.2*k,.012+.2*k)}C.needsUpdate=true}
  // 25/12 ria khối (Thép): viền đo từ bản 2D, phồng giữa, sợi chải ra hai bên; nhích nhẹ theo miệng
  const ria=D.RIA?luoi(91,23,new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.78,specularIntensity:.25,side:T.DoubleSide})):null;
  const veRia=mo=>{const Q=D.RIA,n=Q.length-1,C=ria.m.geometry.attributes.color,L_=(c,s)=>{const f=s*n,i=Math.min(n-1,f|0),u=f-i;return Q[i][c]*(1-u)+Q[i+1][c]*u};
    for(let i=0;i<91;i++){const s=i/90,x=L_(0,s),a=L_(1,s),b=L_(2,s),day=Math.min(1,(b-a)/120),xa=Math.abs(s-.5)*2;
      for(let j=0;j<23;j++){const g=Math.PI*j/22,w=(1-Math.cos(g))/2,soi=Math.sin(w*30+xa*5+Math.sin(xa*9)*.7),khe=1-.35*Math.exp(-(((s-.5)/.018)**2));
        datL(ria,i,j,x,a+(b-a)*w-mo*8,2e-4+Math.sin(g)*day*(.0085+.0006*soi)*khe);const m=.024+.012*Math.max(0,soi)+.010*Math.sin(g);C.setXYZ(i*23+j,m*1.02,m,m)}}C.needsUpdate=true;ria.xong()};
  // khối cầu mắt nhô: cố định theo vị trí, không đổi khi mí khép
  const vom=(x,y,cx)=>k.cau*Math.pow(Math.max(0,1-((x-cx)/(D.rx*1.03))**2-((y-D.ym-5)/(D.ry*1.22))**2),.6);
  const am=(r,f)=>{const c=r.m.geometry.attributes.color;for(let i=0;i<r.a;i++)for(let j=0;j<r.b;j++){const k=f(i/(r.a-1),j/(r.b-1));c.setXYZ(i*r.b+j,.975-.05*k,.895-.13*k,.86-.15*k)}c.needsUpdate=true};for(const m of mat){am(m.mi,(s,w)=>mem((w-.12)/.85)*Math.min(1,4*Math.min(s,1-s)));am(m.duoi,(s,w)=>.75*Math.sin(Math.PI*w))}
  let dau=true,LUOI_M=null;
  // 24/12 đầu Tripo nguyên khối: áp lưới mặt lên bề mặt đầu mới, phóng quanh tâm mắt cho đúng chỗ mặt in sẵn
  const apDau=()=>{const N2=+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2,so=(k,d)=>+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get(k)||d),ms=so('msm',N2?1:1.12),my=so('my',N2?.016:0),mx=so('mdx',0),{P:HP,la}=window.NGUYEN_,v=new T.Vector3(),c=[0,0,0];tam2(D.mui[0],D.ym,c,0);const C=new T.Vector3(...c).applyMatrix4(M0),F=new Float32Array(NX*NY*3),I0=new T.Matrix4().copy(M0).invert();
    for(let k=0;k<NX*NY;k++){v.fromArray(LP,k*3).applyMatrix4(M0);F[k*3]=C.x+(v.x-C.x)*ms+mx;F[k*3+1]=C.y+(v.y-C.y)*ms*(1+(so('md',N2?1.01:1.17)-1)*mem(kep(0,((k/NX|0)*BU+LY-D.ym-100)/200,1)))+my;F[k*3+2]=v.z}
    // mắt/mày in sẵn của Tripo màu tối nên bị xếp nhầm vào tóc -> trả về da ở nửa dưới mặt
    if(!N2){const o=new Set();for(let k=0;k<NX*NY;k++){const x=LX+(k%NX)*BU,y=LY+(k/NX|0)*BU;if(y>so('yda',625)&&x>240&&x<1200)o.add(Math.floor(F[k*3]/.002)*4000+Math.floor(F[k*3+1]/.002))}let n=0;for(let i=0;i<la.length;i++)if(la[i]>.5&&HP[i*3+2]<C.z+.05&&o.has(Math.floor(HP[i*3]/.002)*4000+Math.floor(HP[i*3+1]/.002))){la[i]=0;n++}for(let i=0;i<la.length;i+=3)if(la[i]+la[i+1]+la[i+2]<3)la[i]=la[i+1]=la[i+2]=0;TOC.geometry.attributes.la.needsUpdate=true;window.NHAM_=n}
    const o3=new Map(),S=.004;for(let f=0;f<HP.length;f+=9){if(la[f/3]>.5||la[f/3+1]>.5||la[f/3+2]>.5)continue;const X=[HP[f],HP[f+3],HP[f+6]],Y=[HP[f+1],HP[f+4],HP[f+7]];if(Math.min(HP[f+2],HP[f+5],HP[f+8])>C.z+.07)continue;for(let i=Math.floor(Math.min(...X)/S);i<=Math.floor(Math.max(...X)/S);i++)for(let j=Math.floor(Math.min(...Y)/S);j<=Math.floor(Math.max(...Y)/S);j++){const k=i*1000+j;o3.has(k)?o3.get(k).push(f):o3.set(k,[f])}}
    let Z=new Float32Array(NX*NY).fill(NaN),so_=0;for(let k=0;k<NX*NY;k++){const x=F[k*3],y=F[k*3+1];let z=9;for(const f of o3.get(Math.floor(x/S)*1000+Math.floor(y/S))||[]){const ax=HP[f],ay=HP[f+1],bx=HP[f+3],by=HP[f+4],cx=HP[f+6],cy=HP[f+7],d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-12)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,w=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d;if(u<-1e-3||w<-1e-3||u+w>1.001)continue;const h=u*HP[f+2]+w*HP[f+5]+(1-u-w)*HP[f+8];if(h<z)z=h}if(z<9){Z[k]=z;so_++}}
    for(let l=0;l<60&&Z.some(Number.isNaN);l++)Z=Z.map((z,k,Z)=>{if(!Number.isNaN(z))return z;const i=k%NX,j=k/NX|0;let s=0,n=0;for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){const e=i+a,f=j+b;if(e>=0&&f>=0&&e<NX&&f<NY&&!Number.isNaN(Z[f*NX+e])){s+=Z[f*NX+e];n++}}return n?s/n:NaN});
    // san phẳng hốc mắt + miệng nặn sẵn của Tripo (giữ mũi, má): lấy độ cong khuôn cũ + chênh lệch chuyển đều từ viền vào
    const E2=(x,y,a,b,p,q)=>Math.hypot((x-a)/p,(y-b)/q),MA=new Float32Array(NX*NY),Zg=Z.slice();for(let k=0;k<NX*NY;k++){const x=LX+(k%NX)*BU,y=LY+(k/NX|0)*BU;MA[k]=Math.min(...D.mat.map(e=>E2(x,y,e,735,262,320)),E2(x,y,724,N2?1262:1250,270,N2?112:88))}
    {let d=Z.map((z,k)=>z-F[k*3+2]);const ix=[...MA.keys()].filter(k=>MA[k]<1&&k%NX>0&&k%NX<NX-1&&k>=NX&&k<NX*(NY-1));for(let l=0;l<900;l++)for(const k of ix)d[k]=(d[k-1]+d[k+1]+d[k-NX]+d[k+NX])/4;for(const k of ix)Z[k]=F[k*3+2]+d[k]}
    window.APDAU_={so_,nham:window.NHAM_,san:+(1e3*Math.max(...Z.map((z,k)=>Math.abs(z-Zg[k])))).toFixed(1),c:C.toArray(),lech:Array.from({length:7},(_,i)=>{const k=(NY>>1)*NX+12*(i+1);return +(1e3*(Z[k]-F[k*3+2])).toFixed(1)})};
    for(let k=0;k<NX*NY;k++)F[k*3+2]=Z[k];const at=(i,j)=>{const k=(kep(0,j,NY-1)*NX+kep(0,i,NX-1))*3;return new T.Vector3(F[k],F[k+1],F[k+2])};
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=(j*NX+i)*3,m=at(i+2,j).sub(at(i-2,j)).cross(at(i,j+2).sub(at(i,j-2))).normalize();if(m.z>0)m.negate();m.transformDirection(I0).toArray(LN,k);v.set(F[k],F[k+1],F[k+2]).applyMatrix4(I0).toArray(LP,k)}
    {const o=new Map(),g=TOC.geometry.attributes,q3=(x,y)=>Math.floor(x/.004)*1000+Math.floor(y/.004);for(let k=0;k<NX*NY;k++)if(MA[k]<1.05){const h=q3(F[k*3],F[k*3+1]);o.has(h)?o.get(h).push(k):o.set(h,[k])}
      let dem=0;for(let i=0;i<la.length;i++){if(la[i]>.5)continue;const x=HP[i*3],y=HP[i*3+1];let b=9,e=-1;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const k of o.get(q3(x+a*.004,y+c*.004))||[]){const d=(F[k*3]-x)**2+(F[k*3+1]-y)**2;if(d<b){b=d;e=k}}
        if(e<0||b>4e-6||MA[e]>=1||Math.abs(HP[i*3+2]-Zg[e])>.012)continue;dem++;v.fromArray(LN,e*3).transformDirection(M0);HP[i*3+2]=Math.max(HP[i*3+2],Z[e]-kep(-.0015,(v.x*(x-F[e*3])+v.y*(y-F[e*3+1]))/v.z,.0015)+so('lun',.0014)*Math.min(1,(1-MA[e])*7));v.toArray(g.normal.array,i*3)}
      g.position.needsUpdate=g.normal.needsUpdate=true;window.APDAU_.dem=dem}
    // dưới mũi + hõm cằm của Tripo gãy khúc -> làm mượt hướng sáng (không đổi khối)
    if(N2&&so('mm_mui',1)){const w=new Float32Array(NX*NY);let B=LN.slice();for(let k=0;k<NX*NY;k++){const x=LX+(k%NX)*BU,y=LY+(k/NX|0)*BU,e=Math.min(E2(x,y,722,+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('muiy')||1120),210,110),E2(x,y,724,1405,150,90));const t=mem(kep(0,(1-e)/.45,1));w[k]=t}
      for(let l=0;l<40;l++){const N=B.slice();for(let j=1;j<NY-1;j++)for(let i=1;i<NX-1;i++){const k=j*NX+i;for(let e=0;e<3;e++)N[k*3+e]=(B[(k-1)*3+e]+B[(k+1)*3+e]+B[(k-NX)*3+e]+B[(k+NX)*3+e])/4}B=N}
      const m=so('mm_muc',.8),o=new Map(),g=TOC.geometry.attributes;for(let k=0;k<NX*NY;k++)if(w[k]>0){v.fromArray(LN,k*3).multiplyScalar(1-m*w[k]);v.x+=B[k*3]*m*w[k];v.y+=B[k*3+1]*m*w[k];v.z+=B[k*3+2]*m*w[k];v.normalize().toArray(LN,k*3);const h=Math.floor(F[k*3]/.004)*1000+Math.floor(F[k*3+1]/.004);o.has(h)?o.get(h).push(k):o.set(h,[k])}
      const u=new T.Vector3();for(let i=0;i<la.length;i++){if(la[i]>.5)continue;const x=HP[i*3],y=HP[i*3+1];let b=9,e=-1;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const k of o.get(Math.floor((x+a*.004)/.004)*1000+Math.floor((y+c*.004)/.004))||[]){const d=(F[k*3]-x)**2+(F[k*3+1]-y)**2;if(d<b){b=d;e=k}}
        if(e<0||b>6e-6||Math.abs(HP[i*3+2]-Zg[e])>.02)continue;u.fromArray(B,e*3).normalize().transformDirection(M0);v.fromArray(g.normal.array,i*3).lerp(u,m*w[e]).normalize().toArray(g.normal.array,i*3)}g.normal.needsUpdate=true}
    const A=LUOI_M.geometry.attributes;for(let k=0;k<NX*NY;k++){tam2(LX+(k%NX)*BU,LY+(k/NX|0)*BU,t3,3.5e-4);A.position.setXYZ(k,...t3);A.normal.setXYZ(k,LN[k*3],LN[k*3+1],LN[k*3+2])}A.position.needsUpdate=A.normal.needsUpdate=true;mui.m.visible=false};
  const M0=new T.Matrix4(),M1=new T.Matrix4();let ba=null;const he=(a,M)=>{const v=i=>new T.Vector3(a[i*3],a[i*3+1],a[i*3+2]),A=v(ba[0]),e=v(ba[1]).sub(A).normalize(),f=v(ba[2]).sub(A),z=e.clone().cross(f).normalize(),y=z.clone().cross(e);return M.makeBasis(e,y,z).setPosition(A)};
  function sau(t){ // gọi sau khi đầu đã đặt xong ở khung này
    if(dau){mau();dungLuoi();{const g=new T.BufferGeometry(),p=new Float32Array(NX*NY*3),u=new Float32Array(NX*NY*2),I=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=LX+i*BU,y=LY+j*BU;tam2(x,y,t3,2.5e-4+(k.noi||0));p.set(t3,k*3);u.set([x/W,1-y/H],k*2);if(i<NX-1&&j<NY-1&&!(NG0&&+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2&&Math.abs(x-722)<130&&y<1140)&&!(y<(NG0?900:k.tren||(SAN?.THANG?Q_YMIN:700))))I.push(k,k+1,k+NX,k+1,k+NX+1,k+NX)}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(LN.slice(),3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(I);const v=o.m.material;v.side=T.DoubleSide;const m=new T.Mesh(g,v);m.matrixAutoUpdate=false;m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=o.m.renderOrder;G.add(m);L.push({m});LUOI_M=m;o.m.visible=false;if(NG0)o.m.layers.disableAll()/* c.ve bật lại visible ở khung sau */}
      const gan=(x,y)=>{let b=9e9,k=0;for(let i=0;i<n;i++){const e=(X(i)-x)**2+(Y(i)-y)**2;if(e<b){b=e;k=i}}return k};ba=[gan(260,700),gan(1180,700),gan(720,1280)];he(R,M0).invert();datGoc();if(ai=='hiraku'&&(KTOC=='1'||KTOC=='3'))TOC=taoToc(c,q,G,M0,DINH,U,KTOC=='3');if(SAN&&ai=='hiraku'){tam(722,690,t3,0);U.daTr.value.set(`rgb(${mauDa(t3).join()})`);TOC=SAN.doiToc(c,q,G,M0,U);if(NG)apDau()}
      D.mat.forEach((cx,i)=>{tam(cx+(i?90:-90),D.ym+215,t3,0);const m=mauDa(t3),C=new T.Color(`rgb(${m.join()})`);mat[i].mi.m.material.color.copy(C).multiplyScalar(.95);mat[i].duoi.m.material.color.copy(C).multiplyScalar(.95)});
      const tripoMat=c.DONG.find(e=>e.d.nhom==q.nh&&/^tripo_node/.test(e.d.ten))?.m.material;
const khopDa=p=>{const C=new T.Color(`rgb(${mauDa(p).join()})`);if(tripoMat?.color)C.multiply(tripoMat.color);const ph=tripoMat?.userData;if(K2D&&ph?.tron&&ph.nhan)C.multiply(new T.Color(...ph.tron[1].map(v=>1-ph.nhan*(1-v))));/* da bà Tuyết phủ thêm lớp nâu */return C};
      khopDa_=khopDa;if(K2D)D.mat.forEach((cx,i)=>{tam(cx+(i?90:-90),D.ym+215,t3,0);const C=khopDa(t3);mat[i].mi.m.material.color.copy(C);mat[i].duoi.m.material.color.copy(C)});tam(D.mui[0],D.mui[1]-20-MUI_LEN,t3,0);mui.m.material.color.copy(khopDa(t3));
      dau=false}
    if(!mui.cao){mui.cao=1;const a=D.mui[0],b=D.mui[1]-20-MUI_LEN; // mũi ngắn, tròn mềm như mẫu
      for(let i=0;i<mui.a;i++)for(let j=0;j<mui.b;j++){const u=j/(mui.b-1),v=i/(mui.a-1),X=MUI_X0+(MUI_X1-MUI_X0)*u,Y=MUI_Y0+(MUI_Y1-MUI_Y0)*v,{h}=muiH(X,Y);
        datL(mui,i,j,a+X,b+Y,h+2.6e-4+(k.noi||0));const s=i*mui.b+j;mui.u[s*2]=u;mui.u[s*2+1]=1-v}mui.xong()}
    // mặt quay ngang thì mắt + mày bên gần máy lùi dần vào trong mặt (đầu Tripo mới)
    let LUI=0;if(NG0&&+new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nguyen')>=2){he(P.array,M1).multiply(M0);G.updateWorldMatrix(true,false);const v=new T.Vector3().setFromMatrixPosition(c.cam.matrixWorld).applyMatrix4(new T.Matrix4().copy(G.matrixWorld).multiply(M1).invert()).applyMatrix4(M0),a=Math.atan2(v.x-.0487,-(v.z+.0125))*57.3;window.GOC_MAT_=a;LUI=Math.sign(a)*mem(kep(0,(Math.abs(a)-40)/45,1))*+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('luimat')||85)}
    const LX_=e=>(e?LUI>0:LUI<0)?LUI:0;
    q.hinh.mat.forEach((h,e)=>{const m=mat[e],cx=D.mat[e],lx_=LX_(e),dat=(r,i,j,x,y,h)=>{tam(x+lx_,y,t3,h);const s=i*r.b+j;r.p.set(t3,s*3);r.u[s*2]=x/W;r.u[s*2+1]=1-y/H};
      for(let i=0;i<NS;i++){const [x,yt]=h.tr[i],yd=h.du[i][1],s=-1+2*i/(NS-1),v=Math.pow(1-Math.pow(Math.abs(s),2.3),.62);
        for(let j=0;j<15;j++){const y=yt+(yd-yt)*j/14;dat(m.cau,i,j,x,y,vom(x,y,cx)+1.3e-3)}
        // mí trên: miếng da dày từ nếp mí xuống mép, ôm cầu mắt
        const yn=K2D?Math.min(D.ym+24-v*D.ry*.94-14,yt-12-22*v):Math.min(D.ym+24-v*D.ry*1.26-16,yt-10);
        for(let j=0;j<13;j++){const w=j/12,y=yn+(yt-yn)*w;dat(m.mi,i,j,x,y,2e-5+(vom(x,y,cx)+k.mi*(.35+.65*v)+1.2e-3)*mem(Math.min(1,w*1.7)))}
        const d=h.day[i]*(D.sat?1+.9*h.nh:1)*(1+(ai=='ga'||ai=='hiraku'||ai=='nam'?.45:.2)*SONG_);for(let j=0;j<9;j++){const g=Math.PI*j/8;dat(m.vien,i,j,x,yt-Math.cos(g)*d*.52-d*.16,1.2e-3+vom(x,yt,cx)+k.mi*.55*(.35+.65*v)+Math.sin(g)*(.0003+d*1.1e-5))}
        const dr=13*(.25+.75*v);for(let j=0;j<7;j++){const g=Math.PI*j/6;dat(m.duoi,i,j,x,yd-Math.cos(g)*dr+dr*.7,2e-5+(vom(x,yd,cx)+1.2e-3)*(1-j/6)+Math.sin(g)*.0004*v)}}
      if(D.longMi){m.long||=[0,1,2].map(()=>luoi(7,3,vMi));const ng=e?1:-1;m.long.forEach((L,l)=>{const f=[.70,.82,.93][l],ii=Math.round((ng>0?f:1-f)*(NS-1)),[bx,by]=h.tr[ii],nhm=h.nh,gc=[-62,-40,-16][l]+nhm*58,dai=[66,74,66][l],a=gc*Math.PI/180;
        for(let i=0;i<7;i++){const s=i/6,X=bx+ng*Math.cos(a)*dai*s,Y=by-4+Math.sin(a)*dai*s-14*s*s*(1-nhm),w=(1-s*.9)*8;for(let j=0;j<3;j++){const t=j-1;dat(L,i,j,X-Math.sin(a)*ng*t*w,Y+Math.cos(a)*t*w,1.6e-3+(t?0:.0006)*(1-s)+.0045*s)}}})}
      m.cau.m.visible=h.nh<.97;for(const g of Object.values(m).flat())g.xong()});
    /* mày nhướng cao: vùng sát chân tóc gồ ghề -> kéo dài theo mặt trán phẳng bên dưới */
    const YK=D.YK||530,datM=(r,i,j,x,y,h)=>{if(!K2D||y>=YK)return dat(r,i,j,x,y,h);const u=[0,0,0],v=[0,0,0];tam(x,YK,u,h);tam(x,YK+50,v,h);const k=(YK-y)/50,s=i*r.b+j;r.p.set(u.map((a,n)=>a+(a-v[n])*k),s*3);r.u[s*2]=x/W;r.u[s*2+1]=1-y/H};
    // 25/12 Thép: mày rậm bằng lông — nhiều cụm sợi quét ra ngoài, mép lởm chởm, đầu dày đuôi thon
    if(D.mayRam)q.hinh.may.forEach(({a,b},e)=>{const r=may[e],C=r.m.geometry.attributes.color,lay=(A,s)=>{const f=Math.min(29.999,s*30),i=f|0,u=f-i;return[A[i][0]*(1-u)+A[i+1][0]*u,A[i][1]*(1-u)+A[i+1][1]*u]};
      for(let i=0;i<111;i++){const s=i/110,A=lay(a,s),B=lay(b,s),mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,ph=Math.pow(Math.min(1,s/.10+.06),.55)*(1-.72*mem((s-.42)/.58))*.5*(B[1]-A[1])*.92,cong=-16*Math.sin(Math.PI*Math.min(1,s*1.05))+20*s*s;
        const tua=(1-.5*s)*15,yT=my+cong-ph-tua*(.35+.16*Math.sin(s*23)+.10*Math.sin(s*41+1)),yB=my+cong+ph+tua*(.2+.14*Math.sin(s*19+2)+.08*Math.sin(s*37));
        for(let j=0;j<31;j++){const g=Math.PI*j/30,w=(1-Math.cos(g))/2,soi=Math.sin(w*27+s*7+Math.sin(s*8)*.7),soi2=Math.sin(w*41+s*11+1);
          datM(r,i,j,LX_(e)+mx,yT+(yB-yT)*w,2e-4+Math.sin(g)*Math.pow(Math.min(1,s*9+.15),.6)*(1-.55*s)*(.0052+.0006*soi+.0002*soi2));const m=.020+.012*Math.max(0,soi)+.005*Math.max(0,soi2);C.setXYZ(i*31+j,m*1.04,m,m*.98)}}C.needsUpdate=true;r.xong()});
    else q.hinh.may.forEach(({a,b},e)=>{for(let i=0;i<31;i++){const cu=D.catMay&&D.catMay[0]===e&&i/30>D.catMay[1],A=a[cu?Math.floor(D.catMay[1]*30):i],B=cu?A:b[i];for(let j=0;j<11;j++){const g=Math.PI*j/10,w=(1-Math.cos(g))/2,s=i/30;datM(may[e],i,j,LX_(e)+A[0]+(B[0]-A[0])*w,A[1]+(B[1]-A[1])*w,(K2D?1.2e-3:1e-4)+(K2D?.35*Math.sin(g)*k.may:(1+.16*Math.sin(j*2.4+i*.9))*Math.sin(g)*k.may*Math.pow(Math.min(1,s*7+.25),.5)*Math.pow(1-s*.96,.55)))}}may[e].xong();if(D.anMay===e)may[e].m.visible=false});
    if(ria)veRia(Math.max(0,Math.min(1,q.hinh.mieng?.mo||0)));
    if(mieng3){mieng3.ve(q.hinh.mieng);goMa(kep(0,q.hinh.mat[0]?.cg||0,1))}
    if(TOC){he(P.array,TOC.matrix);TOC.matrixWorldNeedsUpdate=true;U.xGio.value.setFromMatrix4(TOC.matrix);U.tGio.value=t||0}
    he(P.array,M1).multiply(M0);const chu=c.DONG.find(e=>e.d.nhom==q.nh&&/^tripo_/.test(e.d.ten));for(const r of L){if(chu)r.m.layers.mask=chu.m.layers.mask;/* người ẩn thì mặt ẩn theo (Thép, cảnh cuối) */r.m.matrix.copy(M1);r.m.matrixWorldNeedsUpdate=true}
    window.SOI_={LUOI_M,mat,may,mui,TOC,q};
    if(KHONG_MAT)for(const r of L)r.m.visible=false;
    q.tex2.needsUpdate=true}
  return{sau}}
