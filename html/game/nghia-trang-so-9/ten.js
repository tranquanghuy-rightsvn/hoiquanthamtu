// che bí danh bậy: từ nào bậy thì thay bằng XXX, giữ phần còn lại. Dùng chung cho game và (sau này) máy chủ xếp hạng
const CO_DAU=new Set('lồn lìn loz cặc cẹc kặc buồi địt đụ đéo đĩ điếm cứt đĩm dái đ* đm đmm đcm đkm'.split(' '));
const KHONG_DAU=new Set('lon loz cac kac cak buoi dit djt dm dmm dcm dkm dcmm vcl vkl vl vcc clgt cl cc dcmn ditme dume deme deome duma ditmemay dumemay conmemay memay ditbo ditcon loncho matlon caccho concac conlon matcac daubuoi andaubuoi buabuoi cailon cailonme ngulon oclon occho condi dithoi thangcho concho conditme cavedeo fuk fck wtf sex xxx dick pussy cunt cock slut whore asshole'.split(' '));
const NHET=/fuck|bitch|nigg|porn|shit|dumemay|ditme/;
const SO={0:'o',1:'i',3:'e',4:'a',5:'s','@':'a','$':'s','!':'i'};
const tran=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d'),gon=s=>s.replace(/(.)\1+/gu,'$1');
const xau=(w,nhieu)=>{const thuong=w.normalize('NFC').toLowerCase(),chu=/\p{L}/u.test(thuong)?thuong.replace(/[01345@$!]/g,c=>SO[c]):thuong,s=chu.replace(/[^\p{L}]/gu,'');if(!s)return false;const t=tran(s),coDau=t!==s;
  if(CO_DAU.has(s)||CO_DAU.has(gon(s)))return true;if(NHET.test(t))return true;
  return(!coDau||nhieu)&&(KHONG_DAU.has(t)||(gon(t).length>1&&gon(t)!==t&&KHONG_DAU.has(gon(t))))};
export function cheTen(ten){const W=ten.trim().split(/\s+/).filter(Boolean),R=[];
  for(let i=0;i<W.length;){let an=0;if(/^(lon ton)$/i.test(W.slice(i,i+2).join(' '))){R.push(W[i],W[i+1]);i+=2;continue}for(let n=Math.min(6,W.length-i);n>0;n--){const nhom=W.slice(i,i+n),le=nhom.every(w=>[...w].length===1);if(n===1?xau(W[i]):le?xau(nhom.join('')):/* cụm: từng chữ thường có dấu, vd "đù má", "con chó" */n<=4&&CUM.has(tran(nhom.join(' ').normalize('NFC').toLowerCase().replace(/[01345@$!]/g,c=>SO[c])))){an=n;break}}
    if(an){if(R[R.length-1]!=='XXX')R.push('XXX');i+=an}else R.push(W[i++])}
  return R.join(' ')}
const CUM=new Set(['dit me','dit me may','du me','du ma','du me may','deo me','con me may','me may','con cac','con lon','dau buoi','cai lon','mat lon','lon me may','con di','oc cho','thang cho','an cut','cho de','bu cu','bu lon','lo dit']);
