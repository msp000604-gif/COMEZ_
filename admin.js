import {english} from './study-language.js';
import {configured,esc,request,rpc,downloadCSV,today,validStudent} from './shared.js?v=4';
const app=document.querySelector('#app');let access='',rows=[],bank=[];
function error(e){document.querySelector('#status').className='error';document.querySelector('#status').textContent=e.message||e;}
const status='<p role="status" id="status" aria-live="polite"></p>';
function login(){app.innerHTML=`<section class="study card"><span class="eyebrow">Research team</span><h1>Welcome back.</h1><p>Manage participants, assign questionnaires and download responses.</p>${!configured?'<div class="banner">Connect Supabase in config.js before logging in.</div>':''}<form id="login"><label for="email">Administrator email</label><input id="email" name="email" type="email" autocomplete="username" required><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required><button class="wide" ${!configured?'disabled':''}>Log in →</button>${status}</form></section>`;
 document.querySelector('form').onsubmit=async e=>{e.preventDefault();e.submitter.disabled=true;try{const r=await request('/auth/v1/token?grant_type=password',{email:e.target.email.value,password:e.target.password.value});access=r.access_token;localStorage.setItem('comez_pass_staff',JSON.stringify({access,expires:Date.now()+r.expires_in*1000}));await load();}catch(e){error(e);document.querySelector('button').disabled=false}};}
async function api(action,payload={}){return rpc('comez_admin',{p_action:action,p_payload:payload},access)}
async function load(){[rows,bank]=await Promise.all([api('list'),api('questions')]);render()}
function render(){app.innerHTML=`<div class="meta"><div><span class="eyebrow">COMEZ / Research dashboard</span><h1>Research dashboard</h1><p>${rows.length} participants · ${rows.reduce((n,r)=>n+r.completed,0)} completed meal questionnaires</p></div><button class="secondary" id="logout">Log out</button></div>${status}<div class="admin-grid"><section class="card"><h2 id="participant-title">Set up participant</h2><p class="note" id="participant-note">Add a participant or select Edit to update their settings.</p><form id="participant"><label for="student">Student number</label><input id="student" name="student" placeholder="s0230539" pattern="[sS][0-9]{7}" maxlength="8" required><label for="count">Questions per meal</label><select id="count" name="count"><option value="3">Group A · 3 sliders</option><option value="4">Group B · 4 sliders</option><option value="6">Group C · 6 sliders</option><option value="12">Group D · 12 sliders</option></select><label for="start">Start date (Belgian time)</label><input id="start" name="start" type="date" value="${today()}" required><label for="offset">Rotatiestart (0 = standaard)</label><select id="offset" name="offset">${[0,1,2,3,4].map(i=>`<option value="${i}">Starting position ${i}</option>`).join('')}</select><button class="wide" id="participant-save">Save participant</button><button class="secondary wide" id="new-participant" type="button" hidden>New participant / cancel edits</button></form><div id="invite" aria-live="polite"></div></section><section class="card"><div class="meta"><h2>Participants</h2><button id="reload" class="secondary small">Refresh</button></div><div class="table-wrap"><table><thead><tr><th>Number</th><th>Group / questions</th><th>Start</th><th>Completed / collected</th><th>Action</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.student_number)}</td><td>${esc(r.instrument==='slider_v2'?({3:'A',4:'B',6:'C',12:'D'}[r.question_count])+' · '+r.question_count:'Legacy yes/no · '+r.question_count)}</td><td>${esc(r.start_date)}</td><td>${r.completed} / ${r.started}</td><td><div class="participant-actions"><button type="button" class="secondary edit" data-id="${esc(r.student_number)}" aria-pressed="false" aria-label="Edit deelnemer ${esc(r.student_number)}">Edit</button><button type="button" class="secondary delete-participant" data-id="${esc(r.student_number)}" aria-label="Participant ${esc(r.student_number)} verwijderen">Delete</button></div></td></tr>`).join('')||'<tr><td colspan="5">Add your first participant.</td></tr>'}</tbody></table></div><h3>From responses to insights</h3><p class="note">Each row contains one response, with the participant, group, study day, dimension, wording and timestamps. Slider rows include both endpoints and score_0_100. The instrument field identifies the questionnaire version.</p><button id="export">Download answers · CSV ↓</button><button id="export-days" class="secondary wide">Download days and duration · CSV ↓</button><p class="note">Open the CSV in Excel. Store exports privately. Log in again if your session expires.</p></section></div>${questionEditor()}${deleteDialog()}`;
 bindQuestionEditor();
 bindParticipantDelete();
 bindParticipantEditor();
 document.querySelector('#logout').onclick=()=>{access='';rows=[];localStorage.removeItem('comez_pass_staff');localStorage.removeItem('comez_kiosk');login()};document.querySelector('#reload').onclick=()=>load().catch(error);
 for(const [id,action,file] of [['export','export','COMEZ_antwoorden'],['export-days','days','COMEZ_dagregistraties']])document.querySelector('#'+id).onclick=async e=>{e.target.disabled=true;try{const data=await api(action);if(!data.length)throw new Error('There are no responses to export yet.');downloadCSV(data,file+'_'+today()+'.csv')}catch(e){error(e)}finally{e.target.disabled=false}};
}

const dimensions=['Temporeel','Cognitief','Fysiologisch','Sociaal','Omgeving','Affectief'];
function questionEditor(){const active=bank.filter(q=>q.active).length;return `<section class="card question-bank"><span class="eyebrow">Research questions</span><h2>Manage adjective pairs</h2><div class="banner">${active} / 12 active questions. ${active===12?'The question bank is ready.':'Activate exactly 12 questions before students start.'}</div><p>Students choose a position between two descriptions. Each collection saves a snapshot of its questions. Changes apply to future collections.</p><p class="note">Question order sets the rotation. Start with one question per dimension, followed by another round of six. Participants receive 3, 4, 6 or 12 sliders and an optional reflection.</p><div class="admin-grid"><form id="question-form"><input type="hidden" name="id"><label for="q-text">Question or introduction</label><input id="q-text" name="text" maxlength="300" value="Hoe ervoer je dit eetmoment?" required><label for="q-left">Left · 0%</label><input id="q-left" name="left" maxlength="80" placeholder="For example: rushed" required><label for="q-right">Right · 100%</label><input id="q-right" name="right" maxlength="80" placeholder="For example: relaxed" required><label for="q-dimension">Dimension</label><select id="q-dimension" name="dimension">${dimensions.map(d=>`<option value="${esc(d)}">${esc(english(d))}</option>`).join('')}</select><label for="q-order">Order</label><input id="q-order" name="order" type="number" min="1" max="999" value="${bank.length+1}" required><label class="inline"><input type="checkbox" name="active" checked><span>Active for new participants</span></label><div class="actions"><button>Save question →</button><button type="button" class="secondary" id="new-question">New question</button></div><p id="question-status" role="status" aria-live="polite"></p></form><div><div class="dimension-counts">${dimensions.map(d=>`<span class="pill">${esc(english(d))}: ${bank.filter(q=>q.active&&q.dimension===d).length}</span>`).join('')}</div><div class="table-wrap"><table><thead><tr><th>Order</th><th>Adjectives · dimension</th><th>Status</th><th></th></tr></thead><tbody>${[...bank].sort((a,b)=>a.sort_order-b.sort_order||a.id.localeCompare(b.id)).map(q=>`<tr><td>${q.sort_order}</td><td>${esc(english(q.left_label))} ↔ ${esc(english(q.right_label))}<br><small>${esc(english(q.dimension))}</small></td><td>${q.active?'Active':'Inactive'}</td><td><button class="secondary edit-question" data-id="${esc(q.id)}">Edit</button></td></tr>`).join('')||'<tr><td colspan="4">Add your first adjective pair.</td></tr>'}</tbody></table></div><p class="note">Deactivate a question to exclude it from future meals. Existing assignments and responses are kept. The example pairs are exploratory measures.</p></div></div></section>`;}
function bindQuestionEditor(){const f=document.querySelector('#question-form');document.querySelector('#new-question').onclick=()=>{f.reset();f.elements.id.value='';f.elements.order.value=bank.length+1;f.elements.left.focus();};document.querySelectorAll('.edit-question').forEach(b=>b.onclick=()=>{const q=bank.find(q=>q.id===b.dataset.id);for(const [field,value] of Object.entries({id:q.id,text:q.question_text,left:q.left_label,right:q.right_label,dimension:q.dimension,order:q.sort_order}))f.elements.namedItem(field).value=value;f.elements.active.checked=q.active;f.scrollIntoView({behavior:'smooth',block:'center'});});f.onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;const values=Object.fromEntries(new FormData(f));try{await api('save_question',{...values,order:Number(values.order),active:f.elements.active.checked});await load();document.querySelector('#question-status').textContent='Question saved. You can add another.';document.querySelector('#question-form').scrollIntoView({block:'center'});}catch(e){const status=document.querySelector('#question-status');status.className='error';status.textContent=e.message;b.disabled=false;}};}

function deleteDialog(){return `<dialog id="delete-dialog" class="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-description"><form id="delete-form"><h2 id="delete-title">Delete participant?</h2><p>You are deleting <code id="delete-student"></code>.</p><p id="delete-description">This permanently deletes the research profile, meal passes, collections and answers. The charm will be unlinked and blocked. The login remains in Supabase Auth.</p><p class="note">Download an export first if you need the answers.</p><label for="delete-confirmation">Enter the student number again to confirm.</label><input id="delete-confirmation" name="confirmation" type="text" pattern="[sS][0-9]{7}" maxlength="8" autocomplete="off" autocapitalize="none" spellcheck="false" required><p id="delete-status" class="error" role="alert" tabindex="-1" hidden></p><div class="actions"><button id="delete-cancel" type="button" class="secondary">Cancel</button><button id="delete-submit" type="submit" class="danger" disabled>Delete permanently</button></div></form></dialog>`;}

function participantGroupOptions(legacy=false){
 const groups=legacy?[[3,'Legacy A · 3 yes/no questions'],[6,'Legacy B · 6 yes/no questions']]:[[3,'Group A · 3 sliders'],[4,'Group B · 4 sliders'],[6,'Group C · 6 sliders'],[12,'Group D · 12 sliders']];
 return groups.map(([value,label])=>`<option value="${value}">${label}</option>`).join('');
}

function bindParticipantEditor(){
 const form=document.querySelector('#participant');
 const field=name=>form.elements.namedItem(name);
 const title=document.querySelector('#participant-title');
 const note=document.querySelector('#participant-note');
 const save=document.querySelector('#participant-save');
 const reset=document.querySelector('#new-participant');
 function resetEditor(){
  form.reset();delete form.dataset.editing;
  field('student').readOnly=false;field('start').disabled=false;
  field('count').innerHTML=participantGroupOptions();
  field('start').value=today();field('offset').value='0';
  title.textContent='Set up participant';
  note.textContent='Add a participant or select Edit to update their settings.';
  save.textContent='Save participant';reset.hidden=true;
  document.querySelectorAll('.edit').forEach(b=>b.setAttribute('aria-pressed','false'));
 }
 reset.onclick=()=>{resetEditor();field('student').focus();};
 document.querySelectorAll('.edit').forEach(button=>button.onclick=()=>{
  const participant=rows.find(r=>r.student_number===button.dataset.id);
  if(!participant){error(new Error('Refresh the participant list and select again.'));return;}
  const started=Number(participant.started??participant.completed)>0;
  const legacy=started&&participant.instrument==='yesno_v1';
  form.dataset.editing=participant.student_number;
  field('student').value=participant.student_number;field('student').readOnly=true;
  field('count').innerHTML=participantGroupOptions(legacy);
  field('count').value=String(participant.question_count);
  field('start').value=participant.start_date;field('start').disabled=started;
  field('offset').value=String(participant.rotation_offset);
  title.textContent='Edit participant';
  note.textContent=`Editing ${participant.student_number}. ${started?'Group and rotation changes apply to future collections. Existing records keep their assigned questions and start date.':'You can edit the group, start date and rotation.'}${legacy?' This participant uses the legacy yes/no questions.':''}`;
  save.textContent='Save changes';reset.hidden=false;
  document.querySelectorAll('.edit').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  form.scrollIntoView({behavior:'smooth',block:'center'});field('count').focus({preventScroll:true});
 });
 form.onsubmit=async e=>{
  e.preventDefault();const button=e.submitter;button.disabled=true;
  try{
   const student=field('student').value.trim().toLowerCase();
   if(!validStudent(student))throw new Error('Invalid student number.');
   if(form.dataset.editing&&student!==form.dataset.editing)throw new Error('Cancel editing to add a different student number.');
   const result=await api('upsert',{student,count:Number(field('count').value),start:field('start').value,offset:Number(field('offset').value)});
   await load();
   const box=document.querySelector('#invite');box.className='banner';
   if(result.code){
    box.innerHTML=`<strong>Participant created.</strong><p>Share these details privately. Students choose their own password.</p><p>${esc(student)}<br><code>${esc(result.code)}</code></p><p class="note">Study link: ${esc(new URL('index.html',location.href).href)}</p>`;
   }else{
    box.textContent=`Settings for ${student} saved. ${result.started?'The new group and rotation apply from the next study day. ':''}The student registers with their NFC link and chooses a password.`;
   }
   box.tabIndex=-1;box.focus();
  }catch(e){error(e);button.disabled=false;}
 };
}

function bindParticipantDelete(){
 const dialog=document.querySelector('#delete-dialog');
 const form=document.querySelector('#delete-form');
 const input=document.querySelector('#delete-confirmation');
 const confirm=document.querySelector('#delete-submit');
 const cancel=document.querySelector('#delete-cancel');
 const message=document.querySelector('#delete-status');
 let student='',busy=false;
 const update=()=>{confirm.disabled=busy||input.value.trim().toLowerCase()!==student;};
 document.querySelectorAll('.delete-participant').forEach(button=>button.onclick=()=>{
  student=button.dataset.id;
  document.querySelector('#delete-student').textContent=student;
  form.reset();message.hidden=true;message.textContent='';busy=false;
  dialog.removeAttribute('aria-busy');cancel.disabled=false;
  confirm.textContent='Delete permanently';update();
  dialog.showModal();input.focus();
 });
 input.addEventListener('input',update);
 cancel.onclick=()=>{if(!busy)dialog.close();};
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 form.onsubmit=async e=>{
  e.preventDefault();
  if(busy||input.value.trim().toLowerCase()!==student)return;
  busy=true;update();cancel.disabled=true;message.hidden=true;
  dialog.setAttribute('aria-busy','true');confirm.textContent='Deleting…';
  try{
   await rpc('comez_delete_participant',{p_student:student,p_confirmation:input.value.trim()},access);
   dialog.close();rows=rows.filter(r=>r.student_number!==student);render();
   const notice=document.querySelector('#status');
   notice.className='banner';notice.textContent=`Participant ${student} and their responses have been deleted.`;
   notice.tabIndex=-1;notice.focus();
  }catch(e){
   let text=e.message||'Deletion failed.';
   if(/could not find.*comez_delete_participant|function.*comez_delete_participant.*does not exist/i.test(text))text='Apply the participant management update in Supabase and try again.';
   if(text.startsWith('Connection unavailable.'))text='No confirmation received. Close this window and refresh the list before trying again.';
   message.textContent=text;message.hidden=false;
   busy=false;dialog.removeAttribute('aria-busy');cancel.disabled=false;
   confirm.textContent='Delete permanently';update();message.focus();
  }
 };
}

login();
