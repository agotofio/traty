import {put,app,h,$,reduced} from './util.js';
import {icon} from './icons.js';

/* ---- тост с действием «Отменить» ---- */
let tT;
export function toast(msg,{action,label='Отменить',ms}={}){
 const el=$('#toast');clearTimeout(tT);
 put(el,h('span',{class:'toast-t'},msg),action?h('button',{class:'toast-b',onclick:()=>{hide();action()}},label):null);
 el.classList.add('show');tT=setTimeout(hide,ms||(action?5000:3200))}
function hide(){$('#toast').classList.remove('show')}

/* ---- лист снизу с «язычком», закрывается свайпом вниз ---- */
const stack=[];
export const sheetsOpen=()=>stack.length;
export function sheet({title,left='Закрыть',right,onRight,onClose,full,foot,cls}={}){
 const root=$('#sheets');
 const back=h('div',{class:'sheet-back'});
 const titleEl=h('div',{class:'sheet-title'},title||'');
 const rBtn=right?h('button',{class:'bar-btn b',onclick:()=>onRight&&onRight()},right):h('span',{class:'bar-btn ph'});
 const head=h('div',{class:'sheet-head'},h('div',{class:'grabber'}),h('div',{class:'sheet-bar'},h('button',{class:'bar-btn',onclick:()=>close()},left),titleEl,rBtn));
 const body=h('div',{class:'sheet-body'});
 const panel=h('div',{class:'sheet'+(full?' full':'')+(cls?' '+cls:''),role:'dialog','aria-modal':'true','aria-label':title||''},head,body,foot||null);
 app(root,back,panel);document.documentElement.classList.add('locked');
 let closed=false;
 const api={body,panel,head,close,setTitle:t=>titleEl.textContent=t,setRight:(on)=>{rBtn.disabled=!on}};
 function close(){if(closed)return;closed=true;stack.splice(stack.indexOf(api),1);
  panel.style.transform='';panel.classList.remove('in');back.classList.remove('in');
  const done=()=>{panel.remove();back.remove()};setTimeout(done,reduced()?0:420);
  if(!stack.length)document.documentElement.classList.remove('locked');onClose&&onClose()}
 back.addEventListener('click',close);
 // перетаскивание
 let y0=0,dy=0,t0=0,drag=false,ok=false;
 panel.addEventListener('touchstart',e=>{if(e.touches.length>1)return;y0=e.touches[0].clientY;dy=0;t0=Date.now();drag=false;
  ok=head.contains(e.target)||(body.contains(e.target)&&body.scrollTop<=0&&!e.target.closest('input,textarea,.hscroll,.kp'))},{passive:true});
 panel.addEventListener('touchmove',e=>{if(!ok)return;dy=e.touches[0].clientY-y0;
  if(!drag&&dy>6){drag=true;panel.classList.add('drag')}
  if(drag){if(e.cancelable)e.preventDefault();panel.style.transform=`translateY(${Math.max(0,dy)}px)`;back.style.opacity=String(Math.max(0,1-dy/500))}},{passive:false});
 panel.addEventListener('touchend',()=>{if(!drag)return;drag=false;panel.classList.remove('drag');back.style.opacity='';
  const v=dy/Math.max(1,Date.now()-t0);if(dy>130||v>.6)close();else panel.style.transform=''});
 // мышь (для проверки на компьютере): только за шапку
 head.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.target.closest('button'))return;const y=e.clientY;let d=0;panel.classList.add('drag');
  const mv=ev=>{d=ev.clientY-y;panel.style.transform=`translateY(${Math.max(0,d)}px)`};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);panel.classList.remove('drag');if(d>130)close();else panel.style.transform=''};
  addEventListener('pointermove',mv);addEventListener('pointerup',up)});
 stack.push(api);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{back.classList.add('in');panel.classList.add('in')}));
 return api}
addEventListener('keydown',e=>{if(e.key==='Escape'&&stack.length)stack[stack.length-1].close()});

/* ---- segmented control ---- */
export function segmented(opts,val,onChange,cls=''){
 const i0=Math.max(0,opts.findIndex(o=>o.v===val));
 const el=h('div',{class:'seg '+cls,role:'tablist',style:{'--n':opts.length,'--i':i0}},h('span',{class:'seg-thumb'}));
 opts.forEach((o,i)=>app(el,h('button',{class:'seg-b'+(i===i0?' on':''),role:'tab','aria-selected':String(i===i0),onclick:()=>{
  el.style.setProperty('--i',i);el.querySelectorAll('.seg-b').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-selected',String(i===j))});onChange(o.v)}},o.l)));
 return el}

/* ---- строка со свайпом влево (действия как в «Почте») ---- */
let openRow=null;
export function closeRows(){if(openRow){openRow.c.style.transform='';openRow.w.classList.remove('open');openRow=null}}
export function swipeRow(cell,actions){
 const W=actions.length*76;
 const acts=h('div',{class:'sw-acts'},actions.map(a=>h('button',{class:'sw-a',style:{background:a.color},'aria-label':a.label,onclick:e=>{e.stopPropagation();closeRows();a.fn()}},icon(a.icon),h('span',null,a.label))));
 const w=h('div',{class:'sw'},acts,cell);cell.classList.add('sw-c');
 let x0=0,y0=0,base=0,dx=0,axis='';
 cell.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;axis='';dx=0;base=openRow&&openRow.c===cell?-W:0;
  if(openRow&&openRow.c!==cell)closeRows()},{passive:true});
 cell.addEventListener('touchmove',e=>{const mx=e.touches[0].clientX-x0,my=e.touches[0].clientY-y0;
  if(!axis){if(Math.abs(mx)<8&&Math.abs(my)<8)return;axis=Math.abs(mx)>Math.abs(my)?'x':'y';if(axis==='x'){cell.classList.add('drag');w.classList.add('open')}}
  if(axis!=='x')return;if(e.cancelable)e.preventDefault();dx=mx;let x=base+dx;if(x>0)x=x/4;if(x<-W)x=-W+(x+W)/3;cell.style.transform=`translateX(${x}px)`},{passive:false});
 cell.addEventListener('touchend',()=>{if(axis!=='x')return;cell.classList.remove('drag');const x=base+dx;
  if(x<-W/2){cell.style.transform=`translateX(${-W}px)`;openRow={c:cell,w}}else{cell.style.transform='';w.classList.remove('open');if(openRow&&openRow.c===cell)openRow=null}
  cell.dataset.swiped='1';setTimeout(()=>delete cell.dataset.swiped,350)});
 cell.addEventListener('click',e=>{if(cell.dataset.swiped||(openRow&&openRow.c===cell)){e.stopImmediatePropagation();e.preventDefault();closeRows()}},true);
 return w}
document.addEventListener('touchstart',e=>{if(openRow&&!openRow.w.contains(e.target))closeRows()},{passive:true});

/* ---- мелкие компоненты ---- */
export const chev=()=>icon('chevR','chev');
export const isq=(color,ic,cls='')=>h('span',{class:'isq '+cls,style:{background:color}},icon(ic));
export function toggle(on,onChange,label){const i=h('input',{type:'checkbox',class:'tg','.checked':!!on,role:'switch','aria-label':label||''});i.addEventListener('change',()=>onChange(i.checked));return i}
export function chips(items,sel,onPick,cls=''){ // items [{v,l,c?,i?}]
 return h('div',{class:'hscroll chips '+cls},items.map(it=>h('button',{class:'chip'+(it.v===sel?' on':''),style:it.c&&it.v===sel?{background:it.c}:null,onclick:e=>{onPick(it.v,e.currentTarget)}},it.i?icon(it.i):null,it.l)))}
// индикатор активности iOS
export function spinner(){const s=h('span',{class:'spin','aria-label':'Загрузка'});for(let i=0;i<8;i++)app(s,h('i',{style:{'--k':i}}));return s}
