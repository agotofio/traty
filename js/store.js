import {CATS,MCC_MAP} from './cats.js';
export const K1='traty-v1',K2='traty-v2',WORK='work';
const DEF_TPL=[{id:'t1',desc:'Пиво',amount:8000,k:'cafe'},{id:'t2',desc:'Кофе',amount:6000,k:'cafe'},{id:'t3',desc:'Проезд',amount:1500,k:'trans'}];
export function blank(){return{v:2,token:'',acc:'',accs:[],tx:{},cat:{},meta:{},
 people:{[WORK]:{id:WORK,name:'Работа',work:true}},tpl:DEF_TPL.map(t=>({...t})),limits:{},warned:{},
 exT:true,demo:false,last:{},synced:0,syncedTo:0,inboxSince:0,migrated:0}}
export let S=blank();

const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
// Приводит любые данные (v1, v2, импорт) к схеме v2, ничего не теряя из tx/cat
export function migrate(o){
 const s=blank();if(!isObj(o))o={};
 for(const k of Object.keys(s)){const a=o[k],b=s[k];if(a===undefined)continue;
  if(Array.isArray(b)?Array.isArray(a):isObj(b)?isObj(a):typeof a===typeof b)s[k]=a}
 for(const [id,t] of Object.entries(s.tx)){
  if(!isObj(t)||typeof t.amount!=='number'||typeof t.time!=='number'){delete s.tx[id];continue}
  t.id=id;t.desc=String(t.desc??'');if(!['mono','cash','demo'].includes(t.src))t.src='cash';
  if(t.k&&!CATS[t.k])delete t.k}
 for(const [id,c] of Object.entries(s.cat))if(!CATS[c])delete s.cat[id];
 for(const [id,m] of Object.entries(s.meta))if(!isObj(m))delete s.meta[id];
 for(const [id,p] of Object.entries(s.people))if(!isObj(p)||!p.name)delete s.people[id];else p.id=id;
 if(!s.people[WORK])s.people[WORK]={id:WORK,name:'Работа',work:true};
 s.tpl=s.tpl.filter(t=>isObj(t)&&t.desc);
 if(!(o.v>=2)){s.v=2;s.inboxSince=Math.floor(Date.now()/1e3)-3*86400}
 return s}

export function load(){
 let o=null,from=0;
 try{o=JSON.parse(localStorage.getItem(K2)||'null')}catch(e){}
 if(!o){try{o=JSON.parse(localStorage.getItem(K1)||'null');if(o)from=1}catch(e){}}
 S=migrate(o);
 // ключ traty-v1 не трогаем: он остаётся резервной копией старой версии
 if(from){S.migrated=Date.now();save()}
 return from}
export function replace(o,keepToken=true){const tok=S.token,acc=S.acc,accs=S.accs,last=S.last;S=migrate(o);
 if(keepToken){S.token=tok;S.acc=S.acc||acc;S.accs=S.accs.length?S.accs:accs;S.last=last}save()}
export function reset(){S=blank();save()}
let onFail=()=>{};export const onSaveFail=f=>onFail=f;
export function save(){try{localStorage.setItem(K2,JSON.stringify(S))}catch(e){onFail(e)}}

/* ---- модель ---- */
const EMPTY=Object.freeze({});
export const meta=id=>S.meta[id]||EMPTY;
export function setMeta(id,patch){const m={...(S.meta[id]||{}),...patch};
 for(const k in m)if(m[k]===''||m[k]==null||(Array.isArray(m[k])&&!m[k].length))delete m[k];
 if(Object.keys(m).length)S.meta[id]=m;else delete S.meta[id]}
export function catOf(t){
 if(S.cat[t.id])return S.cat[t.id];if(t.k)return t.k;
 const d=(t.desc||'').toLowerCase();
 if(/^(на банку|з банки|переказ|перевод|з чорної|на чорну|на білу|з білої|поповнення)/.test(d)||d.includes('банку'))return 'transfer';
 return MCC_MAP[t.mcc]||'other'}
export const typeOf=t=>meta(t.id).type||'spend';
// Считается ли тратой (для статистики и лимитов)
export function isSpend(t){if(t.amount>=0||meta(t.id).virt)return false;const ty=typeOf(t);
 if(ty==='spend')return !(S.exT&&catOf(t)==='transfer');return ty==='gift'||ty==='salary'}
export const isIncome=t=>t.amount>0&&typeOf(t)==='spend'&&!(S.exT&&catOf(t)==='transfer');
export const monthBounds=(y,m)=>[Math.floor(new Date(y,m,1)/1e3),Math.floor(new Date(y,m+1,1)/1e3)];
export function monthTx(y,m){const [a,b]=monthBounds(y,m);return Object.values(S.tx).filter(t=>t.time>=a&&t.time<b).sort((x,z)=>z.time-x.time)}
export const allTx=()=>Object.values(S.tx).sort((x,z)=>z.time-x.time);

export function monthStats(y,m,uptoDay){
 const all=monthTx(y,m);let spent=0,inc=0,gift=0,salary=0,n=0;const byCat={},byTag={},byPerson={},byDow=Array(7).fill(0),byDay={};
 for(const t of all){const d=new Date(t.time*1e3);if(uptoDay&&d.getDate()>uptoDay)continue;
  if(isIncome(t))inc+=t.amount;
  if(!isSpend(t))continue;const v=-t.amount,mm=meta(t.id),k=catOf(t);n++;
  spent+=v;byCat[k]=(byCat[k]||0)+v;byDow[(d.getDay()+6)%7]+=v;byDay[d.getDate()]=(byDay[d.getDate()]||0)+v;
  for(const g of mm.tags||[])byTag[g]=(byTag[g]||0)+v;
  if(mm.person)byPerson[mm.person]=(byPerson[mm.person]||0)+v;
  if(mm.type==='gift')gift+=v;if(mm.type==='salary')salary+=v}
 return{all,spent,inc,gift,salary,n,byCat,byTag,byPerson,byDow,byDay}}

// Баланс по людям: >0 — мне должны, <0 — я должен
export function delta(t){const m=meta(t.id);if(!m.person)return 0;const ty=m.type||'spend';
 if(ty==='lend'||ty==='borrow'||ty==='repay')return -t.amount;if(ty==='salary')return t.amount;return 0}
export function balances(){const b={};for(const t of Object.values(S.tx)){const d=delta(t);if(d){const p=meta(t.id).person;b[p]=(b[p]||0)+d}}return b}
export const personTx=pid=>allTx().filter(t=>meta(t.id).person===pid);
export function personByName(name,create=true){const n=String(name).trim();if(!n)return '';
 const low=n.toLowerCase();const f=Object.values(S.people).find(p=>p.name.toLowerCase()===low);if(f)return f.id;
 if(!create)return '';const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);S.people[id]={id,name:n};return id}
export const pname=id=>S.people[id]?.name||'';
export const parseTags=s=>[...new Set([...String(s||'').matchAll(/#([\p{L}\p{N}_-]+)/gu)].map(m=>m[1].toLowerCase()))];
export function haystack(t){const m=meta(t.id);return [t.desc,m.note,(m.tags||[]).map(x=>'#'+x).join(' '),pname(m.person),CATS[catOf(t)].n].join(' ').toLowerCase()}
export function inbox(){return Object.values(S.tx).filter(t=>t.src!=='cash'&&t.time>=S.inboxSince&&!meta(t.id).seen).sort((a,b)=>b.time-a.time)}

export function recentDescs(){const seen=new Map();
 for(const t of allTx()){if(seen.size>=40)break;const d=t.desc.trim();if(!d||seen.has(d.toLowerCase()))continue;
  if(typeOf(t)!=='spend'||catOf(t)==='transfer')continue;seen.set(d.toLowerCase(),{desc:d,amount:-t.amount,k:catOf(t)})}
 return [...seen.values()]}
export function recentPeople(){const ids=[];for(const t of allTx()){const p=meta(t.id).person;if(p&&!ids.includes(p)&&S.people[p])ids.push(p)}
 for(const id in S.people)if(!ids.includes(id))ids.push(id);return ids}
export function allTags(){const c={};for(const m of Object.values(S.meta))for(const g of m.tags||[])c[g]=(c[g]||0)+1;return Object.keys(c).sort((a,b)=>c[b]-c[a])}

export function limitAlerts(){const n=new Date(),st=monthStats(n.getFullYear(),n.getMonth()),ym=n.getFullYear()+'-'+n.getMonth(),out=[];
 for(const [k,lim] of Object.entries(S.limits)){if(!(lim>0)||!CATS[k])continue;const v=st.byCat[k]||0,lvl=v>=lim?2:v>=lim*.8?1:0,key=ym+':'+k;
  if(lvl>(S.warned[key]||0))out.push({k,lvl,v,lim});S.warned[key]=Math.max(lvl,S.warned[key]||0)}
 return out}

export function removeTx(id){const snap={t:S.tx[id],m:S.meta[id],c:S.cat[id]};delete S.tx[id];delete S.meta[id];delete S.cat[id];save();return snap}
export function restoreTx(s){S.tx[s.t.id]=s.t;if(s.m)S.meta[s.t.id]=s.m;if(s.c)S.cat[s.t.id]=s.c;save()}
export const newId=()=>'c'+Date.now()+Math.random().toString(36).slice(2,5);
