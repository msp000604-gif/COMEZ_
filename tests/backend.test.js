import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
test('Isolated mealpass database: roles, ownership, atomic redemption, surveys, expiry and deletion',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;`);
 await db.exec(await readFile(new URL('../backend/setup.sql',import.meta.url),'utf8'));
 const staff='00000000-0000-4000-8000-000000000001',alice='00000000-0000-4000-8000-000000000002',bob='00000000-0000-4000-8000-000000000003';
 await db.exec(`insert into auth.users values('${staff}'),('${alice}'),('${bob}');insert into pass_private.admins values('${staff}');`);
 const q=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.v;
 const as=async id=>{await db.exec('reset role;set role authenticated;');await q("select set_config('test.uid',$1,false) v",[id]);};
 const st=(action,payload={})=>q('select public.pass_staff($1,$2::jsonb) v',[action,JSON.stringify(payload)]);
 const ad=(action,payload={})=>q('select public.comez_admin($1,$2::jsonb) v',[action,JSON.stringify(payload)]);
 const reg=(s,t)=>q('select public.pass_register($1,$2,$3,$4) v',[s,'Test student','UA',t]);
 const buy=id=>q('select public.pass_demo_purchase($1) v',[id]);
 const dashboard=()=>q('select public.pass_dashboard() v');
 await as(staff);const t1=(await st('new_tag')).id,t2=(await st('new_tag')).id;
 await as(alice);await assert.rejects(()=>st('list'),/onderzoekerstoegang/);await assert.rejects(()=>q('select * from pass_private.tags'),/permission denied/);
 await reg('s0230001',t1);await reg('s0230001',t1);assert.equal((await dashboard()).tag.id,t1);
 const payment=crypto.randomUUID();const pass=await buy(payment);assert.equal(pass.remaining,6);assert.equal((await buy(payment)).id,pass.id);await assert.rejects(()=>buy(crypto.randomUUID()),/actieve maaltijdpas/);
 await as(bob);await assert.rejects(()=>reg('s0230002',t1),/al gekoppeld/);await reg('s0230002',t2);assert.equal((await dashboard()).pass,null);await assert.rejects(()=>buy(payment),/Ongeldige transactie/);
 await as(staff);assert.equal((await st('lookup',{tag:t1})).pass.remaining,6);
 const key=crypto.randomUUID();const redeemed=await st('redeem',{tag:t1,request:key,location:'Komida'});assert.equal(redeemed.remaining,5);
 assert.equal((await st('redeem',{tag:t1,request:key,location:'Komida'})).remaining,5);
 await assert.rejects(()=>st('redeem',{tag:t1,request:crypto.randomUUID(),location:'Komida'}),/Net al/);
 await assert.rejects(()=>st('redeem',{tag:t1,request:crypto.randomUUID(),location:'Fake'}),/geldige/);
 const mealId=redeemed.id;
 await as(bob);await assert.rejects(()=>q('select public.pass_survey($1) v',[mealId]),/niet gevonden/);
 await assert.rejects(()=>q('select public.pass_save($1,$2,true) v',[mealId,'{}']),/niet open/);
 await as(alice);const survey=await q('select public.pass_survey($1) v',[mealId]);assert.equal(survey.meal.questions.length,6);
 const save=(a,finish=false)=>q('select public.pass_save($1,$2::jsonb,$3) v',[mealId,JSON.stringify(a),finish]);
 await assert.rejects(()=>save({meal:'pasta'},true),/alle sliders/);
 assert.equal(Object.keys((await q('select public.pass_survey($1) v',[mealId])).answers).length,0); // rolled back, atomic
 await assert.rejects(()=>save({[survey.meal.questions[0].id]:'101'}),/0 tot 100/);
 await assert.rejects(()=>save({unknown:'test'}),/Onbekende vraag/);
 const answers={meal:'Pasta',setting:'Thuis',reflection:'Meer tijd',...Object.fromEntries(survey.meal.questions.map(q=>[q.id,'50']))};
 await save(answers);await save({},true);await assert.rejects(()=>save(answers),/niet open/);
 await as(staff);assert.equal((await ad('export')).length,9);assert.equal((await ad('days')).length,1);
 await ad('upsert',{student:'s0230001',count:12,start:'2026-01-01',offset:0});
 await db.exec('reset role;update pass_private.redemptions set created_at=now()-interval \'1 minute\';');
 await as(staff);const second=await st('redeem',{tag:t1,request:crypto.randomUUID(),location:'Albert Heijn'});
 await as(alice);assert.equal((await q('select public.pass_survey($1) v',[second.id])).meal.questions.length,12);assert.equal((await q('select public.pass_survey($1) v',[mealId])).meal.questions.length,6);
 await as(staff);await st('block',{tag:t1});await assert.rejects(()=>st('lookup',{tag:t1}),/niet actief/);await st('block',{tag:t1});
 await db.exec("reset role;update pass_private.passes set expires_at=now()-interval '1 day';update pass_private.redemptions set created_at=now()-interval '1 minute';");
 await as(staff);await assert.rejects(()=>st('redeem',{tag:t1,request:crypto.randomUUID(),location:'Komida'}),/Geen geldige/);
 await as(alice);await buy(crypto.randomUUID());
 // Spend the new pass exactly six times, reject seventh and replay sixth safely at zero.
 await as(staff);let lastKey,last;for(let i=0;i<6;i++){await db.exec("reset role;update pass_private.redemptions set created_at=now()-interval '1 minute';");await as(staff);lastKey=crypto.randomUUID();last=await st('redeem',{tag:t1,request:lastKey,location:'Komida'});assert.equal(last.remaining,5-i);}
 assert.equal((await st('redeem',{tag:t1,request:lastKey,location:'Komida'})).remaining,0);
 await db.exec("reset role;update pass_private.redemptions set created_at=now()-interval '1 minute';");await as(staff);
 await assert.rejects(()=>st('redeem',{tag:t1,request:crypto.randomUUID(),location:'Komida'}),/Geen geldige/);
 await assert.rejects(()=>q('select public.pass_push_job($1) v',[last.id]),/permission denied/);
 await q('select public.comez_delete_participant($1,$2) v',['s0230001','s0230001']);assert.equal((await st('list')).tags.find(t=>t.id===t1).student,null);
 await db.exec('reset role;set role anon;');await assert.rejects(()=>dashboard(),/permission denied/);
 }finally{await db.close();}
});
