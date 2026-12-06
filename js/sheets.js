import {put,app,h,money,moneyS,parseAmount,ymd,hm,dayTitle,initials,avColor,plural,nbsp} from './util.js';
import {icon} from './icons.js';
import {CATS,TYPES,ADD_TYPES} from './cats.js';
import {S,save,meta,setMeta,catOf,typeOf,personByName,pname,parseTags,recentPeople,recentDescs,allTags,inbox,balances,personTx,limitAlerts,removeTx,restoreTx,newId,WORK,allTx} from './store.js';
import {sheet,toast,chips,isq,chev,toggle,segmented} from './ui.js';
import {hooks} from './ctx.js';

const catItems=()=>Object.entries(CATS).map(([v,c])=>({v,l:c.n,i:c.i,c:c.c}));
export function alertLimits(){for(const a of limitAlerts())toast(a.lvl===2?`Лимит «${CATS[a.k].n}» исчерпан: ${money(a.v)} из ${money(a.lim)}`:`«${CATS[a.k].n}»: потрачено 80 % лимита (${money(a.v)} из ${money(a.lim)})`,{ms:5000})}
const done=(msg,opts)=>{save();hooks.refresh();if(msg)toast(msg,opts);alertLimits()};

/* ---- поля ---- */
function fieldRow(label,input,ic){return h('label',{class:'cell fcell'},ic?isq(ic[0],ic[1],'sm'):null,h('span',{class:'fl'},label),input)}
function personField(init,{onPick}={}){
 const inp=h('input',{class:'fi',type:'text',placeholder:'Имя',autocomplete:'off',enterkeyhint:'done','.value':init?pname(init):''});
 const box=h('div',{class:'hscroll chips sm'});
 const draw=()=>{const q=inp.value.trim().toLowerCase();
  const list=recentPeople().map(id=>S.people[id]).filter(p=>!p.work&&(!q||(p.name.toLowerCase().includes(q)&&p.name.toLowerCase()!==q))).slice(0,14);
  put(box,...list.map(p=>h('button',{class:'chip',onclick:()=>{inp.value=p.name;draw();onPick&&onPick()}},h('span',{class:'av xs',style:{background:avColor(p.name)}},initials(p.name)),p.name)));
  box.hidden=!list.length};
 inp.addEventListener('input',draw);draw();
 return{inp,box,get:()=>inp.value.trim()}}
function noteField(init){
 const ta=h('textarea',{class:'fi note',rows:'2',placeholder:'Комментарий, #теги','.value':init||''});
 const tags=allTags().slice(0,12);
 const box=tags.length?h('div',{class:'hscroll chips sm'},tags.map(g=>h('button',{class:'chip tagc',onclick:()=>{const v=ta.value;if(!parseTags(v).includes(g))ta.value=(v&&!/\s$/.test(v)?v+' ':v)+'#'+g+' '}},'#'+g))):null;
 return{ta,box}}
const uiType=t=>{const ty=typeOf(t);if(ty==='repay')return t.amount>0?'repayIn':'repayOut';if(ty==='spend'&&t.amount>0)return 'income';return ty};
const metaType=u=>u==='income'?'':u.startsWith('repay')?'repay':u==='spend'?'':u;

/* ---- выбор из списка (как в «Настройках») ---- */
export function picker(title,items,cur,onPick){
 const s=sheet({title,left:'Отмена',cls:'auto'});
 app(s.body,h('div',{class:'group mt'},items.map(it=>h('button',{class:'cell tap',onclick:()=>{s.close();onPick(it.v)}},it.i?isq(it.c,it.i):null,h('span',{class:'cm'},it.l),it.v===cur?icon('check','ck'):null))));
 return s}

/* ---- быстрое добавление / правка ручной операции ---- */
export function addSheet(o={}){
 const t=o.edit?S.tx[o.edit]:null,m=t?meta(t.id):{};
 let type=t?uiType(t):(o.type||'spend'),k=t?catOf(t):(o.k||'food');
 let str=t?String(Math.abs(t.amount)/100).replace('.',','):'';
 const s=sheet({title:t?'Операция':'Новая операция',left:'Отмена',right:t?'Готово':'Добавить',onRight:()=>commit(),full:true,cls:'add'});
 // сумма
 const amtV=h('span',{class:'amt-v'}),amtEl=h('button',{class:'amt',onclick:()=>showKp(true),'aria-label':'Сумма'},h('span',{class:'amt-sign'}),amtV,h('span',{class:'caret'}),h('span',{class:'amt-cur'},'₴'));
 const drawAmt=()=>{const [i,d]=str.split(',');const ip=(i||'0').replace(/\B(?=(\d{3})+(?!\d))/g,nbsp);amtV.textContent=ip+(d!==undefined?','+d:'');amtEl.classList.toggle('zero',!str);
  amtEl.querySelector('.amt-sign').textContent=TYPES[type].sign>0?'+':'−';amtEl.style.color=TYPES[type].sign>0?'var(--green)':''};
 const key=c=>{if(c==='del')str=str.slice(0,-1);else if(c===','){if(!str.includes(','))str=(str||'0')+','}
  else{const [i,d]=str.split(',');if(d!==undefined&&d.length>=2)return;if(d===undefined&&(i||'').length>=7)return;str=str==='0'?c:str+c}drawAmt()};
 const kp=h('div',{class:'kp',role:'group','aria-label':'Цифровая клавиатура'},['1','2','3','4','5','6','7','8','9',',','0','del'].map(c=>h('button',{class:'key'+(c==='del'||c===','?' fn':''),'aria-label':c==='del'?'Стереть':c,onclick:()=>key(c)},c==='del'?icon('chevL'):c)));
 let hold;kp.lastChild.addEventListener('touchstart',()=>{hold=setTimeout(()=>{str='';drawAmt()},550)},{passive:true});kp.lastChild.addEventListener('touchend',()=>clearTimeout(hold));
 app(s.panel,kp);
 const showKp=on=>{kp.classList.toggle('hide',!on);amtEl.classList.toggle('focus',on);if(on&&document.activeElement&&document.activeElement.blur)document.activeElement.blur()};
 // шаблоны
 const tplBox=t?null:h('div',{class:'hscroll chips tpl'});
 const drawTpl=()=>tplBox&&put(tplBox,...S.tpl.map(p=>h('button',{class:'chip',onclick:()=>{type='spend';k=p.k||k;desc.value=p.desc;str=String(p.amount/100).replace('.',',');sync()}},isq(CATS[p.k||'other'].c,CATS[p.k||'other'].i,'xs'),`${p.desc} · ${money(p.amount)}`)));
 // тип
 const typeBox=h('div');
 const drawType=()=>put(typeBox,chips(ADD_TYPES.map(v=>({v,l:TYPES[v].n,i:TYPES[v].i,c:TYPES[v].c})),type,v=>{type=v;sync()}));
 // название + автоподстановка
 const desc=h('input',{class:'fi',type:'text',placeholder:'Например, Пиво',autocomplete:'off',enterkeyhint:'done','.value':t?t.desc:''});
 const sugg=h('div',{class:'hscroll chips sm'});
 let kTouched=!!t;
 const known=()=>[...S.tpl.map(p=>({desc:p.desc,amount:p.amount,k:p.k||'other'})),...recentDescs()].filter((r,i,a)=>a.findIndex(x=>x.desc.toLowerCase()===r.desc.toLowerCase())===i);
 desc.addEventListener('input',()=>{if(kTouched)return;const f=known().find(r=>r.desc.toLowerCase()===desc.value.trim().toLowerCase());if(f&&f.k!==k){k=f.k;drawCat()}});
 const drawSugg=()=>{const q=desc.value.trim().toLowerCase();const list=known().filter(r=>q?r.desc.toLowerCase().startsWith(q)&&r.desc.toLowerCase()!==q:true).slice(0,10);
  put(sugg,...list.map(r=>h('button',{class:'chip',onclick:()=>{desc.value=r.desc;k=r.k;if(!str&&r.amount>0)str=String(r.amount/100).replace('.',',');sync()}},isq(CATS[r.k].c,CATS[r.k].i,'xs'),r.desc)));sugg.hidden=!list.length};
 desc.addEventListener('input',drawSugg);
 const pf=personField(m.person&&m.person!==WORK?m.person:o.person);
 const nf=noteField(m.note);
 const dt=h('input',{class:'fi date',type:'date','.value':ymd(t?new Date(t.time*1e3):(o.date||new Date()))});
 const catBox=h('div');
 const drawCat=()=>put(catBox,chips(catItems(),k,v=>{k=v;kTouched=true;drawCat()},'cats'));
 const saveTpl=t?null:toggle(false,()=>{},'Сохранить как шаблон');
 const personSec=h('div',null,h('div',{class:'sec-h'},'С кем / кому'),h('div',{class:'group'},fieldRow('Человек',pf.inp,['#007AFF','person'])),pf.box);
 const catSec=h('div',null,h('div',{class:'sec-h'},'Категория'),catBox);
 const salaryNote=h('p',{class:'sec-f'},'Сумма запишется как долг работе и вычтется из зарплаты. Смотри во вкладке «Люди».');
 app(s.body,
  tplBox?h('div',{class:'sec-h'},'Шаблоны'):null,tplBox,
  h('div',{class:'amt-wrap'},amtEl),
  typeBox,salaryNote,
  h('div',{class:'group mt'},fieldRow('Название',desc,['#FF9500','note'])),sugg,
  personSec,catSec,
  h('div',{class:'sec-h'},'Заметка'),h('div',{class:'group'},h('div',{class:'cell'},nf.ta)),nf.box,
  h('div',{class:'group mt'},fieldRow('Дата',dt,['#FF3B30','cal']),saveTpl?h('label',{class:'cell fcell'},isq('#5856D6','grid','sm'),h('span',{class:'fl grow'},'Сохранить как шаблон'),saveTpl):null),
  t?h('div',{class:'group mt'},h('button',{class:'cell tap red',onclick:()=>{s.close();delTx(t.id)}},icon('trash','ci'),'Удалить операцию')):null,
  h('div',{class:'kp-space'}));
 for(const el of [desc,pf.inp,nf.ta,dt])el.addEventListener('focus',()=>showKp(false));
 function sync(){const T=TYPES[type];drawAmt();drawType();drawSugg();drawCat();drawTpl();
  personSec.hidden=!(T.person||type==='spend');catSec.hidden=!!T.person&&type!=='gift';salaryNote.hidden=type!=='salary';
  if(desc.value===''&&type!=='spend')desc.placeholder=T.n;else desc.placeholder='Например, Пиво'}
 sync();showKp(!t);
 function commit(){
  const v=parseAmount(str);if(!(v>0)){amtEl.classList.remove('shake');void amtEl.offsetWidth;amtEl.classList.add('shake');toast('Введи сумму');showKp(true);return}
  const T=TYPES[type];let person='';
  if(type==='salary')person=WORK;else if(pf.get())person=personByName(pf.get());
  if(T.person&&type!=='gift'&&!person){toast('Укажи человека');pf.inp.focus();return}
  const [y,mo,d]=(dt.value||ymd(new Date())).split('-').map(Number),base=t?new Date(t.time*1e3):new Date();
  const id=t?t.id:newId();
  const kk=T.person&&type!=='gift'?'transfer':k;
  S.tx[id]={id,time:Math.floor(new Date(y,mo-1,d,base.getHours(),base.getMinutes(),base.getSeconds())/1e3),desc:desc.value.trim()||(type==='spend'?CATS[k].n:person&&person!==WORK?pname(person):T.n),amount:T.sign*v,k:kk,src:'cash'};
  delete S.cat[id];
  setMeta(id,{type:metaType(type),person,note:nf.ta.value.trim(),tags:parseTags(nf.ta.value),seen:true,virt:undefined});
  if(saveTpl&&saveTpl.checked)S.tpl.push({id:'t'+Date.now(),desc:S.tx[id].desc,amount:v,k});
  s.close();done(t?'Сохранено':`Добавлено: ${S.tx[id].desc}, ${money(v)}`)}
 return s}

/* ---- удаление с отменой ---- */
export function delTx(id){const t=S.tx[id];if(!t)return;const snap=removeTx(id);hooks.refresh();
 toast(`Удалено: ${t.desc||'операция'}`,{action:()=>{restoreTx(snap);hooks.refresh();toast('Восстановлено')}})}

/* ---- карточка операции (заметка, тип, человек, категория) ---- */
export function txSheet(id,{focus}={}){
 const t=S.tx[id];if(!t)return;
 if(t.src==='cash')return addSheet({edit:id});
 const m=meta(id);let ty=typeOf(t),k=catOf(t);
 const s=sheet({title:'Операция',left:'Отмена',right:'Готово',onRight:()=>commit(),full:true});
 const d=new Date(t.time*1e3);
 const typeCell=h('button',{class:'cell tap'}),catCell=h('button',{class:'cell tap'});
 const tlist=()=>(t.amount<0?['spend','lend','gift','salary','repay']:['spend','borrow','repay']).map(v=>({v,l:v==='spend'?(t.amount>0?'Доход':'Трата'):v==='repay'?(t.amount>0?'Мне вернули долг':'Я вернул долг'):TYPES[v].n,i:v==='spend'&&t.amount>0?'income':TYPES[v].i,c:TYPES[v].c}));
 const drawCells=()=>{const it=tlist().find(x=>x.v===ty)||tlist()[0];
  put(typeCell,isq(it.c,it.i),h('span',{class:'cm'},'Тип'),h('span',{class:'cv'},it.l),chev());
  put(catCell,isq(CATS[k].c,CATS[k].i),h('span',{class:'cm'},'Категория'),h('span',{class:'cv'},CATS[k].n),chev());
  personSec.hidden=ty==='salary'};
 typeCell.onclick=()=>picker('Тип',tlist(),ty,v=>{ty=v;drawCells()});
 catCell.onclick=()=>picker('Категория',catItems(),k,v=>{k=v;drawCells()});
 const pf=personField(m.person!==WORK?m.person:'');
 const nf=noteField(m.note);
 const personSec=h('div',null,h('div',{class:'sec-h'},'С кем / кому'),h('div',{class:'group'},fieldRow('Человек',pf.inp,['#007AFF','person'])),pf.box);
 app(s.body,
  h('div',{class:'hero-tx'},isq(CATS[k].c,CATS[k].i,'lg'),h('div',{class:'ht-amt'+(t.amount>0?' plus':'')},moneyS(t.amount)),h('div',{class:'ht-d'},t.desc||'Без названия'),
   h('div',{class:'ht-s'},`${dayTitle(d)}, ${hm(d)} · ${t.src==='demo'?'пример':'monobank'}`)),
  h('div',{class:'group mt'},typeCell,catCell),
  personSec,
  h('div',{class:'sec-h'},'Заметка'),h('div',{class:'group'},h('div',{class:'cell'},nf.ta)),nf.box,
  h('p',{class:'sec-f'},'Теги пиши через #, например #пиво #подарок. По заметкам, тегам и людям работает поиск.'));
 drawCells();
 if(focus==='note')setTimeout(()=>nf.ta.focus(),450);
 function commit(){let person=ty==='salary'?WORK:(pf.get()?personByName(pf.get()):'');
  if(['lend','borrow','repay'].includes(ty)&&!person){toast('Укажи человека');pf.inp.focus();return}
  if(k!==catOf({...t,id:'_'}))S.cat[id]=k;else delete S.cat[id];
  setMeta(id,{type:ty==='spend'?'':ty,person,note:nf.ta.value.trim(),tags:parseTags(nf.ta.value),seen:true});
  s.close();done('Сохранено')}
 return s}

/* ---- «Входящие»: разбор свайпами ---- */
export function triage(){
 const q=inbox();if(!q.length){toast('Входящих нет');return}
 let i=0,cur=null;
 const s=sheet({title:'Входящие',left:'Закрыть',full:true,cls:'tri'});
 const stage=h('div',{class:'tri-stage'});
 const foot=h('div',{class:'tri-foot'},h('button',{class:'btn gray',onclick:()=>next(false)},'Пропустить'),h('button',{class:'btn',onclick:()=>next(true)},'Готово'));
 app(s.body,h('p',{class:'sec-f c'},'Свайп вправо — сохранить, влево — пропустить без заметки'),stage);app(s.panel,foot);
 function show(){
  if(i>=q.length){foot.hidden=true;s.setTitle('Входящие');put(stage,h('div',{class:'empty big'},icon('check','em-i ok'),h('b',null,'Всё разобрано'),h('span',null,'Новые операции из monobank появятся здесь после обновления.'),h('button',{class:'btn mt',onclick:()=>s.close()},'Закрыть')));return}
  const t=q[i];s.setTitle(`${i+1} из ${q.length}`);
  let ty='spend',k=catOf(t);const d=new Date(t.time*1e3);
  const pf=personField('');const nf=noteField('');
  const tBox=h('div'),cBox=h('div');
  const opts=(t.amount<0?['spend','lend','gift','salary','repay']:['spend','borrow','repay']).map(v=>({v,l:v==='spend'?(t.amount>0?'Доход':'Трата'):v==='repay'?'Возврат':TYPES[v].n,i:v==='spend'&&t.amount>0?'income':TYPES[v].i,c:TYPES[v].c}));
  const drawT=()=>put(tBox,chips(opts,ty,v=>{ty=v;drawT()}));
  const drawC=()=>put(cBox,chips(catItems(),k,v=>{k=v;drawC()},'cats'));drawT();drawC();
  const card=h('div',{class:'tri-card'},
   h('div',{class:'hero-tx sm'},isq(CATS[catOf(t)].c,CATS[catOf(t)].i,'lg'),h('div',{class:'ht-amt'+(t.amount>0?' plus':'')},moneyS(t.amount)),h('div',{class:'ht-d'},t.desc||'Без названия'),h('div',{class:'ht-s'},`${dayTitle(d)}, ${hm(d)}`)),
   h('div',{class:'sec-h'},'Тип'),tBox,h('div',{class:'sec-h'},'Категория'),cBox,
   h('div',{class:'sec-h'},'С кем'),h('div',{class:'group'},fieldRow('Человек',pf.inp,['#007AFF','person'])),pf.box,
   h('div',{class:'sec-h'},'Заметка'),h('div',{class:'group'},h('div',{class:'cell'},nf.ta)),nf.box);
  cur={t,card,get:()=>({ty,k,person:ty==='salary'?WORK:(pf.get()?personByName(pf.get()):''),note:nf.ta.value.trim()})};
  put(stage,card);swipe(card)}
 function apply(saveIt){const {t}=cur;
  if(saveIt){const v=cur.get();if(['lend','borrow','repay'].includes(v.ty)&&!v.person){toast('Укажи человека');return false}
   if(v.k!==catOf({...t,id:'_'}))S.cat[t.id]=v.k;else delete S.cat[t.id];
   setMeta(t.id,{type:v.ty==='spend'?'':v.ty,person:v.person,note:v.note,tags:parseTags(v.note),seen:true})}
  else setMeta(t.id,{seen:true});
  save();return true}
 function next(saveIt){if(!cur||!apply(saveIt))return;const c=cur.card;c.style.transition='transform .3s var(--ease),opacity .3s';c.style.transform=`translateX(${saveIt?120:-120}%) rotate(${saveIt?8:-8}deg)`;c.style.opacity='0';
  i++;setTimeout(()=>{show();hooks.refresh()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:260)}
 function swipe(c){let x0=0,y0=0,dx=0,ax='';
  c.addEventListener('touchstart',e=>{if(e.target.closest('input,textarea,.hscroll'))return;x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;ax=''},{passive:true});
  c.addEventListener('touchmove',e=>{if(!x0)return;const mx=e.touches[0].clientX-x0,my=e.touches[0].clientY-y0;if(!ax){if(Math.hypot(mx,my)<10)return;ax=Math.abs(mx)>Math.abs(my)?'x':'y'}
   if(ax!=='x')return;if(e.cancelable)e.preventDefault();dx=mx;c.style.transition='none';c.style.transform=`translateX(${dx}px) rotate(${dx/30}deg)`;c.dataset.dir=dx>40?'ok':dx<-40?'skip':''},{passive:false});
  c.addEventListener('touchend',()=>{if(ax==='x'){if(Math.abs(dx)>110){next(dx>0);if(cur&&cur.card===c){c.style.transition='';c.style.transform=''}}else{c.style.transition='';c.style.transform='';c.dataset.dir=''}}x0=0})}
 show();return s}

/* ---- человек ---- */
export function personSheet(pid){
 const p=S.people[pid];if(!p)return;
 const s=sheet({title:p.work?'Работа':p.name,left:'Закрыть',full:true});
 function draw(){
  const b=balances()[pid]||0,list=personTx(pid);
  const btn=(l,ic,c,fn)=>h('button',{class:'act',onclick:fn},h('span',{class:'act-i',style:{background:c}},icon(ic)),h('span',null,l));
  const acts=p.work?[btn('Записать','briefcase','#A2845E',()=>addSheet({type:'salary'})),btn('Вычет','uturn','#34C759',()=>repaySheet(pid))]
   :[btn('Дал','up','#FF9500',()=>addSheet({type:'lend',person:pid})),btn('Взял','down','#5856D6',()=>addSheet({type:'borrow',person:pid})),btn('Вернули','uturn','#34C759',()=>repaySheet(pid)),btn('Перевод','link','#007AFF',()=>linkSheet(pid))];
  put(s.body,
   h('div',{class:'p-hero'},p.work?h('span',{class:'av xl',style:{background:'#A2845E'}},icon('briefcase')):h('span',{class:'av xl',style:{background:avColor(p.name)}},initials(p.name)),
    h('div',{class:'t2'},p.work?'Работа / зарплата':p.name),
    h('div',{class:'p-bal '+(b>0?'pos':b<0?'neg':'')},p.work?(b<0?`Вычтут из зарплаты ${money(-b)}`:'Ничего не записано'):b>0?`Должен тебе ${money(b)}`:b<0?`Ты должен ${money(-b)}`:'В расчёте')),
   h('div',{class:'acts'},acts),
   h('div',{class:'sec-h'},'История'),
   list.length?h('div',{class:'group'},list.map(t=>{const d=new Date(t.time*1e3),ty=typeOf(t),T=TYPES[ty==='repay'?(t.amount>0?'repayIn':'repayOut'):ty]||TYPES.spend,m=meta(t.id);
     return h('button',{class:'cell tap tx',style:{'--inset':'62px'},onclick:()=>txSheet(t.id)},isq(T.c,T.i,'md'),h('span',{class:'tx-m'},h('span',{class:'tx-t'},t.desc||T.n),h('span',{class:'tx-s'},[`${d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})} · ${ty==='spend'?'трата':m.virt?'вычет':T.s}`,m.note?` · ${m.note}`:''].join(''))),
      h('span',{class:'tx-r'},h('span',{class:'tx-a'+(t.amount>0?' plus':'')},moneyS(t.amount))))}))
   :h('div',{class:'group'},h('div',{class:'empty'},'Пока ничего. Отметь операцию с этим человеком или добавь долг кнопками выше.')),
   p.work?null:h('div',{class:'group mt'},
    h('button',{class:'cell tap blue',onclick:()=>{const n=prompt('Имя',p.name);if(n&&n.trim()){p.name=n.trim();save();hooks.refresh();s.setTitle(p.name);draw()}}},'Переименовать'),
    h('button',{class:'cell tap red',onclick:()=>{if(list.length&&!confirm(`Убрать ${p.name}? Операции останутся, но без человека.`))return;
     for(const t of list)setMeta(t.id,{person:''});delete S.people[pid];s.close();done('Человек удалён')}},'Удалить человека')),
   h('div',{class:'kp-space s'}))}
 draw();hooks.onPerson=()=>{if(S.people[pid])draw()};
 return s}

/* ---- возврат долга / вычет из зарплаты (в т.ч. частичный) ---- */
export function repaySheet(pid){
 const p=S.people[pid],b=balances()[pid]||0;
 let dir=p.work?'out':(b<0?'out':'in');
 const s=sheet({title:p.work?'Вычет из зарплаты':'Возврат долга',left:'Отмена',right:'Готово',onRight:()=>commit(),cls:'auto'});
 const inp=h('input',{class:'big-in',type:'text',inputmode:'decimal',placeholder:'0','.value':b?String(Math.abs(b)/100).replace('.',','):'','aria-label':'Сумма'});
 app(s.body,
  p.work?null:h('div',{class:'pad'},segmented([{v:'in',l:'Мне вернули'},{v:'out',l:'Я вернул'}],dir,v=>dir=v)),
  h('div',{class:'big-wrap'},inp,h('span',{class:'amt-cur'},'₴')),
  h('p',{class:'sec-f c'},b?`${p.work?'Записано на зарплату':b>0?'Долг':'Твой долг'}: ${money(Math.abs(b))}. Можно указать часть суммы.`:'Сейчас долга нет — запишется как переплата.'),
  h('div',{class:'kp-space s'}));
 setTimeout(()=>inp.focus(),400);
 function commit(){const v=parseAmount(inp.value);if(!(v>0)){toast('Введи сумму');return}
  const id=newId(),amount=p.work?-v:(dir==='in'?v:-v);
  S.tx[id]={id,time:Math.floor(Date.now()/1e3),desc:p.work?'Вычет из зарплаты':dir==='in'?`${p.name} вернул долг`:`Вернул долг: ${p.name}`,amount,k:'transfer',src:'cash'};
  setMeta(id,{type:'repay',person:pid,seen:true,virt:p.work?1:undefined});
  s.close();done(p.work?`Вычет ${money(v)} отмечен`:`Возврат ${money(v)} записан`)}
 return s}

/* ---- привязать перевод из mono как возврат ---- */
export function linkSheet(pid){
 const p=S.people[pid],b=balances()[pid]||0,since=Date.now()/1e3-90*86400;
 const list=allTx().filter(t=>t.src!=='cash'&&t.time>since&&typeOf(t)==='spend'&&(b<0?t.amount<0:t.amount>0)).slice(0,60);
 const s=sheet({title:'Привязать перевод',left:'Отмена',full:true});
 app(s.body,h('p',{class:'sec-f c'},b<0?`Выбери перевод, которым ты вернул долг ${p.name}.`:`Выбери входящий перевод, которым ${p.name} вернул долг.`),
  list.length?h('div',{class:'group mt'},list.map(t=>{const d=new Date(t.time*1e3);return h('button',{class:'cell tap tx',onclick:()=>{setMeta(t.id,{type:'repay',person:pid,seen:true});s.close();done(`Привязано: ${moneyS(t.amount)}`)}},
   isq(CATS[catOf(t)].c,CATS[catOf(t)].i,'md'),h('span',{class:'tx-m'},h('span',{class:'tx-t'},t.desc||'Перевод'),h('span',{class:'tx-s'},`${dayTitle(d)}, ${hm(d)}`)),h('span',{class:'tx-r'},h('span',{class:'tx-a'+(t.amount>0?' plus':'')},moneyS(t.amount))))}))
  :h('div',{class:'group mt'},h('div',{class:'empty'},'За 90 дней подходящих переводов из monobank нет. Обнови выписку или отметь возврат вручную.')));
 return s}

export function newPersonSheet(){
 const s=sheet({title:'Новый человек',left:'Отмена',right:'Добавить',onRight:()=>commit(),cls:'auto'});
 const inp=h('input',{class:'fi',type:'text',placeholder:'Имя',autocomplete:'off',enterkeyhint:'done'});
 inp.addEventListener('keydown',e=>{if(e.key==='Enter')commit()});
 app(s.body,h('div',{class:'group mt'},fieldRow('Имя',inp,['#007AFF','person'])),h('div',{class:'kp-space s'}));setTimeout(()=>inp.focus(),400);
 function commit(){const n=inp.value.trim();if(!n){toast('Введи имя');return}const id=personByName(n);s.close();save();hooks.refresh();personSheet(id)}}

export {catItems,fieldRow,plural};
