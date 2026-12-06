import {S,save,setMeta,personByName,WORK} from './store.js';
// Пример данных для первого запуска (src:'demo', удаляется при первой синхронизации)
export function demo(y,m){
 for(const id in S.tx)if(S.tx[id].src==='demo'){delete S.tx[id];delete S.meta[id]}
 const P=[['Сільпо',5411,[180,650]],['АТБ',5411,[90,420]],['Uklon',4121,[90,260]],['Bolt',4121,[80,220]],["McDonald's",5814,[150,330]],['Пузата Хата',5812,[160,290]],['Steam',5816,[150,900]],['Аптека АНЦ',5912,[80,600]],['Київстар',4814,[250,250]],['Rozetka',5732,[300,2400]],["Кав'ярня",5814,[60,140]],['Новус',5411,[200,800]],['OKKO',5541,[600,1200]]];
 const now=new Date(),cur=y===now.getFullYear()&&m===now.getMonth(),days=cur?now.getDate():new Date(y,m+1,0).getDate();
 let seed=m*31+y;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
 const mk=(i,day,desc,mcc,amount,h=12)=>{const id='d'+y+'_'+m+'_'+i;S.tx[id]={id,time:Math.floor(new Date(y,m,day,h,rnd()*60|0)/1e3),desc,mcc,amount,src:'demo'};return id};
 for(let i=0;i<Math.max(14,days*2.2|0);i++){const p=P[rnd()*P.length|0];mk(i,1+(rnd()*days|0),p[0],p[1],-Math.round((p[2][0]+rnd()*(p[2][1]-p[2][0]))*100),8+(rnd()*14|0))}
 S.tx[mk('s',1,'Оплата за сайт',4829,1500000)].k='other';
 const sasha=personByName('Саша'),olya=personByName('Оля');
 const a=mk('b1',Math.min(days,2),'Пивбар «Хмель»',5813,-42000,20);setMeta(a,{person:sasha,note:'Пятница с Сашей #пиво',tags:['пиво'],seen:true});
 const b=mk('b2',Math.min(days,3),'Переказ: Саша',4829,-50000,13);setMeta(b,{type:'lend',person:sasha,note:'До зарплаты',seen:true});
 const c=mk('b3',Math.min(days,4),'Квіти',5992,-35000,18);setMeta(c,{type:'gift',person:olya,note:'День рождения #подарок',tags:['подарок'],seen:true});
 const d=mk('b4',Math.min(days,5),'Столовая на работе',5812,-12000,13);setMeta(d,{type:'salary',person:WORK,seen:true});
 S.demo=true;save()}
