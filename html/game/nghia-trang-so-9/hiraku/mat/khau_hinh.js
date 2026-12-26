// khẩu hình theo CHỮ: mỗi chữ tiếng Việt 1 âm tiết -> [t0,t1,hình,rộng,cao,ngậm đầu,ngậm cuối,nhấn]
const bo=s=>s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g,'').normalize('NFC').toLowerCase();   // bỏ dấu thanh, giữ ă â ê ô ơ ư
const HINH=[[/(uô|ua|uâ|oa|oă)/,'a',.95,.9],[/[aăâ]/,'a',1.02,1],[/(iê|ia|yê)/,'e',1.08,.8],[/[eê]/,'e',1.08,.85],[/[iy]/,'e',1.14,.55],[/[oô]/,'o',.92,1],[/[ơư]/,'e',.98,.7],[/u/,'o',.74,.72]];
export function khauHinh(sub,noi){   // sub: [[a,b,ten,chu]] của 1 người; noi: [[s,[độ to theo khung 24]]]
  const to=t=>{for(const[s,e]of noi||[]){const i=Math.floor((t-s)*24);if(i>=0&&i<e.length)return e[i]}return 0},R=[];
  for(const[a,b,,chu]of sub){
    const tu=chu.split(/\s+/).map(w=>({w:bo(w).replace(/[^\p{L}]/gu,''),ngat:/[.,!?…]$/.test(w)})).filter(w=>w.w);if(!tu.length)continue;
    const n=Math.max(1,Math.round((b-a)*24)),E=[];let S=0;for(let i=0;i<n;i++){const v=to(a+i/24);S+=v>.08?.25+v:0;E.push(S)}if(!S)continue;
    const nang=tu.map(x=>.8+Math.min(6,x.w.length)*.07),T=nang.reduce((p,q)=>p+q,0),tai=q=>{let i=E.findIndex(v=>v>=q*S);return a+(i<0?n:i)/24};let c=0;
    tu.forEach((x,k)=>{const t0=tai(c/T+1e-4);c+=nang[k];const t1=k==tu.length-1?tai(.9999)+.05:tai(c/T),h=HINH.find(h=>h[0].test(x.w))||[0,'e',1,.7];let mx=0;for(let t=t0;t<t1;t+=1/24)mx=Math.max(mx,to(t));
      R.push({t0,t1:Math.max(t1,t0+.06),k:h[1],r:h[2],c:h[3],dau:/^(m|b|p(?!h))/.test(x.w),cuoi:/[mp]$/.test(x.w),hep:/^(v|ph)/.test(x.w),to:mx,ngat:x.ngat||k==tu.length-1,hoi:/\?$/.test(chu)})})}
  // chữ nhấn: to nhất trong mỗi cụm, cách nhau ít nhất 0,55 s
  const N=[];let cum=[];for(const x of R){cum.push(x);if(x.ngat||cum.length>5){const m=cum.reduce((p,q)=>q.to>p.to?q:p);if(!N.length||m.t0-N[N.length-1].t0>.55){m.nhan=1;N.push(m)}cum=[]}}
  return{R,N,
    mieng(t){let i=R.findIndex(x=>t<x.t1);if(i<0||t<R[i].t0-.04)return null;const x=R[i],u=Math.max(0,(t-x.t0)/(x.t1-x.t0)),d=x.t1-x.t0;let mo=Math.sin(Math.PI*Math.min(1,.18+u*.9))**.7;if(x.dau&&u*d<.07)return null;if(x.cuoi&&(1-u)*d<.06)return null;if(x.hep&&u*d<.06)return{k:'e',r:1,c:.22};return{k:x.k,r:x.r,c:Math.max(.2,x.c*mo*(.55+.45*x.to))}},
    // gật 0..1 theo chữ nhấn (đi xuống nhanh, về chậm)
    gat(t){let g=0;for(const x of N){const d=t-x.t0;if(d>-.1&&d<.7)g=Math.max(g,d<.08?(d+.1)/.18:1-(d-.08)/.62)}return g*g*(3-2*g)},
    dang:t=>R.some(x=>t>=x.t0-.25&&t<x.t1+.25)}}
