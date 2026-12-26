// 24/12: MIỆNG KHỐI THẬT cho mặt &mm=2 (user: "làm cái miệng 3d đi, 2d lạc quẻ")
// môi = hai dải khối nổi quanh khe miệng, mép ngoài tan vào da; lòng miệng = khoang sâu dò tia (răng cong theo hàm, lưỡi, vách) nên quay ngang vẫn có chiều sâu
import * as T from 'three';
const NS=49,NM=13;
const DO_LUOI=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('luoi')==='do'; // máy dò: window.DO_=1 thì ẩn lưỡi
const BO_LUOI=new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('luoi')==='0'; // 25/12 user chốt: giữ mặt cũ, chỉ bỏ lưỡi hồng
const SONG_=Math.min(1,(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('song'))||0)/2); // 25/12 &song=1|2: mặt 'có hồn' (user: mặt lì, đơ). 0 = y bản cũ

const mem=u=>u<=0?0:u>=1?1:u*u*(3-2*u),tron_=(a,b,t)=>a+(b-a)*t;
// p: nét mặt | mo: độ há | rong,tron: khẩu hình | trả về viền trên/dưới của khe miệng (điểm ảnh mặt 1400x1500)
export function vienMieng(D,p,mo,rong,tron){
  mo=Math.max(0,mo);/* lấy đà/vượt đà làm mo âm -> pow ra NaN, miệng biến mất */
  const [a,b]=D.mieng,c=p.mc*74,l=p.mx*60,q=mem(mo/.14),e=Math.max(0,rong-1)*10,wN=176*p.mw,wM=(142-43*tron+6*e)*(1+(p.mw-.9)*.6)*(D.mRong||1),w=tron_(wN,wM,q),
    h=q*(16+132*Math.pow(mo,.95))*(D.mCao||1)*(1-.12*SONG_*tron),cuN=c*.65+5,kn=tron_(cuN*.6,5+Math.max(-9,Math.min(20,c*.32)),q),yt=tron_(b+cuN*.6,b-14-h*.10,q),tr=[],du=[];
  const vo=SONG_?q*h*(.10+.36*tron):0,ks=SONG_?1-.85*tron*q:1;
  for(let i=0;i<NS;i++){const g=Math.PI*i/(NS-1),u=-Math.cos(g),X=a+w*u,k=1-u*u,y=yt+vo*(.55-Math.pow(k,.55))+(1-q)*1.1*(Math.exp(-u*u/.02)-.6*Math.exp(-((Math.abs(u)-.34)**2)/.03))-kn*ks*(tron_(u*u,Math.pow(Math.abs(u),2.4),q))-(u>0?l*u*.7:0),khe=(4.2+3.2*SONG_)*Math.pow(k,.42);
    tr.push([X,y-khe*(1-q)]);du.push([X,y+khe*(1-q)+h*Math.pow(1-Math.pow(Math.abs(u),2.3),.62)])}
  return{tr,du,w,h,q,yt,a,b,tron,vo}}
const vo_=H=>(H.vo||0)*.45;
export function taoMiengKhoi({D,luoi,tam2,daAm,mauDa}){
  const U={eX:{value:new T.Vector3()},eY:{value:new T.Vector3()},eZ:{value:new T.Vector3()},kM:{value:new T.Vector4()},kN:{value:new T.Vector4()}};
  const vMoi=()=>{const v=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.62,specularIntensity:.22,vertexColors:true,transparent:true,alphaTest:.03,depthWrite:true,side:T.DoubleSide});daAm(v);const cu=v.onBeforeCompile;v.onBeforeCompile=(s,r)=>{cu?.call(v,s,r);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor*=clamp(vColor,vec4(.42,.42,.42,0.),vec4(1.));')};v.customProgramCacheKey=()=>'moi_khoi1';return v}; // kẹp màu: tam giác mỏng ở mép ngoại suy ra chấm đỏ
  const vLong=new T.MeshPhysicalMaterial({color:0xffffff,roughness:1,specularIntensity:0,side:T.DoubleSide});
  vLong.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='attribute vec2 pm;uniform vec3 eX,eY,eZ;varying vec2 vPm;varying vec3 vTi,vA,vB,vC;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vPm=pm;vec3 cl_=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz,d_=position-cl_;vTi=vec3(dot(d_,eX),dot(d_,eY),-dot(d_,eZ));vA=normalMatrix*eX;vB=normalMatrix*eY;vC=normalMatrix*eZ;`);
    s.fragmentShader=`varying vec2 vPm;varying vec3 vTi,vA,vB,vC;uniform vec4 kM,kN;
      // kM: nửa rộng, độ há, y mép trên, độ hở(0..1) | kN: y mép răng, y đỉnh lưỡi, tròn, -
      vec3 mMau,mPh;
      void doMieng(){vec3 d=normalize(vTi);d.z=max(d.z,.12);d/=d.z;d.xy*=${(1-.62*SONG_).toFixed(3)};vec3 p=vec3(vPm,0.);float w=kM.x,B=1.5;mMau=vec3(.030,.006,.005);mPh=vec3(0.,0.,1.);
        for(int i=0;i<92;i++){p+=d*B;float u=p.x/w,zR=9.+62.*u*u;
          if(p.y<kN.x&&p.z>zR&&p.z<zR+26.){float t=smoothstep(kM.z-6.,kM.z+13.,p.y);mMau=mix(vec3(.36,.27,.23),vec3(${SONG_?'.74,.69,.62':'.90,.86,.79'}),t)*(1.-.45*smoothstep(.55,1.05,abs(u)));mPh=normalize(vec3(-u*.9*-1.,.12,1.));return;}
          vec3 q=(p-vec3(0.,kN.y+46.,74.))/vec3(w*.66,46.,64.);float r=dot(q,q);
          if(${SONG_||BO_LUOI?'false':DO_LUOI?'r<1.&&kN.w<.5':'r<1.'}){float ranh=1.-.22*exp(-p.x*p.x/60.);mMau=vec3(${SONG_?'.36,.075,.070':'.60,.165,.15'})*ranh*(1.-.5*smoothstep(20.,95.,p.z));mPh=normalize(vec3(q.x,q.y*1.2,-q.z)*vec3(1.,1.,1.));return;}
          float vach=112.*sqrt(max(0.,1.-u*u*.62));
          if(p.z>vach||abs(u)>1.12){mMau=mix(vec3(${BO_LUOI?'.165,.032,.025':SONG_?'.150,.026,.020':'.120,.015,.013'}),vec3(${BO_LUOI?'.075,.014,.011':SONG_?'.050,.009,.008':'.020,.003,.003'}),smoothstep(4.,70.,p.z));mPh=vec3(-u*.6,0.,1.);return;}}}
`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndoMieng();diffuseColor.rgb=mix(vec3(.022,.005,.004),mMau,smoothstep(.25,.95,kM.w));').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(vA*mPh.x+vB*mPh.y+vC*mPh.z);')};
  vLong.customProgramCacheKey=()=>'long_mieng1';if(SONG_){vLong.polygonOffset=true;vLong.polygonOffsetFactor=-1;vLong.polygonOffsetUnits=-10}
  const long=luoi(NS,NM,vLong),moi=[luoi(NS,NM,vMoi()),luoi(NS,NM,vMoi())];if(SONG_)for(const m of moi){m.m.material.polygonOffset=true;m.m.material.polygonOffsetFactor=-1.4;m.m.material.polygonOffsetUnits=-20}moi.forEach(m=>{m.m.renderOrder=7});long.m.renderOrder=5;long.m.receiveShadow=false;
  const pm=new T.BufferAttribute(new Float32Array(NS*NM*2),2);long.m.geometry.setAttribute('pm',pm);
  for(const m of moi)m.m.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(NS*NM*4).fill(1),4));
  let dau=true;const v=[0,0,0],z=[0,0,0],dat=(r,i,j,x,y,h)=>{tam2(x,y,v,h);r.p.set(v,(i*r.b+j)*3)};
  return{long,moi,ve(H){for(const r of [long,...moi])r.m.visible=!!H;if(!H)return;
    if(dau){dau=false;const [a,b]=D.mieng,V=(x,y,h=0)=>{tam2(x,y,v,h);return new T.Vector3(...v)};
      U.eZ.value.copy(V(a,b,.01).sub(V(a,b)).normalize());U.eX.value.copy(V(a+70,b).sub(V(a-70,b)));window.MIENG_DV_=U.eX.value.length()/140;U.eX.value.normalize();U.eY.value.copy(V(a,b+50).sub(V(a,b-50)));for(const e of[U.eX.value,U.eY.value])e.addScaledVector(U.eZ.value,-e.dot(U.eZ.value)).normalize();
      const da=mauDa([...V(a,b+120).toArray()]);for(const m of moi){m.m.material.color.copy(da);m.da=da.clone()}
      moi.forEach((m,e)=>{const c=m.m.geometry.attributes.color;for(let i=0;i<NS;i++)for(let j=0;j<NM;j++){const s=j/(NM-1),u=Math.abs(-Math.cos(Math.PI*i/(NS-1))),k=mem(s/.62),t=Math.pow(s,1.25)*(1-.45*u*u);c.setXYZW(i*NM+j,1-(e?.17:.20)*t,1-(e?.50:.54)*t,1-(e?.52:.56)*t,mem(s/.92))}c.needsUpdate=true})}
    const {tr,du,w,h,q,yt,a,tron}=H;
    U.kM.value.set(w,h,yt,q);if(SONG_){const r=mem((h-46)/12)*(1-mem((tron-.25)/.3));U.kN.value.set(yt-vo_(H)+Math.min(22,5+h*.15)*r-40*(1-r),yt+h*(.84+.10*tron),tron,0)}else U.kN.value.set(yt+Math.min(30,4+h*.27)*mem((h-14)/22)-20*(1-mem((h-14)/22)),yt+h*(.70-.02*tron),tron,window.DO_?1:0);
    for(let i=0;i<NS;i++){const A=tr[i],B=du[i];for(let j=0;j<NM;j++){const s=j/(NM-1),y=A[1]+(B[1]-A[1])*s;dat(long,i,j,A[0]+(a-A[0])*.02,y-(s>.5?q*(s-.5)*4:0),4.6e-4+9e-4*SONG_*q);pm.setXY(i*NM+j,A[0]-a,y)}}
    pm.needsUpdate=true;long.xong();
    // môi: s=0 mép ngoài (tan vào da) -> đỉnh khối -> s=1 cuộn vào trong khe
    moi.forEach((m,e)=>{const f=1-q;m.m.material.color.setRGB(m.da.r*(1-.10*f-.04*SONG_),m.da.g*(1-(e?.20:.14)*f-.20*SONG_),m.da.b*(1-(e?.20:.14)*f-.20*SONG_));const C=e?du:tr,d=e?1:-1;for(let i=0;i<NS;i++){const P=C[i],L_=C[Math.max(0,i-1)],R_=C[Math.min(NS-1,i+1)];let nx=-(R_[1]-L_[1]),ny=R_[0]-L_[0];const n=Math.hypot(nx,ny)||1;nx=nx/n*d;ny=ny/n*d;
      const u=-Math.cos(Math.PI*i/(NS-1)),k=Math.pow(Math.max(0,1-u*u),.5),cung=e?1:1-.20*Math.exp(-u*u/.012)+.10*Math.exp(-((Math.abs(u)-.22)**2)/.02),day=(e?tron_(40,28,q):tron_(27,19,q))*(.22+.78*Math.pow(k,1+.6*(1-q)))*cung*(1-.18*q),cao=(e?tron_(.00060,.00125,q):tron_(.00040,.00095,q))*(.10+.90*k);
      for(let j=0;j<NM;j++){const s=j/(NM-1),o=day*(1-s)-(-.4+3.6*q)*s*s*k,g=Math.pow(Math.sin(Math.PI*Math.min(1,.04+s*.90)),.85);dat(m,i,j,P[0]+nx*o,P[1]+ny*o,2.8e-4+cao*g+(3.8e-4+9.5e-4*SONG_*q)*mem(s/.5))}}
      m.xong()})}}}

// gò má nhô khi cười (user chọn cách 1, 24/12): lúc thường ẩn hẳn
export function taoGoMa({D,luoi,tam2,mauDa}){
  const n=25,ma=D.mat.map(()=>{const v=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.8,specularIntensity:.1,vertexColors:true,transparent:true,alphaTest:.02,side:T.DoubleSide});v.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor*=clamp(vColor,vec4(.5,.5,.5,0.),vec4(1.));')};v.customProgramCacheKey=()=>'go_ma1';const m=luoi(n,n,v);m.m.renderOrder=6;m.m.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(n*n*4).fill(1),4));return m}),t=[0,0,0];let dau=true;
  return k=>{for(const m of ma)m.m.visible=k>.02;if(k<=.02)return;
    ma.forEach((m,e)=>{const cx=D.mat[e]+(e?12:-12),cy=D.yma||1000,c=m.m.geometry.attributes.color;if(dau){tam2(cx,cy+90,t,0);m.m.material.color.copy(mauDa([...t]))}
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){const u=-1+2*i/(n-1),v=-1+2*j/(n-1),r=Math.min(1,Math.hypot(u,v)),h=Math.pow(1-r*r,1.6)*(1-.25*v);tam2(cx+u*150,cy+v*92-10*k,t,2.9e-4+.0021*k*h);m.p.set(t,(i*n+j)*3);const g=Math.exp(-r*r/.22);c.setXYZW(i*n+j,1-.03*g,1-.34*g,1-.33*g,mem((1-r)/.55)*Math.min(1,k*1.4))}
      c.needsUpdate=true;m.xong()});dau=false}}
