import {put,app,h,money,moneyS,MON,MON_G,MON_P,MON_D,DOW,cap,dayTitle,hm,plural,initials,avColor,reduced} from './util.js';
import {icon} from './icons.js';
import {CATS,TYPES} from './cats.js';
import {S,save,meta,catOf,typeOf,isSpend,monthStats,monthTx,allTx,balances,pname,inbox,haystack,WORK,setMeta} from './store.js';
import {V,hooks,isNowMonth} from './ctx.js';
import {segmented,swipeRow,isq,chev} from './ui.js';
import {txSheet,addSheet,triage,personSheet,delTx,picker,catItems} from './sheets.js';
import {limitsSheet,tplSheet,monoSheet,exportFile,copyBackup,importFile,importClip,wipe} from './more.js';

const lt=(t)=>h('div',{class:'lt-row'},h('h1',{class:'lt'},t));
const secH=(t,r)=>h('div',{class:'sec-h'},h('span',null,t),r!=null?h('span',{class:'sec-r'},r):null);
const status=()=>h('div',{class:'sync-st'},hooks.status());
function monthBar(){
 const go=d=>{let m=V.m+d,y=V.y;if(m<0){m=11;y--}if(m>11){m=0;y++}V.m=m;V.y=y;V.cat='';hooks.refresh()};
 return h('div',{class:'mbar'},
  h('button',{class:'mb-a','aria-label':'Прошлый месяц',onclick:()=>go(-1)},icon('chevL')),
  h('button',{class:'mb-t',onclick:()=>{const n=new Date();V.y=n.getFullYear();V.m=n.getMonth();hooks.refresh()}},`${cap(MON[V.m])} ${V.y}`),
  h('button',{class:'mb-a','aria-label':'Следующий месяц',disabled:isNowMonth(),onclick:()=>go(1)},icon('chevR')))}

/* ---- строка операции ---- */
export function txRow(t,{swipe=true,date=false}={}){
 const m=meta(t.id),ty=typeOf(t),k=catOf(t),d=new Date(t.time*1e3);
 const T=ty==='spend'?null:TYPES[ty==='repay'?(t.amount>0?'repayIn':'repayOut'):ty];
 const sub=[];if(T)sub.push(T.n);if(m.person&&m.person!==WORK)sub.push(pname(m.person));if(m.note)sub.push(m.note.replace(/#[\p{L}\p{N}_-]+/gu,'').trim()||null);
 const subTxt=sub.filter(Boolean).join(' · ')||CATS[k].n+(t.src==='cash'?' · вручную':'');
 const unread=t.src!=='cash'&&t.time>=S.inboxSince&&!m.seen;
 const cell=h('button',{class:'cell tap tx',onclick:()=>txSheet(t.id)},
  unread?h('span',{class:'dot','aria-label':'Без заметки'}):null,
  T?isq(T.c,T.i,'md'):isq(CATS[k].c,CATS[k].i,'md'),
  h('span',{class:'tx-m'},h('span',{class:'tx-t'},t.desc||'Без названия'),h('span',{class:'tx-s'},subTxt),
   m.tags&&m.tags.length?h('span',{class:'tx-g'},m.tags.map(g=>'#'+g).join(' ')):null),
  h('span',{class:'tx-r'},h('span',{class:'tx-a'+(t.amount>0?' plus':'')+(isSpend(t)||t.amount>0?'':' dim')},moneyS(t.amount)),h('span',{class:'tx-time'},date?d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):hm(d))));
 if(!swipe)return cell;
 const acts=[{label:'Заметка',icon:'note',color:'#FF9500',fn:()=>txSheet(t.id,{focus:'note'})},
  {label:'Категория',icon:'grid',color:'#5856D6',fn:()=>picker('Категория',catItems(),k,v=>{if(t.src==='cash')t.k=v;else S.cat[t.id]=v;setMeta(t.id,{seen:true});save();hooks.refresh()})}];
 if(t.src!=='mono')acts.push({label:'Удалить',icon:'trash',color:'#FF3B30',fn:()=>delTx(t.id)});
 return swipeRow(cell,acts)}
function dayGroups(list,{date}={}){const out=[];let key='',grp=null;
 for(const t of list){const d=new Date(t.time*1e3),kk=d.toDateString();
  if(kk!==key){key=kk;const sum=list.filter(x=>new Date(x.time*1e3).toDateString()===kk&&isSpend(x)).reduce((s,x)=>s-x.amount,0);
   out.push(secH(dayTitle(d),sum?'−'+money(sum):''));grp=h('div',{class:'group'});out.push(grp)}
  app(grp,txRow(t,{date}))}
 return out}

/* ---- Обзор ---- */
let firstHero=true;
export function overview(el){
 const st=monthStats(V.y,V.m),now=new Date(),cur=isNowMonth();
 const pm=V.m?V.m-1:11,py=V.m?V.y:V.y-1;
 const prev=monthStats(py,pm,cur?now.getDate():0);
 const days=cur?now.getDate():new Date(V.y,V.m+1,0).getDate();
 const ks=Object.keys(st.byCat).sort((a,b)=>st.byCat[b]-st.byCat[a]);
 const amt=h('div',{class:'hero-amt'});
 countUp(amt,st.spent);
 let cmp=null;if(prev.spent>0){const p=Math.round((st.spent-prev.spent)/prev.spent*100);
  cmp=h('div',{class:'cmp '+(p>0?'up':'down')},icon(p>0?'up':'down'),`${Math.abs(p)} % ${cur?'к тому же дню '+MON_G[pm]:'к '+MON_D[pm]}`)}
 else if(st.spent)cmp=h('div',{class:'cmp'},`В ${MON_P[pm]} трат не было`);
 const bar=h('div',{class:'sbar'},ks.map(k=>h('i',{style:{width:(st.byCat[k]/st.spent*100)+'%',background:CATS[k].c},title:CATS[k].n})));
 const legend=h('div',{class:'legend'},ks.slice(0,4).map(k=>h('span',null,h('i',{style:{background:CATS[k].c}}),CATS[k].n)),ks.length>4?h('span',null,h('i',{style:{background:'var(--fill)'}}),'другое'):null);
 const hero=h('section',{class:'hero','aria-label':'Итог месяца'},
  h('div',{class:'hero-l'},`Потрачено в ${MON_P[V.m]}`),amt,cmp,st.spent?bar:h('div',{class:'sbar empty'}),st.spent?legend:null,
  h('div',{class:'facts'},fact('В день',money(Math.round(st.spent/days))),fact('Пришло',money(st.inc)),fact('Просто так',money(st.gift),st.gift?'pink':'')));
 const ib=inbox(),bal=balances();let owe=0,owed=0;for(const [p,v] of Object.entries(bal)){if(p===WORK)continue;if(v>0)owed+=v;else owe-=v}
 const work=-(bal[WORK]||0);
 const quick=h('div',{class:'group mt'},
  ib.length?h('button',{class:'cell tap',onclick:triage},isq('#007AFF','tray'),h('span',{class:'cm grow'},'Входящие',h('small',null,`${ib.length} ${plural(ib.length,'операция','операции','операций')} без заметки`)),h('span',{class:'badge'},String(ib.length)),chev()):null,
  h('button',{class:'cell tap',onclick:()=>hooks.go('people')},isq('#34C759','people'),h('span',{class:'cm grow'},'Долги',h('small',null,owed||owe||work?[owed?`мне должны ${money(owed)}`:'',owe?`я должен ${money(owe)}`:'',work?`на зарплату ${money(work)}`:''].filter(Boolean).join(' · '):'никто никому не должен')),chev()));
 // лимиты
 const lim=Object.entries(S.limits).filter(([k,v])=>v>0&&CATS[k]);
 const limits=lim.length?[secH('Лимиты на месяц'),h('div',{class:'group'},lim.map(([k,v])=>{const s=st.byCat[k]||0,p=s/v,c=p>=1?'var(--red)':p>=.8?'var(--orange)':'var(--green)';
   return h('button',{class:'cell tap',onclick:limitsSheet},isq(CATS[k].c,CATS[k].i),h('span',{class:'cm grow'},h('span',{class:'row-sb'},h('span',null,CATS[k].n),h('span',{class:'cv'},`${money(s)} из ${money(v)}`)),h('span',{class:'pbar'},h('i',{style:{width:Math.min(100,p*100)+'%',background:c}}))))})),
   h('p',{class:'sec-f'},'Предупрежу при 80 % и 100 %.')]
  :[h('div',{class:'group mt'},h('button',{class:'cell tap',onclick:limitsSheet},isq('#FF9500','gauge'),h('span',{class:'cm grow'},'Лимиты на месяц',h('small',null,'Задай, сколько можно тратить на категорию')),chev()))];
 // категории
 const cats=[secH('Категории',st.n?`${st.n} ${plural(st.n,'трата','траты','трат')}`:''),ks.length?h('div',{class:'group'},ks.map(k=>{const n=st.all.filter(t=>isSpend(t)&&catOf(t)===k).length;
   return h('button',{class:'cell tap',onclick:()=>{V.cat=k;V.q='';V.seg='all';hooks.go('ops')}},isq(CATS[k].c,CATS[k].i),h('span',{class:'cm grow'},h('span',{class:'row-sb'},h('span',null,CATS[k].n),h('span',{class:'cv strong'},money(st.byCat[k]))),
    h('span',{class:'row-sb sub'},h('span',{class:'pbar thin'},h('i',{style:{width:st.byCat[k]/st.byCat[ks[0]]*100+'%',background:CATS[k].c}})),h('small',null,`${Math.round(st.byCat[k]/st.spent*100)} %`))),chev())}))
  :h('div',{class:'group'},h('div',{class:'empty'},h('b',null,'Трат пока нет'),S.token?'Потяни экран вниз, чтобы загрузить их из monobank.':'Подключи monobank во вкладке «Ещё» или добавь трату кнопкой +.'))];
 // статистика
 const mx=Math.max(1,...st.byDow);
 const dow=st.spent?[secH('По дням недели'),h('div',{class:'group chart'},h('div',{class:'dow'},st.byDow.map((v,i)=>h('div',{class:'dw'+(v===mx?' top':'')},h('span',{class:'dw-v'},v?short(v):''),h('i',{style:{height:Math.max(3,v/mx*84)+'px'}}),h('span',{class:'dw-l'},DOW[i])))))]:[];
 const tags=Object.entries(st.byTag).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const tg=tags.length?[secH('Теги'),h('div',{class:'group'},tags.map(([g,v])=>h('button',{class:'cell tap',onclick:()=>{V.q='#'+g;V.cat='';V.seg='all';hooks.go('ops')}},isq('#007AFF','tag'),h('span',{class:'cm grow'},'#'+g),h('span',{class:'cv'},money(v)),chev())))]:[];
 const ppl=Object.entries(st.byPerson).filter(([p])=>S.people[p]).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const pp=ppl.length?[secH('С кем тратил'),h('div',{class:'group'},ppl.map(([p,v])=>h('button',{class:'cell tap',onclick:()=>personSheet(p)},avatar(p),h('span',{class:'cm grow'},pname(p)),h('span',{class:'cv'},money(v)),chev())))]:[];
 const gift=st.gift?[h('p',{class:'sec-f'},`Отдал просто так за ${MON[V.m]}: ${money(st.gift)}.`)]:[];
 put(el,lt('Обзор'),status(),monthBar(),S.demo?h('p',{class:'demo'},'Это пример. Подключи monobank во вкладке «Ещё», и здесь будут твои операции.'):null,
  hero,quick,...limits,...cats,...dow,...tg,...pp,...gift)}
const fact=(l,v,c)=>h('div',{class:'fact'},h('span',null,l),h('b',{class:c||''},v));
const short=v=>{const x=v/100;return x>=1000?(x/1000).toFixed(x>=10000?0:1).replace('.',',')+'k':String(Math.round(x))};
function countUp(el,v){const fin=()=>el.textContent=money(v);
 if(!firstHero||reduced()||!v){fin();firstHero=false;return}firstHero=false;
 const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/650),e=1-Math.pow(1-k,3);el.textContent=money(Math.round(v*e/100)*100);if(k<1)requestAnimationFrame(f);else fin()};requestAnimationFrame(f)}
export const avatar=(pid,cls='')=>{const p=S.people[pid];if(p&&p.work)return h('span',{class:'av '+cls,style:{background:'#A2845E'}},icon('briefcase'));const n=p?p.name:'?';return h('span',{class:'av '+cls,style:{background:avColor(n)}},initials(n))};

/* ---- Операции ---- */
let listEl=null;
export function ops(el){
 const n=inbox().length;
 const q=h('input',{type:'search',class:'search-in',placeholder:'Поиск: название, заметка, #тег, человек','.value':V.q,enterkeyhint:'search','aria-label':'Поиск'});
 const clr=h('button',{class:'search-x','aria-label':'Очистить',hidden:!V.q,onclick:()=>{V.q='';q.value='';clr.hidden=true;list()}},icon('xc'));
 q.addEventListener('input',()=>{V.q=q.value;clr.hidden=!V.q;list()});
 listEl=h('div');
 put(el,lt('Операции'),status(),h('div',{class:'search'},icon('search'),q,clr),
  h('div',{class:'pad'},segmented([{v:'all',l:'Все'},{v:'inbox',l:n?`Входящие · ${n}`:'Входящие'},{v:'cash',l:'Вручную'}],V.seg,v=>{V.seg=v;list()})),
  listEl);list()}
function list(){if(!listEl)return;const q=V.q.trim().toLowerCase(),out=[];
 if(V.seg==='inbox'){const ib=inbox();
  if(!ib.length){put(listEl,h('div',{class:'empty big'},icon('tray','em-i'),h('b',null,'Входящие пусты'),h('span',null,'Сюда попадают новые операции из monobank без заметки.')));return}
  out.push(h('div',{class:'pad'},h('button',{class:'btn',onclick:triage},`Разобрать по одной · ${ib.length}`)));
  const f=q?ib.filter(t=>haystack(t).includes(q)):ib;out.push(...dayGroups(f));put(listEl,...out);return}
 let arr;
 if(q){arr=allTx().filter(t=>haystack(t).includes(q));if(V.seg==='cash')arr=arr.filter(t=>t.src==='cash')}
 else{arr=monthTx(V.y,V.m);if(V.seg==='cash')arr=arr.filter(t=>t.src==='cash');if(V.cat)arr=arr.filter(t=>catOf(t)===V.cat&&isSpend(t))}
 if(!q)out.push(monthBar());
 if(V.cat&&!q)out.push(h('div',{class:'pad fl-row'},h('button',{class:'chip on',onclick:()=>{V.cat='';list()}},isq(CATS[V.cat].c,CATS[V.cat].i,'xs'),CATS[V.cat].n,icon('x'))));
 if(q){const sum=arr.filter(isSpend).reduce((s,t)=>s-t.amount,0);out.push(h('p',{class:'sec-f'},arr.length?`Найдено: ${arr.length}${sum?`, траты на ${money(sum)}`:''}`:'Ничего не найдено'))}
 if(!arr.length&&!q)out.push(h('div',{class:'empty big'},icon('list','em-i'),h('b',null,'Здесь пусто'),h('span',null,V.cat?'Сними фильтр, чтобы увидеть всё.':S.token?'Потяни вниз, чтобы обновить из monobank.':'Добавь операцию кнопкой + вверху.')));
 out.push(...dayGroups(arr.slice(0,400),{date:!!q}));
 put(listEl,...out)}

/* ---- Люди ---- */
export function people(el){
 const bal=balances();let owed=0,owe=0;
 const ids=Object.keys(S.people).filter(id=>id!==WORK);
 for(const id of ids){const v=bal[id]||0;if(v>0)owed+=v;else owe-=v}
 const debt=ids.filter(id=>bal[id]).sort((a,b)=>Math.abs(bal[b])-Math.abs(bal[a])),rest=ids.filter(id=>!bal[id]).sort((a,b)=>pname(a).localeCompare(pname(b),'ru'));
 const now=new Date(),st=monthStats(now.getFullYear(),now.getMonth()),work=-(bal[WORK]||0);
 const row=id=>{const v=bal[id]||0;return h('button',{class:'cell tap',style:{'--inset':'64px'},onclick:()=>personSheet(id)},avatar(id),h('span',{class:'cm grow'},pname(id),h('small',null,v>0?'должен тебе':v<0?'ты должен':'в расчёте')),v?h('span',{class:'cv strong '+(v>0?'pos':'neg')},money(Math.abs(v))):null,chev())};
 put(el,lt('Люди'),
  h('div',{class:'duo'},h('div',{class:'duo-c'},h('span',null,'Мне должны'),h('b',{class:'pos'},money(owed))),h('div',{class:'duo-c'},h('span',null,'Я должен'),h('b',{class:'neg'},money(owe)))),
  secH('Работа · зарплата'),
  h('div',{class:'group'},h('button',{class:'cell tap',onclick:()=>personSheet(WORK)},isq('#A2845E','briefcase'),h('span',{class:'cm grow'},'Записано в '+MON_P[now.getMonth()],h('small',null,work>0?`вычтут из зарплаты ${money(work)}`:'вычитать нечего')),h('span',{class:'cv strong'},money(st.salary)),chev()),
   h('div',{class:'cell btns'},h('button',{class:'btn sm gray',onclick:()=>addSheet({type:'salary'})},'Записать'),h('button',{class:'btn sm gray',disabled:!(work>0),onclick:()=>import('./sheets.js').then(m=>m.repaySheet(WORK))},'Отметить вычет'))),
  debt.length?[secH('Долги'),h('div',{class:'group'},debt.map(row))]:null,
  rest.length?[secH(debt.length?'Остальные':'Люди'),h('div',{class:'group'},rest.map(row))]:null,
  !ids.length?h('div',{class:'empty big'},icon('people','em-i'),h('b',null,'Пока никого'),h('span',null,'Люди появятся, когда ты отметишь, с кем или кому была трата. Или нажми + вверху.')):null,
  h('p',{class:'sec-f'},'Возврат можно отметить частично или привязать входящий перевод из monobank — открой человека.'))}

/* ---- Ещё ---- */
export function more(el){
 const cell=(c,i,t,sub,fn,cls='')=>h('button',{class:'cell tap '+cls,onclick:fn},isq(c,i),h('span',{class:'cm grow'},t,sub?h('small',null,sub):null),chev());
 const n=Object.keys(S.tx).length;
 put(el,lt('Ещё'),
  h('div',{class:'group mt'},cell('#000','card','monobank',S.token?(S.acc?'Подключено':'Выбери карту'):'Не подключено',monoSheet)),
  secH('Настройки'),h('div',{class:'group'},cell('#FF9500','gauge','Лимиты на месяц',Object.keys(S.limits).length?`${Object.keys(S.limits).length} ${plural(Object.keys(S.limits).length,'категория','категории','категорий')}`:'',limitsSheet),
   cell('#5856D6','grid','Шаблоны',S.tpl.map(t=>t.desc).slice(0,3).join(', '),tplSheet)),
  secH('Резервная копия'),h('div',{class:'group'},cell('#007AFF','share','Экспорт файлом','Через «Поделиться»: Файлы, Telegram, почта',exportFile),
   cell('#34C759','clip','Скопировать в буфер','',copyBackup),cell('#30B0C7','download','Импорт из файла','',importFile),cell('#8E8E93','clip','Вставить из буфера','',importClip)),
  h('p',{class:'sec-f'},`Операций: ${n}. Всё хранится только на этом телефоне. Токен в копию не попадает.`),
  h('p',{class:'sec-f'},persisted===true?'Хранилище защищено от автоочистки':persisted===false?'Safari может очистить данные, если долго не открывать приложение — делай резервные копии':''),
  h('div',{class:'group mt'},cell('#AF52DE','sparkle','Показать пример','Заменит пример текущего месяца',()=>{hooks.demo()}),
   h('button',{class:'cell tap red',onclick:wipe},icon('trash','ci'),'Стереть всё')),
  h('p',{class:'sec-f c'},'Траты · версия 3'))}
let persisted=null;export const setPersisted=v=>persisted=v;
