// Hiraku 3D trong game: thân bám xương chạy trên card đồ hoạ, mặt 3D + khẩu hình lấy đúng mã phim (hiraku/mat). Trục z hướng lên bên trong, nhóm ngoài xoay về y.
import * as T from 'three';
import {taoMatMoi} from './hiraku/mat/mat_moi.js';import {taoKhoi} from './hiraku/mat/khoi_mat.js';
const D2R=Math.PI/180,mem=u=>u<=0?0:u>=1?1:u*u*(3-2*u),kep=(a,b,c)=>Math.max(a,Math.min(b,c));
export async function taoHiraku({cao=1.70,nhe=false,ai='hiraku'}={}){
  const GA=ai==='ga',L=GA?'./ga/':'./hiraku/',[J,B,NOI]=await Promise.all([fetch(L+'hk.json').then(r=>r.json()),fetch(L+'hk.bin').then(r=>r.arrayBuffer()),fetch(L+'noi.json').then(r=>r.json())]);
  const F=r=>new Float32Array(B,r[0],r[1]),U8=r=>new Uint8Array(B,r[0],r[1]),U32=r=>new Uint32Array(B,r[0],r[1]),nb=J.ten.length,ix=n=>J.ten.indexOf(n);
  const than=await new T.TextureLoader().loadAsync(L+'than_sach.jpg');/* đã lọc vệt cọ; tắt ảnh thu nhỏ vì mảng đen nằm sát mảng trắng / da, thu nhỏ là lem thành chấm bẩn */than.generateMipmaps=false;than.minFilter=T.LinearFilter;than.colorSpace=T.SRGBColorSpace;than.wrapS=than.wrapT=T.RepeatWrapping;than.anisotropy=8;
  const root=new T.Group(),z=new T.Group(),mat=new T.Group();root.add(z);z.matrixAutoUpdate=mat.matrixAutoUpdate=false;const tl=cao/(GA?1.217:1.196);
  z.matrix.makeRotationX(-Math.PI/2).multiply(new T.Matrix4().makeScale(tl,tl,tl)).multiply(new T.Matrix4().fromArray(F(J.goc)));z.add(mat);
  const sk=new T.Skeleton(Array.from({length:nb},()=>new T.Bone()),Array.from({length:nb},()=>new T.Matrix4()));sk.update=()=>{if(sk.boneTexture)sk.boneTexture.needsUpdate=true};
  const VL={},vl=(n,m)=>VL[n]||(VL[n]=m()),DONG=[],P0={};
  for(const d of J.luoi){const g=new T.BufferGeometry(),p=F(d.p).slice(),la2d=/^mat2d/.test(d.ten),tay=/^GA/.test(d.ten);g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(F(d.uv),2));g.setIndex(new T.BufferAttribute(U32(d.i).slice(),1));
    g.computeVertexNormals();{const N=g.attributes.normal,m=new Map(),k=i=>Math.round(p[i*3]*2e4)+'_'+Math.round(p[i*3+1]*2e4)+'_'+Math.round(p[i*3+2]*2e4);for(let i=0;i<d.n;i++){const q=k(i);let v=m.get(q);if(!v)m.set(q,v=new T.Vector3);v.x+=N.array[i*3];v.y+=N.array[i*3+1];v.z+=N.array[i*3+2]}for(let i=0;i<d.n;i++){const v=m.get(k(i));const l=v.length()||1;N.setXYZ(i,v.x/l,v.y/l,v.z/l)}}
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(U8(d.wi)),4));g.setAttribute('skinWeight',new T.BufferAttribute(U8(d.ww),4,true));
    const m0=vl(d.vl,()=>d.vl==='kinh_den'?new T.MeshPhysicalMaterial({color:0x050505,roughness:.6,specularIntensity:.5,side:T.DoubleSide}):la2d?new T.MeshPhysicalMaterial({roughness:.8,specularIntensity:.1,map:than,transparent:true,alphaTest:.02,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}):tay?new T.MeshPhysicalMaterial({color:new T.Color().setRGB(.94*.9,.48*.9,.285*.9,T.LinearSRGBColorSpace),roughness:.8,specularIntensity:.2}):new T.MeshPhysicalMaterial({map:than,roughness:.8,specularIntensity:.1,side:T.DoubleSide}));
    let m;if(la2d)m=new T.Mesh(g,m0);else{m=new T.SkinnedMesh(g,m0);m.bindMode=T.DetachedBindMode;m.skeleton=sk;m.normalizeSkinWeights()}
    m.frustumCulled=false;m.castShadow=!la2d;m.receiveShadow=true;m.matrixAutoUpdate=false;(la2d?mat:z).add(m);DONG.push({m,n:d.n,d:{ten:d.ten,nhom:GA?'ga':'hk',nhm:[[0,0,d.vl]]}})}
  const c={DONG,VL,NHOM:{[GA?'ga':'hk']:mat}};
  // ---- mặt: xếp các câu thoại trên một trục thời gian chung
  const T0={},SUB=[],TO=[],LICH=[[0,'lang']];Object.entries(NOI).forEach(([k,v],i)=>{const t=T0[k]=40+i*25;TO.push([t,v.to]);SUB.push([t,t+v.dai,GA?'Gà':'Hiraku',v.chu]);LICH.push([t-.2,v.net],[t+v.dai+.4,'lang'])});
  const q=await taoMatMoi(ai,LICH,TO,SUB,true);q.nh=GA?'ga':'hk';const v2=DONG.find(o=>/^mat2d/.test(o.d.ten));q.tex.wrapS=q.tex.wrapT=T.RepeatWrapping;v2.m.material.map=q.tex;q.tex2.wrapS=q.tex2.wrapT=T.RepeatWrapping;const KM=taoKhoi(c,q,ai);q.ve(1);KM.sau(1);
  // lớp má hồng: chiều tam giác phải cùng phía với pháp tuyến, không thì ăn sáng từ sau gáy -> vệt xám dưới mắt, quanh miệng
  {const g=window.SOI_.LUOI_M.geometry,p=g.attributes.position,N=g.attributes.normal,I=g.index.array;let e=0;const a=new T.Vector3(),b=new T.Vector3(),c2=new T.Vector3(),n=new T.Vector3();for(let f=0;f<I.length;f+=3){a.fromBufferAttribute(p,I[f]);b.fromBufferAttribute(p,I[f+1]).sub(a);c2.fromBufferAttribute(p,I[f+2]).sub(a);n.fromBufferAttribute(N,I[f]);e+=b.cross(c2).normalize().dot(n)}window.MA_NGUOC=e/(I.length/3);if(e<0){for(let f=0;f<I.length;f+=3){const t=I[f];I[f]=I[f+1];I[f+1]=t}g.index.needsUpdate=true}}
  // ---- xương
  const NGH=F(J.nghi),I0=Array.from({length:nb},(_,b)=>new T.Matrix4().fromArray(NGH,b*16).invert()),G=Array.from({length:nb},()=>new T.Matrix4()),A=new T.Matrix4(),C=new T.Matrix4(),R=new T.Matrix4(),con=b=>{const r=[];for(let i=0;i<nb;i++){let p=i;while(p>=0&&p!==b)p=J.cha[p];if(p===b)r.push(i)}return r},CON=J.ten.map((_,b)=>con(b));
  // Gà: bàn tay lắp hở ống áo -> đẩy RIÊNG lưới bàn tay lên gần ống (không đụng ống áo) + thêm đoạn cổ tay da nối vào trong ống
  const CO={sat:GA?(window.CO_SAT??.012):(window.CO_SAT||0),dai:.075};
  if(CO.sat)for(const o of DONG){const s=/Right/.test(o.d.ten)?'Right':/Left/.test(o.d.ten)?'Left':0;if(!s||!/^GA/.test(o.d.ten))continue;const h=ix(s+'Hand'),f=ix(s+'ForeArm'),v0=b=>new T.Vector3(NGH[b*16+12],NGH[b*16+13],NGH[b*16+14]),H=v0(h),ax=v0(f).sub(H).normalize(),p=o.m.geometry.attributes.position,v=new T.Vector3();
    let cao=-9;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).addScaledVector(ax,CO.sat);p.setXYZ(i,v.x,v.y,v.z);cao=Math.max(cao,v.sub(H).dot(ax))}
    const u=new T.Vector3().crossVectors(ax,Math.abs(ax.z)<.8?new T.Vector3(0,0,1):new T.Vector3(1,0,0)).normalize(),w=new T.Vector3().crossVectors(ax,u),VG=[],tam=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.clone().sub(H).dot(ax)>cao-.012){VG.push(v.clone());tam.add(v)}}tam.multiplyScalar(1/VG.length);
    const N=24,bk=Array(N).fill(0);for(const a of VG){const x=a.sub(tam),q=(Math.round(Math.atan2(x.dot(w),x.dot(u))/(2*Math.PI)*N)+N)%N;bk[q]=Math.max(bk[q],Math.hypot(x.dot(u),x.dot(w)))}const tb=bk.filter(x=>x).reduce((a,b)=>a+b,0)/bk.filter(x=>x).length;for(let i=0;i<N;i++)if(!bk[i])bk[i]=tb;const em=bk.map((_,i)=>(bk[(i+N-1)%N]+bk[i]*2+bk[(i+1)%N])/4);
    const pp=[],ii=[],si=[],sw=[],V5=5;for(let j=0;j<=V5;j++){const t=j/V5;for(let i=0;i<N;i++){const g=i/N*2*Math.PI,r=(em[i]*(1-t)+tb*t)*.97,a=tam.clone().addScaledVector(u,Math.cos(g)*r).addScaledVector(w,Math.sin(g)*r).addScaledVector(ax,-.004+t*CO.dai);pp.push(a.x,a.y,a.z);si.push(h,f,0,0);sw.push(1-t,t,0,0);if(j<V5){const b=j*N+i,c=j*N+(i+1)%N;ii.push(b,c,b+N,c,c+N,b+N)}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(ii);g.computeVertexNormals();const m=new T.SkinnedMesh(g,o.m.material);m.bindMode=T.DetachedBindMode;m.skeleton=sk;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;z.add(m);(window.CO_LOG||(window.CO_LOG=[])).push([s,+cao.toFixed(3),+tb.toFixed(4)])}
  const LEN=new T.Vector3(0,0,1),GOCI=new T.Matrix4().fromArray(F(J.goc)).invert(),TRUOC=new T.Vector3(0,-1,0).transformDirection(GOCI),NGUOI=TRUOC.clone(),mD=(()=>{const N=v2.m.geometry.attributes.normal,v=new T.Vector3();for(let i=0;i<N.count;i++){v.x+=N.getX(i);v.y+=N.getY(i);v.z+=N.getZ(i)}v.z=0;v.normalize();if(v.dot(TRUOC)<0)v.negate();return v})();const V=()=>new T.Vector3(),P=b=>V().setFromMatrixPosition(G[b]);
  const lay=(k,t,b,o)=>{const e=J.clip[k],n=e.n-1,dai=n*e.buoc;let u=t%(2*dai);if(u>dai)u=2*dai-u;u/=e.buoc;const i=Math.min(n-1,u|0),f=u-i,m=e.a||(e.a=F(e.m)),s=(i*nb+b)*16,s2=s+nb*16;for(let j=0;j<16;j++)o.elements[j]=m[s+j]*(1-f)+m[s2+j]*f;return o};
  const xoay=(b,qt)=>{const p=P(b);R.makeTranslation(p.x,p.y,p.z).multiply(C.makeRotationFromQuaternion(qt)).multiply(A.makeTranslation(-p.x,-p.y,-p.z));const r=R.clone();for(const i of CON[b])G[i].premultiply(r)};
  const huong=(b,b2,d,w)=>{const s=P(b2).sub(P(b)).normalize();xoay(b,new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(s,d),w))};
  const X=n=>ix(n),NG=['Index','Middle','Ring','Pinky'];
  function chi(w,d,s){ // giơ tay chỉ theo hướng d (hệ trong), s = 'Right' | 'Left'
    if(w<.001)return;const sh=X(s+'Arm'),el=X(s+'ForeArm'),ha=X(s+'Hand'),g=n=>X(`GA.${s}.${n}`);const xg=V().set(0,0,-1),d1=d.clone().addScaledVector(xg,.22).normalize(),d2=d.clone().addScaledVector(xg,-.03).normalize();
    huong(sh,el,d1,w);huong(el,ha,d2,w);huong(ha,g('Middle.1'),d,w);
    // lật lòng bàn tay xuống đất
    const f=P(g('Middle.1')).sub(P(ha)).normalize(),n=P(g('Index.1')).sub(P(g('Pinky.1'))).cross(f).normalize();if(s==='Left')n.negate();const dich=xg.clone().addScaledVector(f,-xg.dot(f)).normalize(),goc=Math.atan2(n.clone().cross(dich).dot(f),n.dot(dich));xoay(ha,new T.Quaternion().setFromAxisAngle(f,goc*w*.8));
    const f2=P(g('Middle.1')).sub(P(ha)).normalize(),n2=P(g('Index.1')).sub(P(g('Pinky.1'))).cross(f2).normalize();if(s==='Left')n2.negate();const tr=f2.clone().cross(n2).normalize();
    for(const k of NG){if(k==='Index'){huong(g('Index.1'),g('Index.2'),d,w);huong(g('Index.2'),g('Index.3'),d,w);continue}[62,78,40].forEach((a,i)=>xoay(g(`${k}.${i+1}`),new T.Quaternion().setFromAxisAngle(tr,a*D2R*w)))}
    const ng=f2.clone().multiplyScalar(.4).add(n2).normalize();huong(g('Thumb.2'),g('Thumb.3'),ng,w*.45)}
  let kn=0,wc=0,chiVe=null,cau=null,am=null,tN=0,tm=-1,tc=0,vx=0;const tmp=new T.Quaternion(),Iq=new T.Matrix4();
  const S={goc:0,quay:0,qd:0,root,NOI,cau:()=>cau,
    dat(x,zz,goc){root.position.set(x,0,zz);S.goc=goc;S.quay=S.qd=0;wc=kn=0;root.rotation.y=goc;root.updateMatrixWorld(true)},
    noi(k,dich){S.im();cau=k;tN=performance.now();if(wc<.3)S.tay=null;chiVe=dich||null;S.qd=0;if(dich){let a=Math.atan2(dich.x-root.position.x,dich.z-root.position.z)-S.goc;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;S.qd=Math.sign(a)*kep(0,Math.abs(a)-62*D2R,75*D2R)}am=new Audio(L+'giong/'+k+'.mp3');am.volume=1;am.play().catch(()=>{});return NOI[k]},
    datTc(v){tc=v;kn=1},/* trailer: chọn nhịp tay lúc nói */im(){if(am){am.pause();am=null}cau=null;chiVe=null},
    capNhat(t,dt,mat_=true){ // t giây
      let tk=1+t%36;if(cau){const s=(performance.now()-tN)/1000,a=am&&!am.paused&&am.currentTime>0?am.currentTime:s;tk=T0[cau]+Math.min(a,NOI[cau].dai+.3);if(s>NOI[cau].dai+.5){cau=null}}
      const dangNoi=!!cau;S.quay+=((chiVe?S.qd:0)-S.quay)*Math.min(1,dt*3.6);root.rotation.y=S.goc+S.quay;root.updateMatrixWorld(true);NGUOI.copy(TRUOC).applyAxisAngle(LEN,-S.quay+(S.nhin||0)/* trailer: hướng nhìn lệch so với thân */);kn+=((dangNoi?1:0)-kn)*Math.min(1,dt*3.2);wc+=((chiVe?1:0)-wc)*Math.min(1,dt*3.4);if(dangNoi)tc+=dt;const u=mem(kn);
      for(let b=0;b<nb;b++){lay('nghe',t,b,G[b]);if(u>.002){lay('noi',tc,b,A);for(let j=0;j<16;j++)G[b].elements[j]=G[b].elements[j]*(1-u)+A.elements[j]*u}}
      if(chiVe||wc>.002){if(chiVe){Iq.copy(z.matrixWorld).invert();S.dh=V().copy(chiVe).applyMatrix4(Iq)}
        const M=new T.Matrix4().fromArray(F(J.goc)),phai=S.dh.clone().applyMatrix4(M).x<0?'Right':'Left';S.tay=S.tay||phai;const d=S.dh.clone().sub(P(X(S.tay+'Arm'))).normalize(),w=mem(wc);chi(w,d,S.tay);
        S.dChi=d}
      // mặt luôn nhìn người chơi (+z của nhóm ngoài); lúc chỉ thì liếc theo tay một nhịp rồi nhìn lại
      const nay=(performance.now()-tN)/1000,nh=cau&&chiVe?mem(nay/.6)*(1-mem((nay-1.6)/.7)):0,gm=mD.clone().transformDirection(A.multiplyMatrices(G[X('Head')],I0[X('Head')])),g0=v=>Math.atan2(v.y,v.x),lech=(a,b)=>{let e=a-b;while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI;return e};
      let ng=lech(g0(NGUOI),g0(gm));if(nh>.001&&S.dChi)ng+=kep(-34*D2R,lech(g0(S.dChi),g0(NGUOI)),34*D2R)*nh;ng=kep(-78*D2R,ng,78*D2R);for(const[b,k]of[['Spine2',.15],['Neck',.35],['Head',.5]])xoay(X(b),tmp.setFromAxisAngle(LEN,ng*k));
      const gat=q.KH.gat?.(tk)||0;if(gat>.01)xoay(X('Head'),tmp.setFromAxisAngle(V().crossVectors(LEN,TRUOC).normalize(),gat*3.2*D2R));
      if(S.thuTay)for(const s of['Left','Right']){/* trailer: lùi bàn tay vào ống áo cho khỏi hở */const v=P(X(s+'ForeArm')).sub(P(X(s+'Hand'))).normalize().multiplyScalar(S.thuTay);for(const i of CON[X(s+'Hand')]){G[i].elements[12]+=v.x;G[i].elements[13]+=v.y;G[i].elements[14]+=v.z}}
      if(S.tuDe)S.tuDe(G,X,LEN,TRUOC,NGH);/* trailer: thay cả người bằng động tác khác (đào đất) */
      for(let b=0;b<nb;b++){A.multiplyMatrices(G[b],I0[b]);A.toArray(sk.boneMatrices,b*16)}
      A.multiplyMatrices(G[X('Head')],I0[X('Head')]);mat.matrix.copy(A);mat.matrixWorldNeedsUpdate=true;
      if(mat_&&(t-tm>(nhe?1/16:1/26)||t<tm)){tm=t;q.ve(tk);q.tex.needsUpdate=true;KM.sau(tk)}}};
  S._={G,J,P,X,z,q,c};S.capNhat(0,.01);return S}
