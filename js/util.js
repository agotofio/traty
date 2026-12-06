export const $=(s,r=document)=>r.querySelector(s);
// Безопасное создание DOM: строки всегда становятся текстовыми узлами
export function h(tag,p,...kids){
 const el=document.createElement(tag);
 if(p)for(const k in p){const v=p[k];if(v==null||v===false)continue;
  if(k==='class')el.className=v;
  else if(k==='style'&&typeof v==='object'){for(const s in v)s.startsWith('--')?el.style.setProperty(s,v[s]):el.style[s]=v[s]}
  else if(k.startsWith('on')&&typeof v==='function')el.addEventListener(k.slice(2),v);
  else if(k==='dataset')Object.assign(el.dataset,v);
  else if(k[0]==='.')el[k.slice(1)]=v;
  else el.setAttribute(k,v===true?'':String(v))}
 add(el,kids);return el}
export const put=(el,...k)=>{el.replaceChildren();add(el,k);return el};
export const app=(el,...k)=>{add(el,k);return el};
export function add(el,kids){for(const c of kids){if(c==null||c===false)continue;if(Array.isArray(c))add(el,c);else el.append(c instanceof Node?c:String(c))}}
export const nbsp=' ';
const NF={};const nf=d=>NF[d]||(NF[d]=new Intl.NumberFormat('uk-UA',{minimumFractionDigits:d,maximumFractionDigits:d}));
// kop → «1 234 ₴»
export const money=(kop,d)=>{const v=kop/100;const dd=d??(Number.isInteger(v)?0:2);return nf(dd).format(v).replace(/\s/g,nbsp)+nbsp+'₴'};
export const moneyS=kop=>(kop>0?'+':kop<0?'−':'')+money(Math.abs(kop));
export const MON=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
export const MON_G=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
export const MON_P=['январе','феврале','марте','апреле','мае','июне','июле','августе','сентябре','октябре','ноябре','декабре'];
export const MON_D=['январю','февралю','марту','апрелю','маю','июню','июлю','августу','сентябрю','октябрю','ноябрю','декабрю'];
export const DOW=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
export const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
export const dayTitle=d=>{const t=new Date();const y=new Date(t);y.setDate(t.getDate()-1);
 if(d.toDateString()===t.toDateString())return 'Сегодня';if(d.toDateString()===y.toDateString())return 'Вчера';
 return cap(d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}))};
export const hm=d=>d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
export const plural=(n,a,b,c)=>{const m=n%10,mm=n%100;return m===1&&mm!==11?a:m>=2&&m<=4&&(mm<12||mm>14)?b:c};
export const ago=ms=>{const s=Math.round((Date.now()-ms)/1e3);if(s<45)return 'только что';const m=Math.round(s/60);if(m<60)return `${m} мин назад`;const hh=Math.round(m/60);if(hh<24)return `${hh} ч назад`;const d=Math.round(hh/24);return `${d} ${plural(d,'день','дня','дней')} назад`};
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const initials=n=>{const p=String(n).trim().split(/\s+/);return((p[0]||'?')[0]+(p[1]?p[1][0]:'')).toUpperCase()};
const AV=['#FF9500','#34C759','#007AFF','#AF52DE','#FF2D55','#30B0C7','#5856D6','#A2845E','#FF3B30'];
export const avColor=s=>{let x=0;for(const c of String(s))x=(x*31+c.charCodeAt(0))>>>0;return AV[x%AV.length]};
export const parseAmount=s=>{const v=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isFinite(v)?Math.round(v*100):0};
export const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
