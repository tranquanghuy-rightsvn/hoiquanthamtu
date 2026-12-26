// 24/12: SỢI TÓC THẬT mọc trên khối tóc, chải theo chiều từng lọn, đuôi bay nhẹ. Hệ trục mặt: x phải, y XUỐNG, z ra SAU. Chỉ dùng khi &mm=2
import * as T from 'three';
const nn=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
// gió: dùng CHUNG cho khối tóc và sợi để hai thứ đi cùng nhau
export const GIO=`uniform float tGio,mGio;uniform vec3 dGio;
vec3 gioToc(vec3 p){float d=length(p-dGio),w=smoothstep(.09,.20,d);w*=w;float f=dot(p,vec3(31.,17.,23.));
 float a=sin(tGio*1.7+f)*.6+sin(tGio*2.9+f*1.7)*.28+.25,b=sin(tGio*1.3+f*.8+1.);return vec3(a*.0042,-abs(b)*.0010,-abs(a)*.0016)*w*mGio;}
`;
export function taoToc(c,q,G,M0,DINH,U,LON){
  const pos=[],ma=[],tri=[];const v=new T.Vector3();
  for(const e of c.DONG)if(e.d.nhom==q.nh&&/^tripo_material/.test(e.d.nhm[0][2]||'')&&e.m.material.map){
    const g=e.m.geometry,A=g.attributes.position,uv=g.attributes.uv.array,ix=g.index?g.index.array:null,im=e.m.material.map.image,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const px=x.getImageData(0,0,im.width,im.height),fr=a=>a-Math.floor(a),o=pos.length;
    for(let i=0;i<A.count;i++){v.fromArray(A.array,i*3).applyMatrix4(M0);pos.push([v.x,v.y,v.z]);const X=Math.min(im.width-1,fr(uv[i*2])*im.width|0),Y=Math.min(im.height-1,(1-fr(uv[i*2+1]))*im.height|0),z=(Y*im.width+X)*4,[r,l,b]=[px.data[z],px.data[z+1],px.data[z+2]];ma.push(v.y<.085&&Math.max(r,l,b)<82&&r-b<32)}
    const n=ix?ix.length:A.count;for(let f=0;f<n;f+=3){const a=o+(ix?ix[f]:f),b=o+(ix?ix[f+1]:f+1),d=o+(ix?ix[f+2]:f+2);if(ma[a]&&ma[b]&&ma[d])tri.push([a,b,d])}}
  // gộp đỉnh trùng, pháp tuyến mịn
  const id=new Map(),P=[],N=[],dt=[];{let o=0;for(const e of c.DONG)if(e.d.nhom==q.nh&&/^tripo_material/.test(e.d.nhm[0][2]||'')&&e.m.material.map){const a=e.m.geometry.attributes.goc;for(let i=0;i<a.count;i++)a.array[i*4+3]=ma[o+i]?3:2;a.needsUpdate=true;o+=a.count}} // khối tóc bay cùng sợi
  const map=pos.map((p,i)=>{if(!ma[i])return -1;const k=p.map(a=>Math.round(a*5e3)).join();if(!id.has(k)){id.set(k,P.length);P.push(p);N.push([0,0,0])}return id.get(k)});
  let tong=0,huong=0;const D=DINH.value.toArray(),C=[D[0],D[1]+.09,D[2]];
  const tr=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],dv=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},ct=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  const F=tri.map(t=>t.map(i=>map[i]));for(const [a,b,d] of F){const n=cr(tr(P[b],P[a]),tr(P[d],P[a])),s=Math.hypot(...n)/2;tong+=s;dt.push(tong);huong+=dot(n,tr(P[a],C));for(const i of[a,b,d])N[i]=ct(N[i],n,1)}
  const dau=huong<0?-1:1;for(let i=0;i<N.length;i++)N[i]=dv(N[i].map(a=>a*dau));
  // lưới tra điểm gần
  const O=.008,o_=new Map(),kh=(a,b,d)=>(a+64)*16384+(b+64)*128+d+64,ck=p=>p.map(a=>Math.floor(a/O));P.forEach((p,i)=>{const k=kh(...ck(p));o_.has(k)?o_.get(k).push(i):o_.set(k,[i])});
  const quanh=(p,f)=>{const [a,b,d]=ck(p);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const t=o_.get(kh(a+i,b+j,d+k));if(t)for(const e of t)f(e)}};
  const gan=(p,n)=>{let b=9e9,k=-1;quanh(p,i=>{if(n&&dot(N[i],n)<.2)return;const e=(P[i][0]-p[0])**2+(P[i][1]-p[1])**2+(P[i][2]-p[2])**2;if(e<b){b=e;k=i}});return[k,Math.sqrt(b)]};
  // chiều lọn = hướng mặt ít cong nhất; chiều + là đi xa đỉnh đầu
  let H=P.map((p,i)=>{const n=N[i],xa=dv(tr(p,D)),u=dv(ct(xa,n,-dot(xa,n))),w=cr(n,u);let a=0,b=0,d=0;quanh(p,j=>{const m=tr(N[j],n);if(dot(N[j],n)<.1)return;const r=tr(P[j],p),k=Math.exp(-dot(r,r)/5e-5),x=dot(m,u),y=dot(m,w);a+=k*x*x;b+=k*y*y;d+=k*x*y});
    const g=.5*Math.atan2(2*d,a-b)+Math.PI/2,ro=Math.hypot(2*d,a-b)/(a+b+1e-9);let h=ct(u.map(z=>z*Math.cos(g)),w,Math.sin(g));if(dot(h,u)<0)h=h.map(z=>-z);return dv(ct(u.map(z=>z*.45),h,1.4*ro))});
  for(let l=0;l<(LON?22:12);l++)H=P.map((p,i)=>{let s=H[i];quanh(p,j=>{if(dot(N[j],N[i])>.5){const r=tr(P[j],p);s=ct(s,H[j],Math.exp(-dot(r,r)/3e-5))}});return dv(ct(s,N[i],-dot(s,N[i])))});
  // KIỂU LỌN (theo ảnh mẫu user 24/12): lọn dài, trong lọn sợi tụ dần về một đuôi nhọn, xếp lớp như ngói
  const GD=[],MOI=LON?110:0,MM_=14;
  if(LON){const X0=(D[0]),Z0=D[2],CC=[X0,-.052,Z0],A1=72,B1=36,R=new Float32Array(A1*B1),co=new Float32Array(A1*B1);
    const ij=u=>[(Math.atan2(u[0],-u[2])/Math.PI/2+.5)*A1,Math.acos(Math.max(-1,Math.min(1,-u[1])))/Math.PI*B1];
    // vỏ trơn bao ngoài khối tóc cũ
    for(const p of P){const d=tr(p,CC),l=Math.hypot(...d),[a,b]=ij(d.map(x=>x/l)),k=(b|0)*A1+((a|0)%A1);if(l>R[k]){R[k]=l;co[k]=1}}
    let S_=R.map((x,k)=>x*co[k]),W_=Float32Array.from(co);for(let l=0;l<14;l++){const s2=new Float32Array(A1*B1),w2=new Float32Array(A1*B1);for(let b=0;b<B1;b++)for(let a=0;a<A1;a++)for(const [x,y,k] of[[0,0,4],[1,0,2],[-1,0,2],[0,1,2],[0,-1,2]]){let bb=b+y,aa=a+x;if(bb<0){bb=0;aa+=A1/2}if(bb>=B1)bb=B1-1;const e=bb*A1+(aa+A1)%A1;s2[b*A1+a]+=S_[e]*k;w2[b*A1+a]+=W_[e]*k}S_=s2.map(x=>x/12);W_=w2.map(x=>x/12)}
    const vo=u=>{const [a0,b0]=ij(u),a=a0-.5,b=Math.max(0,Math.min(B1-1.001,b0-.5)),ai=Math.floor(a),bi=b|0,g=(i,j)=>{const e=Math.min(B1-1,j)*A1+(i%A1+A1)%A1;return W_[e]>1e-6?S_[e]/W_[e]:.13},x=a-ai,y=b-bi;return (g(ai,bi)*(1-x)+g(ai+1,bi)*x)*(1-y)+(g(ai,bi+1)*(1-x)+g(ai+1,bi+1)*x)*y};
    const XO=dv([.30,-1,.10]); // xoáy: đỉnh đầu, lệch sang phải ảnh
    const noi=(x,b)=>{for(let i=1;i<b.length;i++)if(x<b[i][0]){const u=(x-b[i-1][0])/(b[i][0]-b[i-1][0]);return b[i-1][1]+(b[i][1]-b[i-1][1])*u*u*(3-2*u)}return b[b.length-1][1]};
    const chan=u=>{const g=Math.atan2(u[0],-u[2])*57.3,a=Math.abs(g),tr_=[[0,-.024],[25,-.022],[45,-.016],[60,-.002],[70,.018],[79,.050],[87,.040],[95,-.004],[118,.000],[140,.056],[181,.078]],ph=[[0,-.024],[14,-.032],[30,-.034],[46,-.014],[60,-.002],[70,.018],[79,.050],[87,.040],[95,-.004],[118,.000],[140,.056],[181,.078]];return noi(a,g<0?tr_:ph)}; // đuôi tóc dừng ở cao độ nào theo góc quanh đầu; bên phải ảnh hé trán chỗ rẽ ngôi
    window.VO_={R0:vo([0,-1,0]),F:vo([0,0,-1]),X:vo([1,0,0])};
    const chieu=(u,rn)=>{let t=ct(u,XO,-dot(u,XO));t=dv(t);t=ct(t,XO,-.0);const truoc=Math.max(0,-u[2]),trai=u[0]<.34?1:-.25,cao=Math.max(0,Math.min(1,(-u[1]+.25)*1.4));let v=ct(ct(t,[-1,.10,0],1.15*truoc*trai*(.35+.65*cao)),[0,1,0],.45);v=ct(v,u,-dot(v,u));v=dv(v);const gx=Math.max(0,Math.min(1,1-(chan(u)-(CC[1]+u[1]*.14))/.075)),xu=dv(ct([0,1,0],u,-u[1]));v=dv(ct(v.map(x=>x*(1-.62*gx)),xu,.62*gx));const w=cr(u,v);return dv(ct(v,w,rn))};
    for(let thu=0;GD.length<520&&thu<20000;thu++){const z=nn(thu,51)*1.75-.75,a=nn(thu,52)*Math.PI*2,q_=Math.sqrt(1-Math.min(1,z*z));let u=[q_*Math.sin(a),-z,-q_*Math.cos(a)];if(z<-1)continue;const p0=ct(CC,u,vo(u));if(p0[1]>chan(u)-.026)continue;
      if(GD.some(g=>g.u0.reduce((s,x,j)=>s+(x-u[j])**2,0)<.0082))continue;const u0=u,goc=Math.acos(Math.max(-1,Math.min(1,dot(u,XO)))),nhac=.0010+.0062*Math.max(0,1-goc/1.7)+.0022*nn(thu,55),rn=(nn(thu,53)-.5)*.34,ngan=goc<1.25&&nn(thu,60)<.42,dai=ngan?.058+.034*nn(thu,54):(.075+.055*nn(thu,54))*(u[2]<-.2?1.5:1),bu=.0045,L=[];let di=0,het=-1;const lech=(nn(thu,56)-.5)*.030,hat=ngan?.012+.012*nn(thu,59):nn(thu,59)<.25?.012:.004;
      for(let s=0;s<60;s++){const r=vo(u)*(.975-.045*Math.max(0,-u[2])*Math.max(0,Math.min(1,(u[1]+.35)*2.2))),p=ct(CC,u,r),h=chieu(u,rn);L.push([p,u,h]);if(di>dai||p[1]>chan(u)+lech)break;u=dv(ct(u,h,bu/r));di+=bu}
      if(L.length<8)continue;const n=L.length;L.forEach((e,s)=>{const f=s/(n-1);e[0]=ct(e[0],e[1],nhac*Math.min(1,f*4)*(1-.35*f)+hat*f*f*f*(ngan?.55+.45*nn(thu,57):nn(thu,57)-.2))});GD.push({u0,g0:p0,L,i:thu,r:.0100+.0060*nn(thu,58)})}
    U.co.value.set(...CC,.11)}
  const SO=LON?GD.length*MOI:34000,M=LON?MM_:7,p3=new Float32Array(SO*M*6),n3=new Float32Array(SO*M*6),t3=new Float32Array(SO*M*6),mau=new Float32Array(SO*M*6),k4=new Float32Array(SO*M*8),I=new Uint32Array(SO*(M-1)*6);let e=0,z=0;
  const xuat=(i,L,sang,mauS)=>{for(let s=0;s<M;s++){const [x,y]=L[s],t=dv(tr(L[Math.min(M-1,s+1)][0],L[Math.max(0,s-1)][0])),f=s/(M-1),nau=mauS;
      for(let j=0;j<2;j++){const V=(i*M+s)*2+j;p3.set(x,V*3);n3.set(y,V*3);t3.set(t,V*3);mau.set([.0092*nau,.0074*nau,.0068*nau].map(a=>a*(.5+.6*f)),V*3);k4.set([j?1:-1,f,sang,i%997],V*4)}
      if(s<M-1){const V=(i*M+s)*2;I.set([V,V+1,V+2,V+2,V+1,V+3],z);z+=6}}};
  if(LON)GD.forEach((g,gi)=>{const lay=f=>{const k=f*(g.L.length-1),a=Math.min(g.L.length-2,k|0),w=k-a,A=g.L[a],B=g.L[a+1];return[0,1,2].map(j=>A[j].map((x,e)=>x+(B[j][e]-x)*w))},mL=.55+.95*nn(g.i,46),ngh=(nn(g.i,47)-.5)*.5,ngd=(nn(g.i,48)-.5)*.35;
    for(let k=0;k<MOI;k++){const i=gi*MOI+k,lac=nn(i,4)<.035,u=(nn(i,2)*2-1)*(lac?1.35:1),cao=nn(i,3),ket=(lac?.80:.90)+.10*nn(i,5),bd=.05*nn(i,6),tu=nn(i,7),L=[];
      for(let s=0;s<M;s++){const f=s/(M-1),[p,n0,h0]=lay(Math.min(1,bd+(ket-bd)*f)),n=dv(n0),h=dv(h0),b=dv(cr(n,h)),be=(.62+.38*Math.min(1,f*3.5))*Math.pow(1-Math.pow(f,1.7),.95),x=u*be,vong=1-x*x*.8;
        const o=ct(ct(p,b,x*g.r+(lac?.0012*Math.sin(f*5+tu*6):0)),n,(vong-.55)*.0026*be+(cao-.5)*.0009+(lac?.0012*f:0)-(f<.12?(.12-f)*.012:0));L.push([o,LON?dv(ct(ct(n,b,x*.9+ngh),h,ngd)):n])}
      xuat(i,L,tu,mL*(.7+.6*tu))}});
  else for(let i=0;i<SO;i++){const r=nn(i,1)*tong;let lo=0,hi=dt.length-1;while(lo<hi){const m=lo+hi>>1;dt[m]<r?lo=m+1:hi=m}
    const [a,b,d]=F[lo];let u=nn(i,2),w=nn(i,3);if(u+w>1){u=1-u;w=1-w}let p=P[a].map((x,j)=>x+(P[b][j]-x)*u+(P[d][j]-x)*w),n=N[a],h=H[a];
    const bay=nn(i,4)<.006,dai=(.0042+.0034*nn(i,5))*(bay?1.15:1),nhac=bay?.0010+.0010*nn(i,6):.0002+.0004*nn(i,6),lech=(nn(i,7)-.5)*(bay?.4:.16),sang=nn(i,8),L=[];let tudo=0;
    for(let s=0;s<M;s++){const f=s/(M-1);L.push([ct(p,n,s?nhac*(.35+.65*f):-.0006),n]);if(tudo>1){while(L.length<M)L.push(L[L.length-1]);break}
      const hh=dv(ct(h,cr(n,h),lech*(1-f)));let m=ct(p,hh,dai);const [g,xa]=gan(m,n);if(g>=0&&xa<.0045){m=ct(m,N[g],-dot(tr(m,P[g]),N[g])*.9);n=dv(ct(N[g],n,.5));const hop=dot(H[g],h);if(hop>.55)h=dv(ct(H[g],h,1.6))}else{tudo=2;m=ct(p,h,dai*(bay?.6:.16*nn(i,9)))}p=m}
    for(let s=0;s<M;s++){const [x,y]=L[s],t=dv(tr(L[Math.min(M-1,s+1)][0],L[Math.max(0,s-1)][0])),f=s/(M-1),nau=.55+.9*sang*sang;
      for(let j=0;j<2;j++){const V=(i*M+s)*2+j;p3.set(x,V*3);n3.set(y,V*3);t3.set(t,V*3);mau.set([.0115*nau,.0092*nau,.0084*nau].map(a=>a*(.6+.55*f)),V*3);k4.set([j?1:-1,f,sang,i%997],V*4)}
      if(s<M-1){const V=(i*M+s)*2;I.set([V,V+1,V+2,V+2,V+1,V+3],z);z+=6}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p3,3));g.setAttribute('normal',new T.BufferAttribute(n3,3));g.setAttribute('chieu',new T.BufferAttribute(t3,3));g.setAttribute('color',new T.BufferAttribute(mau,3));g.setAttribute('soi',new T.BufferAttribute(k4,4));g.setIndex(new T.BufferAttribute(I,1));
  const m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.7,specularIntensity:LON?.12:.35,side:T.DoubleSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='attribute vec3 chieu;attribute vec4 soi;varying vec3 vCh,vSg;varying float vTo,vS;\n'+GIO+s.vertexShader
    .replace('#include <beginnormal_vertex>','vec3 mat_=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;vec3 ngang=normalize(cross(chieu,mat_-position));vec3 objectNormal=normalize(normal+ngang*soi.x*.55);')
    .replace('#include <begin_vertex>','vec3 transformed=position+gioToc(position)+ngang*soi.x*.00026*(1.-.85*soi.y*soi.y);float ss=soi.y*soi.y;vCh=normalize((modelViewMatrix*vec4(chieu,0.)).xyz);vSg=normalize((modelViewMatrix*vec4(.25,-1.,-.55,0.)).xyz);vTo=soi.z;vS=soi.y;transformed+=vec3(sin(tGio*2.3+soi.w),0.,cos(tGio*1.9+soi.w*1.3))*.0011*ss*mGio;')
    // mặt sau không được lật pháp tuyến: sợi luôn sáng theo khối tóc
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
     .replace('#include <opaque_fragment>',LON?`{vec3 V_=normalize(vViewPosition),T1=normalize(vCh+normal*(.10+(vTo-.5)*.16)),T2=normalize(vCh-normal*(.12+(vTo-.5)*.22)),Hh=normalize(vSg+V_);float a1=dot(T1,Hh),a2=dot(T2,Hh);
      float d_=clamp(dot(normal,vSg)*.75+.35,0.,1.),k1=pow(max(0.,1.-a1*a1),70.),k2=pow(max(0.,1.-a2*a2),16.);float sg=dot(totalDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),1e-4);
      outgoingLight+=sg*d_*(k1*vec3(.044,.040,.039)*(.45+.9*vTo)+k2*vec3(.017,.0135,.012));}\n#include <opaque_fragment>`:'#include <opaque_fragment>');
    s.fragmentShader='varying vec3 vCh,vSg;varying float vTo,vS;\n'+s.fragmentShader};
  const o=new T.Mesh(g,m);o.matrixAutoUpdate=false;o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true;G.add(o);window.TOC_=[P.length,F.length,tong,GD.length];return o}
