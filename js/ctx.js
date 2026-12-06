const n=new Date();
// Состояние интерфейса (не сохраняется)
export const V={y:n.getFullYear(),m:n.getMonth(),tab:'overview',q:'',seg:'all',cat:'',syncing:false,waitMsg:''};
// Связи между модулями, заполняются в app.js
export const hooks={refresh(){},sync(){},go(){},status(){return ''}};
export const isNowMonth=()=>{const d=new Date();return V.y===d.getFullYear()&&V.m===d.getMonth()};
