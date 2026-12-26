// Luật + sinh màn chơi "Nghĩa trang số 9". Không dính hình ảnh, chạy được cả trong node để kiểm.
export function rng(s){let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const nhuan=y=>y%4===0&&(y%100!==0||y%400===0);
const NG=[31,28,31,30,31,30,31,31,30,31,30,31];
export const soNgay=(m,y)=>m===2&&nhuan(y)?29:NG[m-1];
// số lần có ngày 29/2 sau ngày sinh, tính tới lúc mất
export function lanSinhNhat(s,c){let n=0;for(let y=s.y+1;y<=c.y;y++)if(nhuan(y)&&(y<c.y||c.m>2||(c.m===2&&c.d>=29)))n++;return n}
export function tuoi(s,c){let t=c.y-s.y;if(c.m<s.m||(c.m===s.m&&c.d<s.d))t--;return t}
export const chu=n=>`${n.d}-${n.m}-${n.y}`;
const HO=['NGUYỄN','TRẦN','LÊ','PHẠM','VÕ','ĐẶNG','BÙI','ĐỖ','NGÔ','DƯƠNG','LÝ','HỒ','ĐINH'],DEM=['VĂN','THỊ'],TEN=[...'ABCDEGHKLMNPQSTVXY']; // user 25/12: không đặt tên người thật, chỉ kiểu Nguyễn Văn A, Lê Thị Y
export function taoMan(hat,nay){
  const r=rng(hat),i=n=>Math.floor(r()*n),chon=a=>a[i(a.length)],tron=a=>{a=[...a];for(let k=a.length-1;k>0;k--){const j=i(k+1);[a[k],a[j]]=[a[j],a[k]]}return a};
  // 26 ô, khu 0..3 có 7,7,6,6 ô
  const O=[];[7,7,6,6].forEach((n,k)=>{for(let j=0;j<n;j++)O.push({khu:k,viTri:j})});
  const khuDung=i(4),khuBay=(khuDung+1+i(3))%4;
  const so=tron([...Array(26)].map((_,k)=>k+1));O.forEach((o,k)=>o.so=so[k]);
  const theoKhu=k=>tron(O.filter(o=>o.khu===k));
  const dung=theoKhu(khuDung)[0],bay=theoKhu(khuBay)[0];
  const con=tron(O.filter(o=>o!==dung&&o!==bay)),thieu=[con.pop(),con.pop()];
  const mat=(y,som)=>{const m=som?1+i(2):4+i(9);return{d:1+i(som&&m===2?27:soNgay(m,y)),m,y}};
  const s29=y=>({d:29,m:2,y}),TRUOC=tron([1868,1872,1876,1880,1884,1888,1892,1896]),SAU=tron([1904,1908,1912,1916,1920,1924]);
  // luôn có một mộ 29/2 thọ 80 sinh SAU 1900 nằm ngay khu bóng cây chỉ -> ván nào cũng phải tính tới năm 1900
  const layKhu=()=>con.splice(con.findIndex(o=>o.khu===khuDung),1)[0],nhieu=layKhu(),nhieu2=layKhu(),nhieu3=layKhu();/* 4 mộ 29/2 cùng khu đúng: đoán mò chỉ trúng 1/4 */
  const B=[[dung,TRUOC[0],80,0],[bay,TRUOC[1],80,0],[nhieu,SAU[0],80,0],[con.pop(),SAU[1],80,0],[nhieu2,SAU[2],76,0],[nhieu3,TRUOC[2],80,1]];
  B.forEach(([o,y,t,som])=>{o.sinh=s29(y);o.mat=mat(y+t,som)});
  con.forEach((o,k)=>{const y=1866+i(60);let m=1+i(12),d=1+i(soNgay(m,y));if(k<3){[d,m]=[[28,2],[1,3],[29,3]][k]}if(d===29&&m===2)d=27;o.sinh={d,m,y};o.mat=mat(Math.min(y+(k%3===0?80:40+i(50)),2009),false)});
  // một mộ nhiễu là người vừa mất 3 ngày trước -> có vòng hoa viếng cạnh bia (không dính tới lời giải, không dùng thêm số ngẫu nhiên)
  const moi=con[con.length-1];{const n=new Date(nay||Date.now());n.setDate(n.getDate()-3);moi.sinh={d:1+hat%27,m:3+hat%9,y:1938+hat%23};moi.mat={d:n.getDate(),m:n.getMonth()+1,y:n.getFullYear()}}
  const ten=new Set;O.forEach(o=>{if(thieu.includes(o))return;let t;do t=chon(HO)+' '+chon(DEM)+' '+chon(TEN);while(ten.has(t));ten.add(t);o.ten=t;o.kieu=i(6)});
  const ma=thieu.map(o=>o.so).sort((a,b)=>a-b);
  return{hat,O,mo:O.filter(o=>!thieu.includes(o)),thieu,ma,dung,bay,moi,khuDung}
}
// lọc như người chơi: 3 manh mối
export const loc=(M)=>{const a=M.mo.filter(o=>o.sinh.d===29&&o.sinh.m===2),b=a.filter(o=>tuoi(o.sinh,o.mat)===80&&lanSinhNhat(o.sinh,o.mat)===19),c=b.filter(o=>o.khu===M.khuDung);return[a,b,c]};
