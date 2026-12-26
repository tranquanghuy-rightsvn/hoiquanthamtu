// tấm hình khoe kết quả 1080x1350 (vừa khung Facebook): nền chụp thẳng từ cảnh 3D, KHÔNG lộ đáp án
export async function veThe(nen,{ten,thang,sao,phut,doc,goi,web}){
  await Promise.all(['800 120px PF','700 40px R'].map(f=>document.fonts.load(f,'Nghĩa trang số 9 ăâđêôơư')));
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const k=Math.max(W/nen.width,H/nen.height),w=nen.width*k,h=nen.height*k;x.drawImage(nen,(W-w)/2,(H-h)/2,w,h);
  let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(4,7,12,.86)');g.addColorStop(.26,'rgba(4,7,12,.18)');g.addColorStop(.52,'rgba(4,7,12,.05)');g.addColorStop(.70,'rgba(4,7,12,.80)');g.addColorStop(1,'rgba(4,7,12,.97)');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';
  const chu=(t,y,co,mau,f='R',day=700,max=W-120)=>{let z=co;do x.font=`${day} ${z}px ${f}`;while(x.measureText(t).width>max&&--z>18);x.lineWidth=z*.16;x.strokeStyle='rgba(6,9,14,.9)';x.strokeText(t,W/2,y);x.fillStyle=mau;x.fillText(t,W/2,y)};
  chu('Nghĩa trang số 9',150,104,'#f1d58a','PF',800);
  chu(ten||'Mình',955,64,'#ffffff');
  chu(thang?'ĐÃ THOÁT!':'VẪN CÒN KẸT Ở ĐÂY',1056,thang?100:76,thang?'#8fe08a':'#ff7a66','PF',800);
  if(thang){const r=30;for(let i=0;i<3;i++){const a=W/2+(i-1)*84,b=1112;x.beginPath();for(let j=0;j<10;j++){const q=j*Math.PI/5-Math.PI/2,d=j%2?r*.42:r;x.lineTo(a+Math.cos(q)*d,b+Math.sin(q)*d)}x.closePath();x.fillStyle=i<sao?'#ffd25a':'rgba(255,255,255,.18)';x.fill()}}
  chu(`${phut}  ·  đọc ${doc}/24 mộ  ·  hỏi Hiraku ${goi} lần`,thang?1194:1134,34,'#d9d4c5');
  x.fillStyle='#e8c46a';x.beginPath();x.roundRect(120,1228,W-240,82,20);x.fill();x.fillStyle='#1a1409';let z=40;const t=web?'Bạn thoát được không?  '+web:'Bạn có thoát được không?';do x.font=`700 ${z}px R`;while(x.measureText(t).width>W-300&&--z>20);x.fillText(t,W/2,1228+41+z*.36);
  return c}
