import {english} from './study-language.js';
import {routeCard,setupRoutes,partnerLogos} from './routes.js?v=3';
import {identityFields,consent,setupFields,readRegistration,linkArgs} from './registration.js';
import {cfg,configured,esc,request,rpc} from './shared.js';
import {uuid,usablePass,fmtDate} from './core.js';
const app=document.querySelector('#app'),url=new URL(location.href);
let firstName='';
let access='',expires=0,profile=null,tab='register',state=null;
let tag=url.searchParams.get('tag')||sessionStorage.getItem('comez_pending_tag')||'';
let openedMeal=false;
const mealLink=url.searchParams.get('meal');
if(tag&&uuid(tag))sessionStorage.setItem('comez_pending_tag',tag);else tag='';
// Only a researcher who explicitly enabled kiosk mode gets routed to issuing.
let staff=null;try{staff=JSON.parse(localStorage.getItem('comez_pass_staff')||'null')}catch{localStorage.removeItem('comez_pass_staff')}
if(!location.hash&&url.searchParams.has('tag')&&localStorage.getItem('comez_kiosk')==='on'&&staff?.expires>Date.now()) location.replace('merchant.html?tag='+encodeURIComponent(tag));
const api=(name,args={})=>{if(!access||Date.now()>=expires){access='';throw new Error('Your session expired. Please log in again.');}return rpc(name,args,access)};
const notice=(message,kind='notice')=>{let el=document.querySelector('#status');if(el){el.className=kind;el.textContent=message;el.focus?.();}};
const status='<p id="status" role="status" tabindex="-1" aria-live="polite"></p>';
const safe=fn=>async e=>{if(e)e.preventDefault();const b=e?.submitter||e?.currentTarget;if(b?.tagName==='BUTTON')b.disabled=true;try{await fn(e)}catch(err){notice(err.message,'notice error')}finally{if(b?.isConnected)b.disabled=false}};
function landing(){
 app.innerHTML = `
 <div class="hero landing-hero">
   <div class="hero-heading">
     ${partnerLogos}
     <h1>EVERY MEAL DESERVES A MOMENT.</h1>
   </div>
   <img class="hero-archetypes" src="comez-cartoons.png" alt="COMEZ Food Archetype characters" width="1336" height="1146" fetchpriority="high">
   <div class="hero-content">
     <section class="card hero-intro" aria-labelledby="hero-intro-title">
       <h2 id="hero-intro-title">COMEZ</h2>
       <div class="actions">
         <button id="start">${tag?'Link your charm':'Log in'}</button>
         <span class="pill">6 meals · €30</span>
       </div>
       <p class="project-descriptor">A citizen-science Product-Service System for better eating moments.</p>
       <p>Students living alone, University of Antwerp researchers, KOMIDA and Albert Heijn explore what makes everyday meals feel right. Your choices help shape future meals. With the demo pass you get six meal credits, a personal eating profile and a collectible Food Archetype coin after six completed eating moments.</p>
     </section>
     <p><strong>New here?</strong> Tap your COMEZ charm against your phone to register.</p>
     <details>
       <summary>My phone does not respond</summary>
       <p>Unlock your phone. On iPhone, hold the top edge near the charm. On Android, hold the back near it and check that NFC is enabled. Tap the notification. If it still does not open, ask the research team for your personal link.</p>
     </details>
     <p class="note">Prototype: payments and meal collections are simulated.</p>
   </div>
 </div>
 <section class="project-intro"><h2>WE EAT EVERY DAY,<br>BUT DO WE EXPERIENCE IT?</h2><a href="study.html">Explore the six dimensions →</a></section><section class="grid" style="margin-top:36px"><div class="card"><span class="eyebrow">At the collection point</span><h2>Collect a meal</h2><p>Hold the charm against the COMEZ reader at checkout. When staff confirm collection, one prepaid credit is redeemed.</p></div><div class="card"><span class="eyebrow">After your meal</span><h2>Reflect and collect</h2><p>Complete the short questionnaire after eating. After six eating moments, collect your Food Archetype coin from the research team.</p></div>${routeCard}</section>`;
 setupRoutes();
 document.querySelector('#start').onclick = () => {
  tab = tag ? 'register' : 'login';
  auth();
  document.querySelector('#auth input:not([disabled])')?.focus({preventScroll: true});
  window.scrollTo(0, 0);
 };
}
function auth(){app.innerHTML=`<section class="card auth"><span class="eyebrow">${tag?'Charm detected':'Your account'}</span><h1>${tab==='register'?'Join the table.':'Welcome back.'}</h1><p>${tab==='register'?'Create your account to link your personal charm.':'Log in to see your meal pass and questionnaires.'}</p><div class="tabs"><button data-tab="login" class="${tab==='login'?'':'off'}">Log in</button><button data-tab="register" class="${tab==='register'?'':'off'}">Register</button></div>${!configured?'<div class="notice">The research team must connect this site to Supabase before registration opens.</div>':''}<form id="auth">${tab==='register'?`${identityFields}`:''}<label>Email address<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" minlength="10" autocomplete="${tab==='register'?'new-password':'current-password'}" required></label>${tab==='register'?'<label>Confirm password<input name="repeat" type="password" autocomplete="new-password" required></label>':''}<label class="inline"><input id="show-password" type="checkbox"> Show password</label>${tab==='register'?consent:''}<button class="wide" ${!configured||(tab==='register'&&!tag)?'disabled':''}>${tab==='register'?'Create account':'Log in'}</button>${tab==='register'&&!tag?'<p class="notice">Tap your charm with your phone or open the personal charm link supplied by the research team.</p>':''}</form><button id="forgot" class="secondary wide">Forgot password?</button>${status}</section>`;
 const fields=document.querySelector('#auth').elements;
 document.querySelector('#show-password').onchange=e=>{for(const input of [fields.password,fields.repeat])if(input)input.type=e.target.checked?'text':'password';};
 if(fields.repeat){
   const check=()=>fields.repeat.setCustomValidity(fields.repeat.value && fields.password.value!==fields.repeat.value?'Your passwords differ. Enter the password again.':'');
   fields.password.addEventListener('input',check);fields.repeat.addEventListener('input',check);
 }
 if(tab==='register')setupFields(document.querySelector('#auth'));
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;auth()});
 document.querySelector('#forgot').onclick=safe(async()=>{const email=document.querySelector('[name=email]').value;if(!email)throw new Error('Enter your email address first.');await request('/auth/v1/recover?redirect_to='+encodeURIComponent(new URL('./',location.href).href),{email});notice('If this account exists, you will receive a password reset email.','notice success')});
 document.querySelector('#auth').onsubmit=safe(async e=>{const f=Object.fromEntries(new FormData(e.target));if(tab==='register'){const data=readRegistration(f,tag);
   const result=await request('/auth/v1/signup?redirect_to='+encodeURIComponent(returnUrl()),{email:f.email,password:f.password,data});
   if(result.access_token)throw new Error('Email confirmation is disabled. Please contact the research team.');
   waiting(f.email);return;}const r=await request('/auth/v1/token?grant_type=password',{email:f.email,password:f.password});access=r.access_token;expires=Date.now()+r.expires_in*1000;firstName=r.user?.user_metadata?.first_name?.trim()||'';await dashboard(r.user?.user_metadata);});
}
async function dashboard(metadata){state=await api('pass_dashboard');if(state.registration_required){const args=linkArgs(metadata);
 if(args){try{await api('pass_register',args);sessionStorage.removeItem('comez_pending_tag');await dashboard();notice('Your charm is linked. Welcome to COMEZ!','notice success');return;}catch(err){registration(metadata);notice(err.message,'notice error');return;}}
 return registration(metadata);}profile=state.profile;const p=state.pass,valid=usablePass(p),remaining=valid?p.remaining:0;const completed=p?state.meals.filter(m=>m.pass_id===p.id&&m.completed_at).length:0;const pending=state.meals.filter(m=>!m.completed_at);const nextAction=pending.length?'Questionnaire ready':valid?'Collect your meal':'Choose your meal pass';app.innerHTML=`<div class="row"><div><span class="eyebrow">Your COMEZ</span><h1>${firstName?'Hey, '+esc(firstName)+'!':'Welcome back!'}</h1></div><button class="secondary" id="logout">Log out</button></div><section class="card"><span class="eyebrow">Your next step</span><h2>${nextAction}</h2>${pending.length?`<p>Enjoy your meal from ${esc(pending[0].location)}.</p><button data-meal="${pending[0].id}">Open questionnaire</button>`:valid?'<a href="#route-profiel">Find your way to KOMIDA or Albert Heijn</a>':'<button id="choose-pass">View demo pass</button>'}</section>${firstName?'':`<form class="card name-form" id="first-name-form"><label>What should we call you?<input name="first" autocomplete="given-name" placeholder="First name" required maxlength="60"></label><button>Save first name</button></form>`}<div class="grid"><section class="card pass"><span class="eyebrow">Your monthly pass · demo</span><div class="balance">${remaining}<small> / 6 meal credits left</small></div>${p?`<p class="stamp-label">${completed} of 6 questionnaires completed</p><div class="stamps" aria-hidden="true">${Array.from({length:6},(_,i)=>`<span class="stamp ${i<completed?'filled':'used'}">${i<completed?'✓':''}</span>`).join('')}</div>`:''}<p>${p?`Valid until ${esc(fmtDate(p.expires_at))}${Date.parse(p.expires_at)<=Date.now()?' · Expired':''}`:'One month. Six eating moments. €30.'}</p>${!valid?'<button class="blue" id="buy">Choose your meal pass · 6 credits for €30</button>':'<p class="note">Tap your charm at the COMEZ reader to redeem one meal credit.</p>'}</section><section class="card">${status}<span class="eyebrow">Time to reflect</span><h2>${pending.length?'Your questionnaire is ready.':'You are all caught up.'}</h2><p>${pending.length?'Enjoy your meal first. Afterwards, tell us how it felt.':'Your next questionnaire appears here after collection.'}</p>${pending.length?`<button data-meal="${pending[0].id}">Open questionnaire</button>`:''}<button class="secondary wide" id="notify">Enable notifications</button><p class="note">On iPhone, add COMEZ to your Home Screen and open it there. Notifications are optional.</p></section></div><section class="card"><div class="row"><h2>Your eating moments</h2><button class="secondary" id="refresh">Refresh</button></div>${state.meals.map(m=>`<article class="meal row"><div><strong>${esc(m.location)}</strong><p class="note">${esc(fmtDate(m.created_at))} · ${m.completed_at?'Completed':'Questionnaire ready'}</p></div><button class="${m.completed_at?'secondary':''}" data-meal="${m.id}">${m.completed_at?'View answers':'Answer'}</button></article>`).join('')||'<p class="empty">You have not collected a meal yet.</p>'}</section><div id="route-profiel">${routeCard}</div><p class="note">${esc(profile.student_number)} · ${esc(profile.campus)} · NFC charm ${state.tag?.active?'linked':'inactive'}</p>`;
 setupRoutes();document.querySelector('#choose-pass')?.addEventListener('click',checkout);
 document.querySelector('#first-name-form')?.addEventListener('submit',safe(async e=>{
   const value=e.target.elements.first.value.trim();
   if(!value)throw new Error('Enter your first name.');
   await request('/auth/v1/user',{data:{first_name:value}},access,'PUT');
   firstName=value;await dashboard();notice('Your first name has been saved.','notice success');
 }));
 document.querySelector('#logout').onclick=()=>{access='';expires=0;profile=null;tab='login';auth()};document.querySelector('#refresh').onclick=safe(dashboard);document.querySelector('#buy')?.addEventListener('click',checkout);document.querySelector('#notify').onclick=safe(enablePush);document.querySelectorAll('[data-meal]').forEach(b=>b.onclick=safe(()=>survey(b.dataset.meal)));
 if(mealLink&&!openedMeal&&uuid(mealLink)){openedMeal=true;await survey(mealLink);}
}
function returnUrl(){return new URL('index.html',location.href).href;}
function waiting(email){
 app.innerHTML=`<section class="card auth"><span class="eyebrow">Registration requested</span><h1>Check your inbox.</h1><p>We sent a confirmation email to <strong>${esc(email)}</strong>. Open the email and tap the confirmation link to continue.</p><p>The link takes you back to COMEZ, links your scanned charm and opens your profile automatically.</p><p class="note">No email yet? Check your spam folder.</p><button id="resend" class="secondary">Request a new confirmation email</button>${status}</section>`;
 document.querySelector('#resend').onclick=safe(async()=>{await request('/auth/v1/resend?redirect_to='+encodeURIComponent(returnUrl()),{type:'signup',email});notice('Email requested. Open the latest confirmation link.','notice success');});
}
function registration(metadata={}){
 app.innerHTML=`<section class="card auth"><h1>Link your charm</h1><form id="reg">${identityFields}<label>Charm code<input name="tag" value="${esc(metadata?.registration_tag||tag)}" required></label>${consent}<button class="wide">Link charm to my account</button></form>${status}</section>`;
 const form=document.querySelector('#reg');setupFields(form);
 form.elements.first.value=metadata?.first_name||'';
 form.elements.surname.value=metadata?.last_name||'';
 form.elements.student.value=metadata?.student_number||'';
 if(metadata?.university){const e=form.elements;e.university.value=metadata.university;if(!e.university.value)e.university.value='other';e.university.onchange();if(e.university.value==='other')e.otherUniversity.value=metadata.university;e.campus.value=metadata.campus_name||'';if(!e.campus.value)e.campus.value='other';e.campus.onchange();if(e.campus.value==='other')e.otherCampus.value=metadata.campus_name||'';}
 form.onsubmit=safe(async e=>{const f=Object.fromEntries(new FormData(e.target));await api('pass_register',linkArgs(readRegistration(f,f.tag.trim())));sessionStorage.removeItem('comez_pending_tag');await dashboard();});
}
function checkout(){app.innerHTML=`<section class="card auth"><span class="eyebrow">Your new monthly pass</span><h1>Six eating moments</h1><div class="row"><h2>6 meal credits</h2><h2>€30</h2></div><p>Valid for one month from demo payment at the simulated Albert Heijn and KOMIDA collection points.</p><div class="notice"><strong>Demo payment</strong><br>No money is taken and no card details are needed. This is a simulated purchase.</div><p>One-time pass. Unused credits expire after one month.</p><button class="wide" id="pay">Pay €30 · simulation</button><button class="secondary wide" id="back">Back to profile</button>${status}</section>`;let id=sessionStorage.getItem('comez_purchase')||crypto.randomUUID();sessionStorage.setItem('comez_purchase',id);document.querySelector('#back').onclick=safe(dashboard);document.querySelector('#pay').onclick=safe(async()=>{await api('pass_demo_purchase',{p_request:id});sessionStorage.removeItem('comez_purchase');await dashboard();notice('Demo payment complete. Your six credits are ready.','notice success');});}
async function survey(id){const data=await api('pass_survey',{p_id:id}),m=data.meal,a=data.answers,done=!!m.completed_at;app.innerHTML=`<section class="card"><span class="eyebrow">Eating moment ${m.study_day} · ${esc(m.location)}</span><h1>How was your eating moment?</h1><p>Choose the position between each pair of words that fits your experience. You can also choose the middle.</p><form id="survey"><section class="step active" id="step1">${m.questions.map((q,i)=>`<div class="card"><label for="q${i}">${esc(english(q.question_text))}</label><input id="q${i}" type="range" min="0" max="100" step="${done?1:10}" value="${esc(a[q.id]??50)}" aria-valuetext="Choose a position" data-q="${esc(q.id)}" data-seen="${a[q.id]!==undefined?'yes':'no'}" aria-describedby="ends${i} feedback${i}"><div class="ends" id="ends${i}"><span>${esc(english(q.left_label))}</span><span>${esc(english(q.right_label))}</span></div><small id="feedback${i}" class="slider-feedback">Choose a position</small></div>`).join('')}<label>Anything else you would like to share about this eating moment? <span class="note">(optional)</span><textarea name="reflection" maxlength="2000">${esc(a.reflection||'')}</textarea></label><div class="actions">${!done?'<button type="submit">Save eating moment</button>':''}</div></section></form>${status}<button class="secondary wide" id="profile">Back to profile</button></section>`;
 const form=document.querySelector('#survey');const collect=()=>{const values=Object.fromEntries(new FormData(form));form.querySelectorAll('[data-q]').forEach(el=>{if(el.dataset.seen==='yes')values[el.dataset.q]=el.value});return values};
 form.querySelectorAll('[data-q]').forEach(slider=>{
   let previous=slider.value;
   function markAnswered(){
     slider.dataset.seen='yes';slider.removeAttribute('aria-invalid');slider.parentElement.querySelector('.slider-feedback').textContent='✓ Answered';
     slider.setAttribute('aria-valuetext',`Position ${Math.round(Number(slider.value)/10)+1} of 11`);
   }
   if(slider.dataset.seen==='yes')markAnswered();
   slider.addEventListener('input',()=>{
     markAnswered();
     if(slider.value!==previous){
       previous=slider.value;
       navigator.vibrate?.(12);
     }
   });
   slider.addEventListener('click',markAnswered);
   slider.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();markAnswered();}});
 });
 if(done)form.querySelectorAll('input,textarea,select').forEach(el=>el.disabled=true);
 form.onsubmit=safe(async()=>{if(done)return;const missing=form.querySelector('[data-seen="no"]');
 if(missing){missing.setAttribute('aria-invalid','true');missing.parentElement.querySelector('.slider-feedback').textContent='Choose a position here.';missing.focus();return;}
 await api('pass_save',{p_id:id,p_answers:collect(),p_finish:true});await dashboard();notice('Thank you! Your answers have been saved.','notice success');});document.querySelector('#profile').onclick=safe(dashboard);
}
async function enablePush(){if(!cfg.vapidPublicKey)throw new Error('Push notifications have not been set up. You can find your questionnaire in your profile.');if(!('serviceWorker'in navigator)||!('PushManager'in window))throw new Error('On iPhone, use the Home Screen app on iOS 16.4 or later.');const permission=await Notification.requestPermission();if(permission!=='granted')throw new Error('Notifications are disabled. Your questionnaire is available in your profile.');const reg=await navigator.serviceWorker.ready;const base64=cfg.vapidPublicKey.replace(/-/g,'+').replace(/_/g,'/');const key=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});await api('pass_push_subscribe',{p_subscription:sub.toJSON()});notice('Notifications enabled on this device.','notice success');}
// Student access token stays in memory only: reload / reopening requires a password.
let hidden=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hidden=Date.now();else if(access&&hidden&&Date.now()-hidden>300000){access='';tab='login';auth();notice('Log in again to open your profile.');}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
const fragment=new URLSearchParams(location.hash.slice(1));
if(fragment.get('type')==='recovery'&&fragment.get('access_token')){const recovery=fragment.get('access_token');history.replaceState(null,'',location.pathname+location.search);app.innerHTML=`<section class="card auth"><h1>New password</h1><form id="recover"><label>Password<input name="password" type="password" minlength="10" required autocomplete="new-password"></label><button class="wide">Save</button></form>${status}</section>`;document.querySelector('#recover').onsubmit=safe(async e=>{await request('/auth/v1/user',{password:e.target.password.value},recovery,'PUT');tab='login';auth();notice('Password updated. Log in again.','notice success')});}else if(fragment.get('access_token') && ['signup','magiclink',null].includes(fragment.get('type'))){
 const token=fragment.get('access_token');history.replaceState(null,'',location.pathname);
 app.innerHTML=`<section class="card auth"><h1>Completing registration</h1><p>Checking your confirmation and opening your meal pass.</p>${status}</section>`;
 try{
   const user=await request('/auth/v1/user',undefined,token,'GET');
   if(!user.email_confirmed_at)throw new Error('Confirm your email address first.');
   access=token;expires=Date.now()+Number(fragment.get('expires_in')||3600)*1000;
   firstName=user.user_metadata?.first_name?.trim()||'';await dashboard(user.user_metadata);
 }catch(err){tab='login';auth();notice(err.message,'notice error');}
}else if(fragment.has('error')||url.searchParams.has('error')){
 history.replaceState(null,'',location.pathname);tab='login';auth();
 notice('This confirmation link expired or was already used. If you have confirmed your email, log in. Otherwise request a new email below.','notice error');
 const button=document.createElement('button');button.textContent='Request a new confirmation email';button.className='secondary wide';document.querySelector('#status').after(button);
 button.onclick=safe(async()=>{const email=document.querySelector('[name=email]');if(!email.reportValidity())return;await request('/auth/v1/resend?redirect_to='+encodeURIComponent(returnUrl()),{type:'signup',email:email.value});waiting(email.value);});
}else{if(location.hash)history.replaceState(null,'',location.pathname+location.search);if(tag||mealLink){tab=tag?'register':'login';auth();}else landing();}
