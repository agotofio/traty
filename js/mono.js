import {S,save} from './store.js';
import {sleep} from './util.js';
// Токен уходит только на api.monobank.ua в заголовке X-Token
const BASE='https://api.monobank.ua';
export const cooldown=k=>Math.max(0,Math.ceil(61-(Date.now()-(S.last[k]||0))/1e3));
export class RateErr extends Error{constructor(w,m){super(m);this.wait=w}}
async function api(path,k){
 S.last[k]=Date.now();save();let r;
 try{r=await fetch(BASE+path,{headers:{'X-Token':S.token},cache:'no-store'})}
 catch(e){throw new Error('Нет связи с банком. Проверь интернет.')}
 if(r.status===429){S.last[k]=Date.now();save();throw new RateErr(61,'monobank просит подождать минуту.')}
 if(r.status===401||r.status===403)throw new Error('Токен не подошёл. Получи новый на api.monobank.ua.');
 if(!r.ok)throw new Error('Банк ответил ошибкой '+r.status+'. Попробуй позже.');
 return r.json()}
export async function loadAccs(){
 const w=cooldown('ci');if(w)throw new RateErr(w,`Список карт можно запросить через ${w} с.`);
 const d=await api('/personal/client-info','ci');
 S.accs=(d.accounts||[]).map(a=>({id:String(a.id),cur:a.currencyCode,pan:String((a.maskedPan||[])[0]||''),type:String(a.type||'')}));
 if(!S.acc||!S.accs.some(a=>a.id===S.acc))S.acc=(S.accs.find(a=>a.cur===980&&a.type==='black')||S.accs.find(a=>a.cur===980)||S.accs[0]||{}).id||'';
 save()}
// Загружает выписку за [from,to] (не больше 31 дня), догружая страницы по 500
export async function statement(from,to,onWait){
 const w=cooldown('st');if(w)throw new RateErr(w,`Обновить можно через ${w} с.`);
 const added=[];
 for(;;){
  const d=await api(`/personal/statement/${encodeURIComponent(S.acc||'0')}/${from}/${to}`,'st');
  if(!Array.isArray(d))break;
  for(const t of d){if(!t||!t.id)continue;const isNew=!S.tx[t.id];
   S.tx[t.id]={id:String(t.id),time:t.time,desc:String(t.description||''),mcc:t.mcc,amount:t.amount,src:'mono'};if(isNew)added.push(t.id)}
  save();if(d.length<500)break;
  to=d[d.length-1].time-1;if(to<from)break;
  for(let s=cooldown('st');s>0;s=cooldown('st')){onWait?.(s);await sleep(1000)}
 }
 return added}
export const ACC_T={black:'Чёрная',white:'Белая',platinum:'Platinum',iron:'Iron',fop:'ФОП',yellow:'Жёлтая',eAid:'єПідтримка',madeInUkraine:'Made in Ukraine'};
export const CUR={980:'₴',840:'$',978:'€',985:'zł'};
