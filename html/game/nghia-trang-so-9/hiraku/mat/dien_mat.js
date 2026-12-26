// 24/12: CỬ ĐỘNG của mặt (tách khỏi phần vẽ): đổi biểu cảm có lấy đà + vượt nhẹ, chớp lúc đổi ý / hết câu, liếc nhanh rồi dừng,
// mày nhấn theo chữ mạnh, mí dưới + khoé nhích theo miệng. Chỉ phụ thuộc t.
const mem=u=>u<=0?0:u>=1?1:u*u*(3-2*u),nn=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
// 0 -> lấy đà nhẹ -> vượt -> 1
const da=u=>u<=0?0:u<.22?-.07*Math.sin(Math.PI*u/.22):u<1?mem((u-.22)/.78)*1.09:u<2?1+.09*(1-mem(u-1)):1;
const SONG_=Math.min(1,(+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('song'))||0)/2); // 25/12 mặt có hồn
const NGHE=+(new URLSearchParams('mm=2&po=1&luoi=0&nghe=1').get('nghe'))||0; // 25/12 user chọn: chỉ thêm phản ứng nhỏ lúc NGHE, giữ nguyên da + nét
export function taoDien(ai,lich,KH,B0,NET){
  const hat=ai.length*3+ai.charCodeAt(0),noi=t=>KH.dang(t),C=[],L=[];
  // liếc: [t, gx, gy]. Đang nói: nhìn người nghe, đầu cụm có lúc đưa mắt nghĩ rồi về. Đang nghe: đổi điểm nhìn nhỏ.
  // 24/12 user chê "mắt đảo đảo, gian": KHÔNG liếc. Nói thì nhìn thẳng người nghe; nghe thì điểm nhìn nhích rất nhỏ, vài giây một lần.
  for(let t=1.5,i=0;t<400;i++){const n=noi(t);L.push(n?[t,0,0]:[t,(nn(i,hat)-.5)*.05,(nn(i,hat+2)-.5)*.04]);t+=2.4+2*nn(i,hat+4)}
  // chớp: đổi biểu cảm, hết câu, liếc xa; chỗ trống thì chớp tự nhiên
  const uv=[];for(const e of lich.slice(1))if(e[1]!='giat')uv.push([e[0]-.05,3]);for(const x of KH.R)if(x.ngat&&nn(x.t1,hat)<.6)uv.push([x.t1+.06,2]);L.forEach((e,i)=>Math.abs(e[1])>.27&&nn(i,hat+8)<.6&&uv.push([e[0]-.02,1]));
  uv.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);for(const [t] of uv)if(t>.3&&C.every(c=>Math.abs(c-t)>2.1))C.push(t);C.sort((a,b)=>a-b);
  const D=[0,...C,400];for(let i=1;i<D.length;i++){let t=D[i-1]+2.6+1.7*nn(i,hat+9);while(t<D[i]-1.5){C.push(t);if(nn(t,hat)>.86)C.push(t+.34);t+=2.7+2.1*nn(t,hat+2)}}C.sort((a,b)=>a-b);
  const giat=lich.filter(e=>e[1]=='giat').map(e=>e[0]);for(let i=C.length-1;i>=0;i--)if(giat.some(g=>C[i]>g-.15&&C[i]<g+.9))C.splice(i,1); // giật mình thì mở trừng, không chớp
  const luc=(t,tre,dai)=>{let i=0;while(i+1<lich.length&&lich[i+1][0]<=t-tre)i++;const b={...B0,...NET[lich[i][1]]};if(!i)return b;const n=lich[i][1]=='giat'?dai*.55:dai,u=(t-tre-lich[i][0])/n;if(u>=2)return b;const a={...B0,...NET[lich[i-1][1]]},k=da(u),r={};for(const q in b)r[q]=typeof b[q]=='number'&&typeof a[q]=='number'?a[q]+(b[q]-a[q])*k:b[q];return r};
  const ten=t=>{let i=0;while(i+1<lich.length&&lich[i+1][0]<=t)i++;return lich[i][1]};
  const nhin=t=>{let i=-1;while(i+1<L.length&&L[i+1][0]<=t)i++;if(i<0)return[0,0];const b=L[i],a=i?L[i-1]:[0,0,0],k=mem((t-b[0])/.22);return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]};
  const xung=(d,len,giu,ve)=>d<-len?0:d<0?mem(1+d/len):d<giu?1:1-mem((d-giu)/ve);
  return(t,mo)=>{ // mo = miệng đang há 0..1
    let nh=0;for(const c of C){const d=t-c;if(d>-.09&&d<.26)nh=Math.max(nh,xung(d,.085,.045,.2))}
    const pm=luc(t,0,.2),pb=luc(t,.05,.26),pk=luc(t,.1,.32),[gx,gy]=nhin(t),nghiem=/^(nghi|quyet)$/.test(ten(t)),xg=ten(t)=='xuong';
    pm.gx+=xg?gx*.5:gx;pm.gy+=xg?0:gy;pm.tren+=-gy*.22; // mí dưới KHÔNG theo miệng (user chê nháy 24/12)
    KH.N.forEach((x,i)=>{const e=xung(t-x.t0-.02,.12,.07,.42)*(.55+.45*x.to);if(!e)return;const kieu=nn(i,hat+11);
      if(nghiem&&kieu<.6){pb.my-=9*e;pb.mn+=.16*e;pm.tren-=.04*e}      // nhíu nhấn
      else if(kieu<.8){pb.my+=19*e;pm.tren+=.05*e}                                    // nhướng cả hai
      else{pb.my+=6*e;pb.ml+=22*e}                                                    // nhướng một bên
      pk.mc+=(kieu-.4)*.10*e});
    for(const x of KH.R)if(x.ngat){const e=x.hoi?xung(t-x.t1+.12,.3,.25,.5):0;pb.my+=15*e;pm.tren+=.05*e;const m=xung(t-x.t1-.14,.1,.12,.35);if(m&&mo<.05){pk.mw*=1-.07*m;pk.mc-=.03*m}} // câu hỏi nhướng mày; hết cụm mím nhẹ
    if(SONG_||NGHE){const S=NGHE||SONG_;
      // đang nghe / nghĩ: cứ ~2 giây có một phản ứng nhỏ, mềm (nhướng mày, nhích một bên mày, mím hoặc nhích khoé miệng). KHÔNG đảo mắt, KHÔNG nháy mí dưới
      if(!noi(t)&&!/^(ngu|xuong)$/.test(ten(t))){const P=2.1,j=Math.floor(t/P);for(const i of[j-1,j]){const e=xung(t-(i+.25+.5*nn(i,hat+21))*P,.30,.40,.60)*S,k=nn(i,hat+22);if(!e)continue;
        if(k<.34){pb.my+=20*e;pm.tren+=.05*e}else if(k<.62){pb.ml+=26*e;pk.mc+=.10*e}else if(k<.82){pk.mw*=1-.16*e;pk.mc-=.16*e;pb.my-=6*e}else{pk.mc+=.26*e;pb.my+=8*e}}}
      // đang nói: chữ nhấn thì mày bật rõ hơn
      if(SONG_)KH.N.forEach((x,i)=>{const e=xung(t-x.t0-.02,.12,.07,.42)*(.5+.5*x.to)*S;if(e&&!nghiem)pb.my+=12*e})}
    pb.my+=1.6*Math.sin(t*1.25+hat)+1.1*Math.sin(t*2.1)-nh*7;
    return{pm,pb,pk,nh,lx:0}}}
