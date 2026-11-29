import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
const allow=Deno.env.get('APP_ORIGIN')||'';
const headers={'Access-Control-Allow-Origin':allow,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Content-Type':'application/json'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers});
 if(req.method!=='POST')return reply({message:'POST required'},405);
 try{
 const auth=req.headers.get('Authorization')||'';
 const url=Deno.env.get('SUPABASE_URL')!;
 const caller=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}}});
 const {data:{user},error}=await caller.auth.getUser();if(error||!user)return reply({message:'Log in als onderzoeker.'},401);
 const check=await caller.rpc('pass_staff',{p_action:'list',p_payload:{}});if(check.error)return reply({message:'Geen onderzoekerstoegang.'},403);
 const {redemption_id}=await req.json();if(!/^[0-9a-f-]{36}$/i.test(redemption_id||''))return reply({message:'Ongeldige uitgifte.'},400);
 const service=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 const {data:job,error:jobError}=await service.rpc('pass_push_job',{p_id:redemption_id});if(jobError||!job)return reply({message:'Uitgifte niet gevonden.'},404);
 if(job.status==='sent')return reply({sent:true,message:'Melding was al verzonden.'});
 if(!job.subscriptions.length)return reply({sent:false,message:'Student heeft nog geen apparaat voor push aangemeld.'});
 webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!,Deno.env.get('VAPID_PUBLIC_KEY')!,Deno.env.get('VAPID_PRIVATE_KEY')!);
 let sent=0;
 for(const sub of job.subscriptions){
  // Never send server requests to arbitrary endpoints supplied by a user.
  const endpoint=new URL(sub.endpoint);if(endpoint.protocol!=='https:'||endpoint.port||!['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(endpoint.hostname))continue;
  try{await webpush.sendNotification(sub,JSON.stringify({redemption_id}),{TTL:3600,timeout:10000});sent++;}catch{}
 }
 await service.rpc('pass_push_result',{p_id:redemption_id,p_status:sent?'sent':'failed'});
 return reply({sent:sent>0,message:sent?'Melding verzonden.':'Melding niet verzonden. Controleer pushinstellingen.'});
 }catch{return reply({message:'Push kon niet worden verstuurd. De uitgifte blijft geldig.'},500);}
});
