// Tay người chơi cầm đèn pin (góc nhìn thứ nhất). Bàn tay: tay chuẩn của kênh, rút bằng cong_cu/rut_tay_pin.py. Hệ trong: đèn chiếu về -z, cẳng tay về +x.
import * as T from 'three';
export async function taoTay(cam,pin){
  const[J,B]=await Promise.all([fetch('tay/tay.json').then(r=>r.json()),fetch('tay/tay.bin').then(r=>r.arrayBuffer())]);
  const goc=new T.Group(),k=new T.Group();goc.add(k);cam.add(goc);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(B,0,J.n*3),3));const UA=1.42,UW=.056,UX=.040,UR=UW/UA,UZ=J.co[2];{const p=g.attributes.position.array;for(let i=0;i<p.length;i+=3){const s=p[i]-UX;if(s<=0)continue;const f=Math.min(1,s/UW)*UA,q=UR-(p[i+2]-UZ),e=Math.max(0,s-UW);p[i]=UX+q*Math.sin(f)+e*Math.cos(UA);p[i+2]=UZ+UR-q*Math.cos(f)+e*Math.sin(UA)}}g.setIndex(new T.BufferAttribute(new Uint32Array(B,J.n*12,J.nt*3),1));g.computeVertexNormals();
  /* găng len bảo hộ: làm dày theo pháp tuyến cho ngón mập, khít nhau, vân dệt vẽ bằng shader */
  const day=(g,d)=>{const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++)p[i]+=n[i]*d;g.computeVertexNormals()};day(g,.0024);
  const da=new T.MeshStandardMaterial({color:0x6f6a5e,roughness:1,metalness:0});da.onBeforeCompile=s=>{s.vertexShader='varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');s.fragmentShader='varying vec3 vL;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat w1=sin((vL.x+vL.z*.35)*2600.+sin(vL.y*1500.)*.9),w2=sin((vL.y-vL.z*.2)*1900.);diffuseColor.rgb*=.80+.13*w1+.07*w2;')};const ban=new T.Group();/* cầm bình thường: ngón cái phía đầu đèn, cổ tay gập để cẳng tay chạy dọc ra sau theo thân đèn */k.add(ban);ban.visible=false;/* user 25/12: bỏ bàn tay, chỉ để đèn pin, chuôi khuất ngoài khung (bật lại: ban.visible=true) */ban.scale.x=-1;ban.add(new T.Mesh(g,da));
  // ---- đèn pin kim loại đen
  const r=J.r*1.03,L=(p,m)=>{const q=new T.Mesh(new T.LatheGeometry(p.map(([a,b])=>new T.Vector2(a,b)),36).rotateX(-Math.PI/2),m);k.add(q);return q};
  const den=new T.MeshStandardMaterial({color:0x2a2d31,roughness:.38,metalness:.55}),bac=new T.MeshStandardMaterial({color:0x9aa1a8,roughness:.28,metalness:.7});
  const th=[[0,-.088],[r*.8,-.088],[r*.98,-.082],[r,-.076]];for(let i=0;i<7;i++){const y=-.072+i*.004;th.push([r,y],[r*.93,y+.001],[r*.93,y+.002],[r,y+.003])}th.push([r,.058],[r*1.08,.062],[r*1.08,.068],[r*1.12,.072],[r*1.62,.104],[r*1.7,.108],[r*1.7,.136],[r*1.62,.14],[r*1.42,.14],[r*1.3,.128],[0,.122]);th.forEach(q=>{if(q[1]<.0725)q[0]*=.74+.26*Math.max(0,(q[1]-.058)/.0145)});/* cán thon */L(th,den);
  L([[r*1.62,.1385],[r*1.72,.137],[r*1.72,.128],[r*1.66,.127]],bac);
  const nut=new T.Mesh(new T.CapsuleGeometry(.0045,.012,4,10).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0xb3261e,roughness:.5}));nut.position.set(-r*.18,r*.75,-.045);k.add(nut);
  const kinh=new T.Mesh(new T.CircleGeometry(r*1.42,30).rotateY(Math.PI),new T.MeshBasicMaterial({color:0xfff0c8}));kinh.position.z=-.1385;k.add(kinh);
  // ---- ống tay áo khoác, có bo và nếp dồn
  const ongTay=(f,c,dai=.46)=>{const nv=40,nd=60,p=[],ix=[],mau=[];const a=new T.Vector3(0,0,1).cross(f).normalize(),b=f.clone().cross(a);
    for(let i=0;i<=nd;i++){const u=i/nd,s=-.004+u*dai,bo=s<.034?1:0;let R=bo?.0345+.0022*Math.sin(Math.PI*Math.max(0,s+.004)/.038):.0385+.021*Math.min(1,(s-.034)/.3);if(i===0)R=.030;
      for(let j=0;j<nv;j++){const t=j/nv*6.2832,n=bo?.0006*Math.cos(t*13):.0030*Math.sin(s*95+1.7*Math.sin(t+.6))*Math.exp(-(s-.03)*7)+.0012*Math.sin(s*41+t*2),q=R+n,o=c.clone().addScaledVector(f,s).addScaledVector(a,Math.cos(t)*q*1.04).addScaledVector(b,Math.sin(t)*q*.96);p.push(o.x,o.y,o.z);/* áo khoác Nam: xanh rêu, hai sọc trắng chạy dọc ngoài cánh tay */const gm=((t-4.0+9.4248)%6.2832)-3.1416,soc=!bo&&(Math.abs(gm-.2)<.09||Math.abs(gm+.2)<.09);mau.push(...(soc?[.62,.62,.58]:[.030,.060,.034]))}}
    for(let i=0;i<nd;i++)for(let j=0;j<nv;j++){const x=i*nv+j,y=i*nv+(j+1)%nv;ix.push(x,x+nv,y,y,x+nv,y+nv)}
    const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setAttribute('color',new T.Float32BufferAttribute(mau,3));h.setIndex(ix);h.computeVertexNormals();return new T.Mesh(h,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}))};
  ban.add(ongTay(new T.Vector3(Math.cos(UA+.06),0,Math.sin(UA+.06)),new T.Vector3(UX+UR*Math.sin(UA),J.co[1],UZ+UR-UR*Math.cos(UA)),.8));
  k.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=false}});
  // ---- xẻng (thay hai tay bới, user 25/12). Hệ trong: mũi xẻng ở gốc, cán chạy về +z, mặt lòng xẻng ngửa +y
  const xeng=new T.Group();{const sat=new T.MeshStandardMaterial({color:0x9a938a,roughness:.6,metalness:.25,emissive:0x0c0d0f,side:T.DoubleSide}),go=new T.MeshStandardMaterial({color:0xb08455,roughness:.85,emissive:0x1c140c});
    const nx=14,nz=16,p=[],c=[],ix=[];for(let a=0;a<=nz;a++)for(let b=0;b<=nx;b++){const v=a/nz,s=b/nx*2-1,w=.098*Math.pow(Math.min(1,v/.42),.55)*(1-.10*Math.max(0,v-.6)/.4)+.004;p.push(s*w,.030*s*s*(.4+.6*v)-.018*Math.sin(v*3.14)+.012*v,v*.27);const d=Math.max(0,1-v*1.5)*(.75+.25*Math.sin(b*2.3+a*1.7));c.push(1-.45*d,1-.58*d,1-.70*d)}
    for(let a=0;a<nz;a++)for(let b=0;b<nx;b++){const q=a*(nx+1)+b;ix.push(q,q+nx+1,q+1,q+1,q+nx+1,q+nx+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const m=sat.clone();m.vertexColors=true;xeng.add(new T.Mesh(g,m));
    const co=new T.Mesh(new T.CylinderGeometry(.021,.026,.17,16).rotateX(Math.PI/2),sat);co.position.set(0,.010,.315);const can=new T.Mesh(new T.CylinderGeometry(.0175,.0185,1.7,14).rotateX(Math.PI/2),go);can.position.set(0,.012,1.22);xeng.add(co,can);
    const dat=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:0x4a3524,roughness:1}));{const q=dat.geometry.attributes.position;for(let i=0;i<q.count;i++){const f=1+.16*Math.sin(q.getX(i)*7+q.getZ(i)*5)*Math.cos(q.getY(i)*6);q.setXYZ(i,q.getX(i)*f,q.getY(i)*f,q.getZ(i)*f)}dat.geometry.computeVertexNormals()}dat.position.set(0,.012,.13);xeng.userData.dat=dat;xeng.add(dat);xeng.traverse(o=>{if(o.isMesh)o.frustumCulled=false});xeng.scale.setScalar(1.3);xeng.visible=false}
  const cuc=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x4a3524,roughness:1}),70),hat2=Array.from({length:70},()=>({t:9})),O=new T.Object3D;cuc.frustumCulled=false;cuc.visible=false;let ih=0;
  const denDat=new T.Group();k.children.filter(o=>o!==ban).forEach(o=>denDat.add(o.clone()));denDat.visible=false;
  const mem=u=>u<=0?0:u>=1?1:u*u*(3-2*u),W=new T.Vector3(),W2=new T.Vector3();
  /* bới: u 0..1 cả lượt, o = mộ (tâm đất ở z+.22) */
  const boi=(sc,o,u,dt)=>{if(!denDat.parent){sc.add(denDat,cuc,xeng)}const lam=u>0&&u<1;denDat.visible=lam;xeng.visible=lam;cuc.visible=lam;if(!lam)return;
    const dx=o.x-.78,dz=o.z+1.12;denDat.position.set(dx,.055,dz);denDat.scale.setScalar(1.15);denDat.lookAt(dx*2-(o.x+.05),.055-.42,dz*2-(o.z-.1));
    W.set(dx+.05,.80,dz+.02);/* đèn nằm đất, nguồn sáng nâng cao hơn viền đá */pin.position.copy(cam.worldToLocal(W));W2.set(o.x+.05,.25,o.z+.22);pin.target.position.copy(cam.worldToLocal(W2));pin.intensity=11;
    // 4 nhát: cắm xuống -> bẩy lên -> hất sang bên -> đưa về
    const vao=mem(u/.07),ra=mem((u-.94)/.06),sau=.33-.22*u,ph=Math.min(3.9999,u*4),i=Math.floor(ph),c=ph-i,b=i%2?-1:1;
    const cam1=mem(c/.20),nhac=mem((c-.28)/.22),hat1=mem((c-.50)/.17),ve=mem((c-.72)/.28);
    const x=o.x+(i%2?.10:-.10)*(1-hat1)+b*.52*hat1*(1-ve),y=sau+.40*(1-cam1)-.05*cam1*(1-nhac)+.34*nhac*(1-ve*.0)+.10*hat1*(1-ve)-.0*ve,z=o.z+.30-.16*cam1+.14*nhac;
    W.set(x,y-.0,z);W2.set(.62,-.62,.55).applyMatrix4(cam.matrixWorld);const an=(1-vao)+ra;W.lerp(W2,an*.8);xeng.position.copy(W);
    // cán luôn hướng về góc phải dưới, ngoài khung; lúc bẩy cán hạ thấp
    W2.set(.40+.10*hat1,-.10-.34*nhac*(1-ve),.12).applyMatrix4(cam.matrixWorld);const Z=W2.sub(W).normalize(),X=new T.Vector3(0,1,0).cross(Z).normalize(),Y=Z.clone().cross(X);xeng.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));xeng.rotateZ(-b*1.25*hat1*(1-ve));
    const day=c>.26&&c<.60?mem((c-.26)/.1)*(1-mem((c-.52)/.08)):0;xeng.userData.dat.scale.set(.078*day+1e-4,.045*day+1e-4,.095*day+1e-4);
    const tr=boi.c??0;boi.c=c;const van=(n,vx,vy,rong)=>{for(let j=0;j<n;j++){const s=hat2[ih=(ih+1)%70];s.t=0;s.p=[x+(Math.random()-.5)*rong,y+.04,z+.10+(Math.random()-.5)*rong];s.v=[b*vx*(.6+Math.random()*.8),vy*(.6+Math.random()*.7),(Math.random()-.5)*.8];s.s=.008+Math.random()*.022}};
    if(tr<.18&&c>=.18)boi.tieng?.(0);if(tr<.56&&c>=.56)boi.tieng?.(1);if(tr<.18&&c>=.18)van(6,.25,.9,.14);if(tr<.56&&c>=.56)van(22,1.7,1.5,.16);
    hat2.forEach((s,i)=>{s.t+=dt;if(!s.p||s.t>1.1){O.scale.setScalar(0);O.position.set(0,-5,0)}else{const e=s.t,y=Math.max(.03,s.p[1]+s.v[1]*e-4.9*e*e);if(y>.03||!s.d)s.d=0;O.position.set(s.p[0]+s.v[0]*e,y,s.p[2]+s.v[2]*e);O.scale.setScalar(s.s);O.rotation.set(e*9,i,e*6)}O.updateMatrix();cuc.setMatrixAt(i,O.matrix)});cuc.instanceMatrix.needsUpdate=true};
  // ánh hắt nhẹ từ đầu đèn để thấy tay, tầm rất ngắn nên không soi lên bia
  const hat=new T.PointLight(0xffd2a0,.05,.75,1.6);hat.position.set(-.13,.13,-.02);goc.add(hat);
  {const l=new T.PointLight(0xa9c0e6,.07,.9,1.5);l.position.set(.16,.26,.20);goc.add(l)}
  k.rotation.order='ZXY';const D={z:0,x:0,y:0,px:.60,py:.93,pz:.36};let qx=0,qy=0,cq=null,cn=0,ha=0;const v=new T.Vector3();
  const dat=()=>{const h=Math.tan(cam.fov*Math.PI/360)*D.pz,w=h*cam.aspect;goc.position.set(Math.min(D.px*.36,w*D.px),-h*D.py,-D.pz);goc.scale.setScalar(w<.2?.66:.80)};
  const DO=new T.Color(0xff2a14);return{goc,k,D,kinh,do:0,boi,xengMau(){const x=xeng.clone();x.traverse(o=>{if(o.isMesh){o.frustumCulled=true;o.castShadow=o.receiveShadow=true}});x.children[x.children.length-1].visible=false;x.visible=true;return x},boiXong(){pin.target.position.set(0,-.05,-5)},capNhat(t,dt,P,an){dat();if(cq===null){cq=P.q;cn=P.n}const e=Math.min(1,dt*9);let d=P.q-cq;d=Math.atan2(Math.sin(d),Math.cos(d));cq=P.q;qx+=(Math.max(-.09,Math.min(.09,-d*1.6))-qx)*e;qy+=(Math.max(-.07,Math.min(.07,(cn-P.n)*1.4))-qy)*e;cn=P.n;ha+=((an?1:0)-ha)*Math.min(1,dt*6);
    const b=P.buoc*4.2;goc.position.x+=Math.sin(b/2)*.007+qx*.35;goc.position.y+=-Math.abs(Math.sin(b/2))*.008+Math.sin(t*1.5)*.0022+qy*.3-ha*.4;goc.visible=ha<.97;
    // nòng đèn hướng vào điểm giữa màn hình cách 6 m
    v.set(0,.1,-6).sub(goc.position);goc.rotation.set(Math.atan2(v.y,-v.z)+qy*.5,-Math.atan2(v.x,-v.z)+qx*.6,0);k.rotation.set(D.x,D.y,D.z);kinh.material.color.setHex(0xfff0c8).lerp(DO,this.do).multiplyScalar(Math.min(1,.25+pin.intensity/38*.75));
    goc.updateMatrix();pin.position.set(0,0,-.15).applyMatrix4(goc.matrix)}}}
