// vẽ chiếc chìa sắt cũ nằm trong hộp gỗ, tên khắc chìm trên thân
export function veChia(cv,ten){const W=cv.width=1120,H=cv.height=400,x=cv.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  // lòng hộp gỗ
  x.fillStyle='#2a1c12';x.fillRect(0,0,W,H);for(let i=0;i<4;i++){const y=i*100;const g=x.createLinearGradient(0,y,0,y+100);g.addColorStop(0,'#1c120b');g.addColorStop(.06,'#4a3220');g.addColorStop(.9,'#3b2718');g.addColorStop(1,'#120b06');x.fillStyle=g;x.fillRect(0,y,W,100);
    for(let k=0;k<26;k++){const a=y+6+r()*88,b=r()*7;x.strokeStyle=`rgba(${r()<.6?'14,8,4':'120,86,56'},${.10+r()*.18})`;x.lineWidth=.8+r()*1.8;x.beginPath();x.moveTo(0,a);x.bezierCurveTo(W*.3,a+b,W*.6,a-b,W,a+b*.5);x.stroke()}}
  for(let i=0;i<170;i++){x.fillStyle=`rgba(${70+r()*40},${48+r()*24},${28+r()*16},${.35+r()*.5})`;x.beginPath();x.ellipse(r()*W,r()*H,1+r()*5,1+r()*3,r()*3,0,7);x.fill()}
  // hình chìa trên lớp riêng
  const k=document.createElement('canvas');k.width=W;k.height=H;const c=k.getContext('2d'),y=196;
  const hinh=()=>{c.beginPath();
    c.moveTo(330,y-44);c.lineTo(960,y-40);c.quadraticCurveTo(1000,y-38,1002,y);c.quadraticCurveTo(1000,y+38,960,y+40);// thân
    c.lineTo(948,y+40);c.lineTo(948,y+128);c.lineTo(906,y+128);c.lineTo(906,y+92);c.lineTo(880,y+92);c.lineTo(880,y+134);c.lineTo(836,y+134);c.lineTo(836,y+41);// răng
    c.lineTo(330,y+44);c.closePath();
    c.rect(296,y-62,40,124);c.rect(268,y-50,30,100);
    for(const[a,b,q]of[[176,y,98],[72,y,40],[150,y-92,36],[150,y+92,36]]){c.moveTo(a+q,b);c.arc(a,b,q,0,7)}};
  c.fillStyle='#6d655b';hinh();c.fill('nonzero');
  c.globalCompositeOperation='destination-out';for(const[a,b,q]of[[176,y,54],[66,y,15],[148,y-96,13],[148,y+96,13]]){c.beginPath();c.arc(a,b,q,0,7);c.fill()}
  c.globalCompositeOperation='source-atop';
  let g=c.createLinearGradient(0,y-110,0,y+130);g.addColorStop(0,'rgba(255,240,205,.42)');g.addColorStop(.30,'rgba(255,240,205,.16)');g.addColorStop(.55,'rgba(0,0,0,.05)');g.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<520;i++){const a=r()*W,b=r()*H,q=3+r()*r()*34,h=c.createRadialGradient(a,b,0,a,b,q),u=r()<.7?`${120+r()*40},${58+r()*24},${22+r()*12}`:'20,16,12';h.addColorStop(0,`rgba(${u},${.10+r()*.26})`);h.addColorStop(1,`rgba(${u},0)`);c.fillStyle=h;c.fillRect(a-q,b-q,q*2,q*2)}
  for(let i=0;i<900;i++){c.fillStyle=`rgba(${r()<.5?'0,0,0':'230,205,165'},${r()*.22})`;c.fillRect(r()*W,r()*H,1+r()*2,1+r()*2)}
  for(let i=0;i<24;i++){const a=340+r()*600,b=y-36+r()*72;c.strokeStyle=`rgba(${r()<.5?'240,220,180':'0,0,0'},.16)`;c.lineWidth=1;c.beginPath();c.moveTo(a,b);c.lineTo(a+20+r()*60,b+(r()-.5)*14);c.stroke()}
  for(const a of[296,336]){c.fillStyle='rgba(0,0,0,.45)';c.fillRect(a,y-62,4,124);c.fillStyle='rgba(255,235,200,.25)';c.fillRect(a+4,y-62,3,124)}
  // chữ khắc chìm (user bỏ 25/12: không truyền tên thì chìa trơn)
  if(ten){let z=58;c.textAlign='center';c.textBaseline='middle';do c.font=`700 ${z}px R,sans-serif`;while(c.measureText(ten).width>470&&--z>20);const tx=590,ty=y+3;c.fillStyle='rgba(255,236,200,.50)';c.fillText(ten,tx+2,ty+2.5);c.fillStyle='rgba(10,6,3,.94)';c.fillText(ten,tx,ty)}
  // gờ sáng / tối quanh mép
  const vien=(dx,dy,mau)=>{const e=document.createElement('canvas');e.width=W;e.height=H;const v=e.getContext('2d');v.drawImage(k,0,0);v.globalCompositeOperation='destination-out';v.drawImage(k,dx,dy);v.globalCompositeOperation='source-in';v.fillStyle=mau;v.fillRect(0,0,W,H);return e};const a=vien(3,4,'rgba(255,238,205,.62)'),b=vien(-3,-5,'rgba(0,0,0,.62)');c.drawImage(a,0,0);c.drawImage(b,0,0);
  x.save();x.translate(W/2+12,H/2);x.rotate(-.035);x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=22;x.shadowOffsetX=10;x.shadowOffsetY=16;x.drawImage(k,-W/2,-H/2);x.restore();
  // ánh đèn pin + tối góc
  g=x.createRadialGradient(W*.52,H*.42,60,W*.5,H*.5,W*.60);g.addColorStop(0,'rgba(255,214,140,.20)');g.addColorStop(.45,'rgba(60,35,10,.05)');g.addColorStop(1,'rgba(0,0,0,.82)');x.fillStyle=g;x.fillRect(0,0,W,H)}
