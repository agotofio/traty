import {put,app,h,$,ago,reduced} from './util.js';
import {icon} from './icons.js';
import {S,load,save,onSaveFail,inbox,monthBounds} from './store.js';
import {cooldown,loadAccs,statement} from './mono.js';
import {V,hooks,isNowMonth} from './ctx.js';
import {toast,sheetsOpen,spinner,closeRows} from './ui.js';
import {addSheet,newPersonSheet,alertLimits} from './sheets.js';
import {overview,ops,people,more,setPersisted} from './views.js';
import {demo} from './demo.js';

const migrated=load();
onSaveFail(()=>toast('Не хватает места для сохранения. Сделай резервную копию и удали старое.'));

const TABS={overview:{t:'Обзор',r:overview,i:'pie'},ops:{t:'Операции',r:ops,i:'list'},people:{t:'Люди',r:people,i:'people'},more:{t:'Ещё',r:more,i:'more'}};
const scrollPos={};
const nav=$('#nav'),navT=$('#navTitle'),navL=$('#navL'),navR=$('#navR');

/* ---- таб-бар ---- */
const tabbar=$('#tabbar');
for(const [k,o] of Object.entries(TABS))app(tabbar,h('button',{class:'tab',dataset:{t:k},'aria-label':o.t,onclick:()=>{if(V.tab===k){scrollTo({top:0,behavior:reduced()?'auto':'smooth'});return}go(k)}},icon(o.i),h('span',null,o.t),k==='ops'?h('span',{class:'tbadge',hidden:true}):null));
function go(k){scrollPos[V.tab]=scrollY;V.tab=k;closeRows();
 for(const p of document.querySelectorAll('.page'))p.hidden=p.dataset.p!==k;
 for(const b of tabbar.children){const on=b.dataset.t===k;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')}
 render();scrollTo(0,scrollPos[k]||0);onScroll()}
function render(){const k=V.tab;TABS[k].r($(`.page[data-p="${k}"]`));navT.textContent=TABS[k].t;navBtns();badge();if(hooks.onPerson)hooks.onPerson()}
function navBtns(){const k=V.tab;
 const sync=h('button',{class:'nbtn'+(V.syncing?' busy':''),'aria-label':'Обновить из monobank',onclick:()=>doSync({manual:true})},icon('refresh'));
 put(navL,k==='overview'||k==='ops'?sync:'');
 put(navR,k==='people'?h('button',{class:'nbtn','aria-label':'Добавить человека',onclick:newPersonSheet},icon('plus')):k==='more'?'':h('button',{class:'nbtn','aria-label':'Добавить операцию',onclick:()=>addSheet({date:!isNowMonth()?new Date(V.y,V.m,1,12):undefined})},icon('plus')))}
function badge(){const n=inbox().length,b=tabbar.querySelector('.tbadge');b.hidden=!n;b.textContent=n>99?'99+':String(n)}
hooks.refresh=render;hooks.go=go;

/* ---- большой заголовок → компактный ---- */
function onScroll(){const y=scrollY;nav.classList.toggle('scrolled',y>2);nav.classList.toggle('compact',y>38)}
addEventListener('scroll',onScroll,{passive:true});

/* ---- синхронизация ---- */
function statusText(){
 if(!S.token)return S.demo?'Пример данных':'monobank не подключён';
 if(V.syncing)return V.waitMsg||'Обновляю…';
 const w=cooldown('st');
 if(w&&V.waitMsg)return V.waitMsg;
 if(S.synced)return `Обновлено ${ago(S.synced)}`+(w?` · снова можно через ${w} с`:'');
 return w?`Обновить можно через ${w} с`:'Потяни вниз, чтобы обновить';}
hooks.status=statusText;
setInterval(()=>{const t=statusText();for(const el of document.querySelectorAll('.sync-st'))if(el.closest('.page')&&el.textContent!==t&&!el.closest('[data-p="more"]'))el.textContent=t},1000);
let syncP=null;
async function doSync({manual=false,silent=false}={}){
 if(!S.token){if(manual){const {monoSheet}=await import('./more.js');monoSheet()}return}
 if(V.syncing)return syncP;
 const w=cooldown('st');
 if(w){if(manual)toast(`monobank отдаёт выписку раз в минуту. Ещё ${w} с — счётчик под заголовком.`);return}
 V.syncing=true;V.waitMsg='';navBtns();
 syncP=(async()=>{try{
  if(!S.acc)await loadAccs();
  const now=Math.floor(Date.now()/1e3);let from,to;
  if(isNowMonth()||silent){to=now;from=Math.max(now-31*86400+60,(S.syncedTo||monthBounds(V.y,V.m)[0])-3600,monthBounds(new Date().getFullYear(),new Date().getMonth())[0]-7*86400)}
  else{const [a,b]=monthBounds(V.y,V.m);from=a;to=Math.min(b-1,now)}
  if(S.demo){for(const id in S.tx)if(S.tx[id].src==='demo'){delete S.tx[id];delete S.meta[id]}S.demo=false}
  const added=await statement(from,to,s=>{V.waitMsg=`Операций много — догружаю через ${s} с`;});
  if(to===now)S.syncedTo=now;S.synced=Date.now();save();
  if(added.length||manual)toast(added.length?`Новых операций: ${added.length}`:'Новых операций нет');
  alertLimits();
 }catch(e){if(manual||!e.wait)toast(e.message)}
 finally{V.syncing=false;V.waitMsg='';render()}})();
 return syncP}
hooks.sync=doSync;

/* ---- pull-to-refresh ---- */
const ptr=$('#ptr');app(ptr,spinner());
let py0=0,pull=0,pulling=false;
addEventListener('touchstart',e=>{if(sheetsOpen()||scrollY>0||!['overview','ops'].includes(V.tab)||e.target.closest('.sw-c.drag,input,textarea')){py0=0;return}py0=e.touches[0].clientY;pull=0},{passive:true});
addEventListener('touchmove',e=>{if(!py0)return;const dy=e.touches[0].clientY-py0;if(dy<=0||scrollY>0){if(pulling)setPull(0);pulling=false;return}
 pulling=true;if(e.cancelable)e.preventDefault();pull=Math.min(110,dy*.45);setPull(pull)},{passive:false});
addEventListener('touchend',async()=>{if(!pulling)return;pulling=false;py0=0;
 if(pull>62){setPull(56,true);try{await doSync({manual:true})}finally{setPull(0,true)}}else setPull(0,true)});
function setPull(v,anim){const m=$('#main');m.style.transition=anim?'transform .35s var(--ease)':'none';m.style.transform=v?`translateY(${v}px)`:'';
 ptr.style.opacity=String(Math.min(1,v/56));ptr.classList.toggle('on',v>=56||V.syncing);ptr.style.transform=`translateY(${v/2-10}px)`}

/* ---- пример ---- */
hooks.demo=()=>{demo(V.y,V.m);render();toast('Показан пример данных')};

/* ---- старт ---- */
if(!S.token&&!Object.keys(S.tx).length)demo(V.y,V.m);
go('overview');
document.documentElement.classList.remove('boot');
if(migrated)toast('Данные перенесены в новую версию. Старая копия сохранена.');
if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(v=>{setPersisted(!!v)}).catch(()=>{});
if(S.token)doSync({silent:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){badge();if(S.token&&!cooldown('st'))doSync({silent:true})}});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
