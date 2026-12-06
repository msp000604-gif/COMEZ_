import {english} from './study-language.js';
export const cfg = globalThis.COMEZ_CONFIG || {};
export const configured = !!(cfg.supabaseUrl && cfg.supabasePublishableKey);
export const validStudent = s => /^s\d{7}$/.test(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Brussels',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export async function request(path, data, token, method='POST') {
 if(!configured) throw new Error('The database is not connected. Ask the research team to configure config.js.');
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),20000);
 try {
 const headers={'apikey':cfg.supabasePublishableKey,'Content-Type':'application/json'};
 if(token) headers.Authorization=`Bearer ${token}`;
 else if(cfg.supabasePublishableKey.startsWith('eyJ')) headers.Authorization=`Bearer ${cfg.supabasePublishableKey}`;
 const r=await fetch(cfg.supabaseUrl.replace(/\/$/,'')+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:controller.signal});
 const body=await r.json().catch(()=>({}));
 if(!r.ok) throw new Error(english(body.message||body.error_description)||'Something went wrong. Please try again.');
 return body;
 } catch(e) {if(e.name==='AbortError')throw new Error('Connection unavailable. Your answers are still on this screen. Try again.');throw e;} finally{clearTimeout(timer)}
}
export const rpc=(name,args,token)=>request('/rest/v1/rpc/'+name,args,token);
export function csv(rows) {
 if(!rows.length)return '';
 const cell=x=>{let s=typeof x==='object'&&x!==null?JSON.stringify(x):String(x??'');if(/^[=+@\-\t\r\n]/.test(s.trimStart()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const keys=Object.keys(rows[0]);
 return '\uFEFF'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(cell).join(';')).join('\r\n');
}
export function downloadCSV(rows,name){const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export const questions=[
 {id:'temporal',dimension:'Temporeel',text:'Did you have enough time to eat at ease?'},
 {id:'cognitive',dimension:'Cognitief',text:'Did you look at a screen during your meal?'},
 {id:'physiological',dimension:'Fysiologisch',text:'Did you feel comfortably full after eating?'},
 {id:'social',dimension:'Sociaal',text:'Did you share this meal with someone?'},
 {id:'environmental',dimension:'Omgeving',text:'Did you enjoy the place where you ate?'},
 {id:'affective',dimension:'Affectief',text:'Did you enjoy this eating moment?'}
];
export const rotation=[[0,1,3],[2,4,5],[0,4,5],[1,2,3],[0,2,4]];
export function chosenQuestions(count,day,offset=0){return count===6?questions:rotation[(day-1+offset)%5].map(i=>questions[i]);}
export const mealOptions=['Home cooked','Cooking kit','Ready-to-heat','Takeaway / delivery','Restaurant','Leftovers','Other','No evening meal'];
export const mascot=`<img class="art" src="comez-cartoons.png" alt="De zeven COMEZ-eetarchetypes" width="1336" height="1146" style="width:100%;max-width:450px;height:auto;object-fit:contain;display:block;margin:28px auto 0;">`;

