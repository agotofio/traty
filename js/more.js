import {put,app,h,money,parseAmount,ymd} from './util.js';
import {icon} from './icons.js';
import {CATS} from './cats.js';
import {S,save,replace,migrate,reset,K1} from './store.js';
import {loadAccs,ACC_T,CUR} from './mono.js';
import {sheet,toast,isq,chev,toggle,chips} from './ui.js';
import {hooks} from './ctx.js';
import {picker,catItems,fieldRow} from './sheets.js';

/* ---- monobank ---- */
export function monoSheet(){
 const s=sheet({title:'monobank',left:'Закрыть',right:'Готово',onRight:()=>commit(),full:true});
 const tok=h('input',{class:'fi',type:'password',autocomplete:'off',placeholder:'Вставь токен','.value':S.token,spellcheck:'false'});
 const accCell=h('button',{class:'cell tap'});
 const drawAcc=()=>{const a=S.accs.find(x=>x.id===S.acc);put(accCell,isq('#000','card'),h('span',{class:'cm'},'Карта'),h('span',{class:'cv'},a?`${ACC_T[a.type]||a.type} ••${a.pan.slice(-4)} ${CUR[a.cur]||a.cur}`:'не выбрана'),chev())};
 accCell.onclick=async()=>{if(!S.accs.length){await check();if(!S.accs.length)return}
  picker('Карта',S.accs.map(a=>({v:a.id,l:`${ACC_T[a.type]||a.type} ••${a.pan.slice(-4)}, ${CUR[a.cur]||a.cur}`,i:'card',c:a.type==='white'?'#8E8E93':'#1C1C1E'})),S.acc,v=>{S.acc=v;save();drawAcc()})};
 async function check(){const tk=tok.value.trim();if(!tk){toast('Вставь токен');return}
  if(tk!==S.token){S.token=tk;S.accs=[];S.acc='';save()}
  try{toast('Проверяю токен…',{ms:20000});await loadAccs();drawAcc();toast('Токен подошёл')}catch(e){toast(e.message)}}
 app(s.body,
  h('div',{class:'sec-h'},'Токен'),h('div',{class:'group'},h('label',{class:'cell fcell'},isq('#8E8E93','lock','sm'),tok)),
  h('p',{class:'sec-f'},'Открой api.monobank.ua на компьютере и отсканируй QR в приложении mono. Токен только читает выписку, хранится лишь на этом телефоне и не попадает в резервную копию.'),
  h('div',{class:'group mt'},h('button',{class:'cell tap blue',onclick:check},'Проверить токен'),accCell),
  h('div',{class:'group mt'},h('div',{class:'cell'},isq('#8E8E93','arrows'),h('span',{class:'cm grow'},'Не считать переводы тратами'),toggle(S.exT,v=>{S.exT=v;save();hooks.refresh()},'Не считать переводы тратами'))),
  h('p',{class:'sec-f'},'Переводы на банки и между картами не попадут в итог. Если перевод — подарок или долг, отметь его тип, и он посчитается правильно.'),
  h('div',{class:'kp-space s'}));
 drawAcc();
 function commit(){const tk=tok.value.trim();const ch=tk!==S.token;S.token=tk;if(ch){S.accs=[];S.acc=''}save();s.close();hooks.refresh();if(tk)hooks.sync({manual:true})}
 return s}

/* ---- лимиты ---- */
export function limitsSheet(){
 const s=sheet({title:'Лимиты на месяц',left:'Готово',full:true,onClose:()=>{save();hooks.refresh()}});
 app(s.body,h('p',{class:'sec-f c'},'Предупрежу, когда потрачено 80 % и 100 % лимита. Пустое поле — без лимита.'),
  h('div',{class:'group mt'},Object.entries(CATS).filter(([k])=>k!=='transfer').map(([k,c])=>{
   const inp=h('input',{class:'fi r',type:'text',inputmode:'numeric',placeholder:'нет','.value':S.limits[k]?String(S.limits[k]/100):'','aria-label':'Лимит: '+c.n});
   inp.addEventListener('change',()=>{const v=parseAmount(inp.value);if(v>0)S.limits[k]=v;else delete S.limits[k];save()});
   return h('label',{class:'cell fcell'},isq(c.c,c.i),h('span',{class:'fl grow'},c.n),inp,h('span',{class:'cv'},'₴'))})),h('div',{class:'kp-space s'}));
 return s}

/* ---- шаблоны ---- */
export function tplSheet(){
 const s=sheet({title:'Шаблоны',left:'Готово',full:true,onClose:()=>hooks.refresh()});
 let k='cafe';
 const desc=h('input',{class:'fi',type:'text',placeholder:'Пиво',autocomplete:'off'}),amt=h('input',{class:'fi r',type:'text',inputmode:'decimal',placeholder:'80'});
 const cb=h('div');const dc=()=>put(cb,chips(catItems(),k,v=>{k=v;dc()},'cats'));dc();
 const list=h('div');
 const draw=()=>put(list,S.tpl.length?h('div',{class:'group'},S.tpl.map(t=>h('div',{class:'cell'},isq(CATS[t.k||'other'].c,CATS[t.k||'other'].i),h('span',{class:'cm grow'},t.desc),h('span',{class:'cv'},money(t.amount)),
  h('button',{class:'ib red','aria-label':'Удалить шаблон',onclick:()=>{S.tpl=S.tpl.filter(x=>x!==t);save();draw()}},icon('trash'))))):h('div',{class:'group'},h('div',{class:'empty'},'Шаблонов пока нет')));
 draw();
 app(s.body,h('div',{class:'sec-h'},'Мои шаблоны'),list,h('p',{class:'sec-f'},'Шаблоны видны вверху окна добавления: одно касание заполняет название, сумму и категорию.'),
  h('div',{class:'sec-h'},'Новый шаблон'),h('div',{class:'group'},fieldRow('Название',desc),fieldRow('Сумма, ₴',amt)),cb,
  h('div',{class:'pad'},h('button',{class:'btn',onclick:()=>{const v=parseAmount(amt.value);if(!desc.value.trim()||!(v>0)){toast('Нужны название и сумма');return}
   S.tpl.push({id:'t'+Date.now(),desc:desc.value.trim(),amount:v,k});save();desc.value='';amt.value='';draw();toast('Шаблон добавлен')}},'Добавить шаблон')),h('div',{class:'kp-space s'}));
 return s}

/* ---- резервная копия ---- */
const dump=()=>JSON.stringify({...S,token:'',last:{},app:'traty',exported:new Date().toISOString()});
export async function exportFile(){
 const name=`traty-${ymd(new Date())}.json`,file=new File([dump()],name,{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Траты — резервная копия'});return}}
 catch(e){if(e.name==='AbortError')return}
 const a=h('a',{href:URL.createObjectURL(file),download:name});app(document.body,a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast('Файл сохранён')}
export async function copyBackup(){try{await navigator.clipboard.writeText(dump());toast('Копия в буфере обмена. Вставь её в Заметки или отправь себе.')}catch(e){toast('Не получилось скопировать')}}
function parse(text){let o;try{o=JSON.parse(text)}catch(e){throw new Error('Это не похоже на резервную копию')}
 if(!o||typeof o!=='object'||typeof o.tx!=='object')throw new Error('В файле нет операций');return o}
export function importText(text){
 let o;try{o=parse(text)}catch(e){toast(e.message);return}
 const n=Object.keys(o.tx).length,cur=Object.keys(S.tx).length;
 const s=sheet({title:'Импорт',left:'Отмена',cls:'auto'});
 app(s.body,h('p',{class:'sec-f c'},`В копии операций: ${n}. Сейчас на телефоне: ${cur}.`),
  h('div',{class:'group mt'},
   h('button',{class:'cell tap blue',onclick:()=>{const m=migrate(o);for(const k of ['tx','meta','cat','people','limits'])for(const id in m[k])if(!(id in S[k]))S[k][id]=m[k][id];
    for(const t of m.tpl)if(!S.tpl.some(x=>x.desc===t.desc&&x.amount===t.amount))S.tpl.push(t);save();s.close();hooks.refresh();toast('Объединено')}},'Объединить — добавить недостающее'),
   h('button',{class:'cell tap red',onclick:()=>{replace(o,true);s.close();hooks.refresh();toast('Данные заменены')}},'Заменить всё')),
  h('p',{class:'sec-f'},'Токен monobank при импорте остаётся прежним.'),h('div',{class:'kp-space s'}))}
export function importFile(){const i=h('input',{type:'file',accept:'application/json,.json,text/plain'});
 i.addEventListener('change',async()=>{const f=i.files[0];if(f)importText(await f.text())});i.click()}
export async function importClip(){
 let text='';try{text=await navigator.clipboard.readText()}catch(e){}
 if(text){importText(text);return}
 const s=sheet({title:'Вставить копию',left:'Отмена',right:'Импорт',onRight:()=>{s.close();importText(ta.value)},full:true});
 const ta=h('textarea',{class:'fi mono-ta',placeholder:'Вставь сюда текст резервной копии',rows:'10'});
 app(s.body,h('div',{class:'group mt'},h('div',{class:'cell'},ta)),h('div',{class:'kp-space s'}));setTimeout(()=>ta.focus(),400)}

let wipeArm=0;
export function wipe(){if(Date.now()-wipeArm>4000){wipeArm=Date.now();toast('Нажми ещё раз, чтобы стереть токен и все операции. Лучше сначала сделай резервную копию.',{ms:4000});return}
 try{localStorage.removeItem(K1)}catch(e){}reset();hooks.refresh();toast('Всё стёрто')}
