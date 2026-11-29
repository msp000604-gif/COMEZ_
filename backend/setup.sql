-- Alleen in een NIEUW Supabase-project. Niet in de bestaande COMEZ-studie.
begin;
create schema pass_private;
revoke all on schema pass_private from public,anon,authenticated;
create table pass_private.admins(user_id uuid primary key references auth.users(id));
create table pass_private.participants(id uuid primary key default gen_random_uuid(),user_id uuid unique references auth.users(id),student_number text unique not null check(student_number~'^s[0-9]{7}$'),full_name text not null default '',campus text not null default '',question_count int not null default 6 check(question_count in(3,4,6,12)),rotation_offset int not null default 0 check(rotation_offset between 0 and 4),start_date date not null default current_date,created_at timestamptz default now());
create table pass_private.tags(id uuid primary key default gen_random_uuid(),participant_id uuid unique references pass_private.participants(id),active boolean not null default true,created_at timestamptz default now());
create table pass_private.passes(id uuid primary key default gen_random_uuid(),participant_id uuid not null references pass_private.participants(id),request_id uuid unique not null,price_cents int not null default 3000 check(price_cents=3000),total int not null default 6 check(total=6),remaining int not null default 6 check(remaining between 0 and 6),starts_at timestamptz not null default now(),expires_at timestamptz not null default now()+interval '1 month',payment_mode text not null default 'demo' check(payment_mode='demo'));
create table pass_private.questions(id text primary key default gen_random_uuid()::text,question_text text not null,dimension text not null,left_label text not null,right_label text not null,sort_order int not null,active boolean not null default true);
create table pass_private.redemptions(id uuid primary key default gen_random_uuid(),request_id uuid unique not null,participant_id uuid not null references pass_private.participants(id),pass_id uuid not null references pass_private.passes(id),tag_id uuid not null references pass_private.tags(id),staff_id uuid not null references auth.users(id),location text not null check(location in('Albert Heijn','Komida')),created_at timestamptz not null default now(),questions jsonb not null,question_count int not null,study_day int not null,started_at timestamptz,completed_at timestamptz);
create table pass_private.answers(redemption_id uuid not null references pass_private.redemptions(id),question_id text not null,dimension text not null,question_text text not null,left_label text,right_label text,answer text not null,score_0_100 int,updated_at timestamptz default now(),primary key(redemption_id,question_id));
create table pass_private.push_subscriptions(endpoint text primary key,user_id uuid not null references auth.users(id),subscription jsonb not null);
create table pass_private.push_jobs(redemption_id uuid primary key references pass_private.redemptions(id),status text not null default 'pending',created_at timestamptz default now(),attempted_at timestamptz);
-- Example items. Researchers must review these before the pilot.
insert into pass_private.questions(id,question_text,dimension,left_label,right_label,sort_order) values
('T1','Hoe ervaar je tijd tijdens het eetmoment?','Temporeel','Gehaast','Ongehaast',1),
('C1','Hoe was je aandacht tijdens deze maaltijd?','Cognitief','Afgeleid','Gefocust',2),
('F1','Hoe voelde je je na de maaltijd?','Fysiologisch','Hongerig','Verzadigd',3),
('S1','Hoe was het eetmoment op sociaal vlak?','Sociaal','Alleen','Met anderen',4),
('A1','Hoe voelde dit eetmoment?','Affectief','Emotioneel vlak','Emotioneel rijk',5),
('O1','Hoe ervaarde je de omgeving?','Omgeving','Benauwd','Ruimtelijk',6),
('T2','Hoe ervaar je je eettempo?','Temporeel','Buiten mijn controle','Op mijn eigen tempo',7),
('C2','Wat deed je tijdens het eten?','Cognitief','Multitasken','Singletasken',8),
('F2','Hoe voelde je je lichamelijk na het eten?','Fysiologisch','Zwaar','Licht',9),
('S2','Wat was je voorkeur tijdens het eten?','Sociaal','Liever alleen','Behoefte aan gezelschap',10),
('A2','Hoe werkte het eetmoment op je in?','Affectief','Stimulerend','Kalmerend',11),
('O2','Hoe was de sfeer rondom je?','Omgeving','Rustig','Levendig',12);
do $$declare t text;begin foreach t in array array['admins','participants','tags','passes','questions','redemptions','answers','push_subscriptions','push_jobs'] loop execute format('alter table pass_private.%I enable row level security',t);end loop;end$$;
revoke all on all tables in schema pass_private from public,anon,authenticated;
create function pass_private.pid() returns uuid language plpgsql security definer set search_path='' as $$declare p uuid;begin select id into p from pass_private.participants where user_id=auth.uid();if p is null then raise exception 'Meld je aan en voltooi je registratie.';end if;return p;end$$;
create function pass_private.require_admin() returns void language plpgsql security definer set search_path='' as $$begin if not exists(select 1 from pass_private.admins where user_id=auth.uid()) then raise exception 'Geen onderzoekerstoegang.';end if;end$$;
create function public.pass_register(p_student text,p_name text,p_campus text,p_tag uuid) returns boolean language plpgsql security definer set search_path='' as $$declare p uuid;t pass_private.tags;begin
 if auth.uid() is null then raise exception 'Log eerst in.';end if;
 if p_student is null or lower(trim(p_student))!~'^s[0-9]{7}$' or length(trim(coalesce(p_name,''))) not between 2 and 100 or length(trim(coalesce(p_campus,''))) not between 2 and 150 then raise exception 'Controleer studentennummer, naam en campus.';end if;
 select * into t from pass_private.tags where id=p_tag for update;
 if t.id is null or not t.active then raise exception 'Deze tag is niet geldig of niet actief.';end if;
 select id into p from pass_private.participants where user_id=auth.uid();
 if t.participant_id is not null and t.participant_id is distinct from p then raise exception 'Deze tag is al gekoppeld.';end if;
 if p is null then
  select id into p from pass_private.participants where student_number=lower(trim(p_student)) and user_id is null for update;
  if p is null then insert into pass_private.participants(user_id,student_number,full_name,campus) values(auth.uid(),lower(trim(p_student)),trim(p_name),trim(p_campus)) returning id into p;
  else update pass_private.participants set user_id=auth.uid(),full_name=trim(p_name),campus=trim(p_campus) where id=p;end if;
 end if;
 if exists(select 1 from pass_private.tags where participant_id=p and id<>p_tag) then raise exception 'Je account heeft al een tag. Vraag de onderzoeker om een vervanging.';end if;
 update pass_private.tags set participant_id=p where id=p_tag;return true;
end$$;
create function public.pass_dashboard() returns jsonb language plpgsql security definer set search_path='' as $$declare p pass_private.participants;begin
 select * into p from pass_private.participants where user_id=auth.uid();
 if p.id is null then if auth.uid() is null then raise exception 'Log eerst in.';end if;return jsonb_build_object('registration_required',true);end if;
 return jsonb_build_object('profile',to_jsonb(p)-'user_id','tag',(select jsonb_build_object('id',id,'active',active) from pass_private.tags where participant_id=p.id),'pass',(select to_jsonb(x) from pass_private.passes x where participant_id=p.id order by starts_at desc limit 1),'meals',coalesce((select jsonb_agg(to_jsonb(r)-'staff_id'-'request_id'-'tag_id'-'questions' order by r.created_at desc) from pass_private.redemptions r where participant_id=p.id),'[]'::jsonb));
end$$;
create function public.pass_demo_purchase(p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare pid uuid;v pass_private.passes;begin
 pid:=pass_private.pid();perform 1 from pass_private.participants where id=pid for update;
 if p_request is null then raise exception 'Ontbrekende transactiecode.';end if;
 select * into v from pass_private.passes where request_id=p_request;
 if v.id is not null then if v.participant_id<>pid then raise exception 'Ongeldige transactie.';end if;return to_jsonb(v);end if;
 if exists(select 1 from pass_private.passes where participant_id=pid and expires_at>now() and remaining>0) then raise exception 'Je hebt al een actieve maaltijdpas.';end if;
 if not exists(select 1 from pass_private.tags where participant_id=pid and active) then raise exception 'Koppel eerst een actieve NFC-tag.';end if;
 insert into pass_private.passes(participant_id,request_id) values(pid,p_request) returning * into v;return to_jsonb(v);
end$$;
create function public.pass_staff(p_action text,p_payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$declare t pass_private.tags;p pass_private.participants;v pass_private.passes;r pass_private.redemptions;qs jsonb;seq int;key uuid;loc text;begin
 perform pass_private.require_admin();
 if p_action='list' then return jsonb_build_object('tags',coalesce((select jsonb_agg(jsonb_build_object('id',tg.id,'active',tg.active,'student',pt.student_number,'name',pt.full_name) order by tg.created_at desc) from pass_private.tags tg left join pass_private.participants pt on pt.id=tg.participant_id),'[]'::jsonb));
 elsif p_action='new_tag' then insert into pass_private.tags default values returning * into t;return to_jsonb(t);
 elsif p_action='block' then update pass_private.tags set active=not active where id=(p_payload->>'tag')::uuid returning * into t;return to_jsonb(t);
 elsif p_action='unlink' then update pass_private.tags set participant_id=null,active=false where id=(p_payload->>'tag')::uuid returning * into t;return to_jsonb(t);
 elsif p_action in('lookup','redeem') then
  select * into t from pass_private.tags where id=(p_payload->>'tag')::uuid for update;
  if t.id is null or not t.active or t.participant_id is null then raise exception 'Tag niet gekoppeld of niet actief.';end if;
  select * into p from pass_private.participants where id=t.participant_id for update;
  select * into v from pass_private.passes where participant_id=p.id and expires_at>now() and remaining>0 order by starts_at desc limit 1 for update;
  if p_action='lookup' then return jsonb_build_object('student',p.student_number,'name',p.full_name,'pass',to_jsonb(v));end if;
  key:=(p_payload->>'request')::uuid;loc:=p_payload->>'location';
  if key is null or loc is null or loc not in('Albert Heijn','Komida') then raise exception 'Kies een geldige uitgiftelocatie.';end if;
  select * into r from pass_private.redemptions where request_id=key;
  if r.id is not null then if r.tag_id<>t.id or r.staff_id<>auth.uid() or r.location<>loc then raise exception 'Ongeldige uitgiftecode.';end if;return jsonb_build_object('id',r.id,'remaining',(select remaining from pass_private.passes where id=r.pass_id),'repeated',true);end if;
  if v.id is null then raise exception 'Geen geldige maaltijdpas of geen maaltijden over.';end if;
  if exists(select 1 from pass_private.redemptions where participant_id=p.id and created_at>now()-interval '30 seconds') then raise exception 'Net al een maaltijd uitgegeven. Controleer het saldo; wacht 30 seconden voor een tweede uitgifte.';end if;
  if (select count(*) from pass_private.questions where active)<>12 then raise exception 'De onderzoeker moet precies 12 vragen activeren.';end if;
  select count(*)+1 into seq from pass_private.redemptions where participant_id=p.id;
  select jsonb_agg(to_jsonb(q) order by q.sort_order,q.id) into qs from (select * from pass_private.questions where active order by sort_order,id) q;
  select jsonb_agg(x.item order by x.ord) into qs from jsonb_array_elements(qs) with ordinality x(item,ord) where mod(x.ord::int-1-((seq-1)*p.question_count+p.rotation_offset)%12+12,12)<p.question_count;
  insert into pass_private.redemptions(request_id,participant_id,pass_id,tag_id,staff_id,location,questions,question_count,study_day) values(key,p.id,v.id,t.id,auth.uid(),loc,qs,p.question_count,seq) returning * into r;
  update pass_private.passes set remaining=remaining-1 where id=v.id;
  insert into pass_private.push_jobs(redemption_id) values(r.id);
  return jsonb_build_object('id',r.id,'remaining',v.remaining-1,'repeated',false);
 end if;raise exception 'Onbekende actie.';
end$$;
create function public.pass_survey(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare r pass_private.redemptions;begin
 select * into r from pass_private.redemptions where id=p_id and participant_id=pass_private.pid();if r.id is null then raise exception 'Vragenlijst niet gevonden.';end if;
 update pass_private.redemptions set started_at=coalesce(started_at,now()) where id=r.id;
 return jsonb_build_object('meal',to_jsonb(r)-'staff_id'-'request_id'-'tag_id','answers',coalesce((select jsonb_object_agg(question_id,answer) from pass_private.answers where redemption_id=r.id),'{}'::jsonb));
end$$;
create function public.pass_save(p_id uuid,p_answers jsonb,p_finish boolean default false) returns boolean language plpgsql security definer set search_path='' as $$declare r pass_private.redemptions;k text;v text;q jsonb;begin
 select * into r from pass_private.redemptions where id=p_id and participant_id=pass_private.pid() for update;
 if r.id is null or r.completed_at is not null then raise exception 'Deze vragenlijst is niet open.';end if;
 if jsonb_typeof(p_answers) is distinct from 'object' then raise exception 'Ongeldige antwoorden.';end if;
 for k,v in select key,value from jsonb_each_text(p_answers) loop
  if v is null or length(v)>2000 or jsonb_typeof(p_answers->k)<>'string' then raise exception 'Ongeldig antwoord.';end if;
  select x into q from jsonb_array_elements(r.questions) x where x->>'id'=k;
  if q is not null then
   if v!~'^[0-9]{1,3}$' or v::int>100 then raise exception 'Kies een score van 0 tot 100.';end if;
   insert into pass_private.answers values(r.id,k,q->>'dimension',q->>'question_text',q->>'left_label',q->>'right_label',v,v::int,now()) on conflict(redemption_id,question_id) do update set answer=excluded.answer,score_0_100=excluded.score_0_100,updated_at=now();
  elsif k in('meal','reflection','setting','burden','preference') then
   if k='meal' and length(trim(v)) not between 1 and 500 then raise exception 'Beschrijf je maaltijd.';end if;
   if k='burden' and v not in('1','2','3','4','5') then raise exception 'Kies de invulmoeite.';end if;
   insert into pass_private.answers(redemption_id,question_id,dimension,question_text,answer) values(r.id,k,case when k in('burden','preference') then 'Evaluatie' else 'Context' end,case k when 'meal' then 'Wat heb je gegeten?' when 'setting' then 'Waar en met wie at je?' when 'reflection' then 'Wat had dit eetmoment aangenamer gemaakt?' when 'burden' then 'Hoeveel moeite kostte het invullen (1 weinig - 5 veel)?' else 'Wat kan beter aan de vragenlijst?' end,v) on conflict(redemption_id,question_id) do update set answer=excluded.answer,updated_at=now();
  else raise exception 'Onbekende vraag.';end if;
 end loop;
 if p_finish then
  if exists(select 1 from jsonb_array_elements(r.questions) x where not exists(select 1 from pass_private.answers a where a.redemption_id=r.id and a.question_id=x->>'id')) or not exists(select 1 from pass_private.answers where redemption_id=r.id and question_id='meal') then raise exception 'Beantwoord alle sliders en beschrijf je maaltijd.';end if;
  update pass_private.redemptions set completed_at=now() where id=r.id;
 end if;return true;
end$$;
-- Compatible researcher API, isolated from the original project.
create function public.comez_admin(p_action text,p_payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$declare result jsonb;s text;rec pass_private.participants;begin
 perform pass_private.require_admin();
 if p_action='list' then select coalesce(jsonb_agg(to_jsonb(x) order by student_number),'[]'::jsonb) into result from(select p.student_number,p.question_count,p.rotation_offset,p.start_date,'slider_v2'::text instrument,(select count(*) from pass_private.redemptions r where r.participant_id=p.id) started,(select count(*) from pass_private.redemptions r where r.participant_id=p.id and completed_at is not null) completed from pass_private.participants p)x;
 elsif p_action='questions' then select coalesce(jsonb_agg(to_jsonb(q) order by sort_order,id),'[]'::jsonb) into result from pass_private.questions q;
 elsif p_action='save_question' then
  if length(trim(coalesce(p_payload->>'text',''))) not between 1 and 300 or length(trim(coalesce(p_payload->>'left',''))) not between 1 and 80 or length(trim(coalesce(p_payload->>'right',''))) not between 1 and 80 or coalesce(p_payload->>'dimension','') not in('Temporeel','Cognitief','Fysiologisch','Sociaal','Omgeving','Affectief') or coalesce((p_payload->>'order')::int,0) not between 1 and 999 then raise exception 'Controleer de vraagvelden.';end if;
  insert into pass_private.questions(id,question_text,dimension,left_label,right_label,sort_order,active) values(coalesce(nullif(p_payload->>'id',''),gen_random_uuid()::text),p_payload->>'text',p_payload->>'dimension',p_payload->>'left',p_payload->>'right',(p_payload->>'order')::int,coalesce((p_payload->>'active')::boolean,false)) on conflict(id) do update set question_text=excluded.question_text,dimension=excluded.dimension,left_label=excluded.left_label,right_label=excluded.right_label,sort_order=excluded.sort_order,active=excluded.active;result:='{}';
 elsif p_action='upsert' then
  s:=lower(trim(p_payload->>'student'));select * into rec from pass_private.participants where student_number=s for update;
  if rec.id is null then insert into pass_private.participants(student_number,question_count,start_date,rotation_offset) values(s,(p_payload->>'count')::int,(p_payload->>'start')::date,(p_payload->>'offset')::int);
  else update pass_private.participants set question_count=(p_payload->>'count')::int,rotation_offset=(p_payload->>'offset')::int where id=rec.id;end if;
  result:=jsonb_build_object('updated',true,'started',rec.id is not null);
 elsif p_action='export' then select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from(select p.student_number,case r.question_count when 3 then 'A' when 4 then 'B' when 6 then 'C' else 'D' end study_group,r.question_count,r.study_day,r.id redemption_id,r.location,(r.created_at at time zone 'Europe/Brussels')::date meal_date,a.question_id,a.dimension,a.question_text,a.left_label,a.right_label,a.answer,a.score_0_100,a.updated_at,r.started_at,r.completed_at,(r.completed_at is not null) day_complete,'mealpass_v1'::text instrument from pass_private.answers a join pass_private.redemptions r on r.id=a.redemption_id join pass_private.participants p on p.id=r.participant_id order by p.student_number,r.study_day,a.question_id)x;
 elsif p_action='days' then select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from(select p.student_number,r.study_day,r.id redemption_id,r.location,r.created_at collected_at,r.started_at,r.completed_at,case when r.completed_at is not null then 'completed' when r.started_at is not null then 'started' else 'ready' end status,extract(epoch from r.completed_at-r.started_at) elapsed_seconds,r.questions assigned_questions from pass_private.redemptions r join pass_private.participants p on p.id=r.participant_id order by p.student_number,r.study_day)x;
 else raise exception 'Onbekende beheeractie.';end if;return result;
end$$;
create function public.comez_delete_participant(p_student text,p_confirmation text) returns boolean language plpgsql security definer set search_path='' as $$declare pid uuid;begin
 perform pass_private.require_admin();if p_student is distinct from lower(trim(p_confirmation)) then raise exception 'Bevestiging klopt niet.';end if;
 select id into pid from pass_private.participants where student_number=p_student for update;
 delete from pass_private.push_subscriptions where user_id=(select user_id from pass_private.participants where id=pid);
 delete from pass_private.push_jobs where redemption_id in(select id from pass_private.redemptions where participant_id=pid);
 delete from pass_private.answers where redemption_id in(select id from pass_private.redemptions where participant_id=pid);
 delete from pass_private.redemptions where participant_id=pid;delete from pass_private.passes where participant_id=pid;
 update pass_private.tags set participant_id=null,active=false where participant_id=pid;
 delete from pass_private.participants where id=pid;return true;
end$$;
create function public.pass_push_subscribe(p_subscription jsonb) returns boolean language plpgsql security definer set search_path='' as $$begin
 perform pass_private.pid();if length(p_subscription::text)>5000 or coalesce(p_subscription->>'endpoint','')!~'^https://' or p_subscription#>>'{keys,p256dh}' is null or p_subscription#>>'{keys,auth}' is null then raise exception 'Ongeldige meldingsregistratie.';end if;
 insert into pass_private.push_subscriptions values(p_subscription->>'endpoint',auth.uid(),p_subscription) on conflict(endpoint) do update set user_id=excluded.user_id,subscription=excluded.subscription;return true;
end$$;
-- Service-only outbox. Edge Function checks researcher auth before fetching a job.
create function public.pass_push_job(p_id uuid) returns jsonb language sql security definer set search_path='' as $$select jsonb_build_object('status',j.status,'subscriptions',coalesce((select jsonb_agg(s.subscription) from pass_private.push_subscriptions s where s.user_id=p.user_id),'[]'::jsonb)) from pass_private.push_jobs j join pass_private.redemptions r on r.id=j.redemption_id join pass_private.participants p on p.id=r.participant_id where j.redemption_id=p_id$$;
create function public.pass_push_result(p_id uuid,p_status text) returns void language sql security definer set search_path='' as $$update pass_private.push_jobs set status=p_status,attempted_at=now() where redemption_id=p_id$$;
revoke all on all functions in schema pass_private from public,anon,authenticated;
revoke all on function public.pass_register(text,text,text,uuid),public.pass_dashboard(),public.pass_demo_purchase(uuid),public.pass_staff(text,jsonb),public.pass_survey(uuid),public.pass_save(uuid,jsonb,boolean),public.comez_admin(text,jsonb),public.comez_delete_participant(text,text),public.pass_push_subscribe(jsonb),public.pass_push_job(uuid),public.pass_push_result(uuid,text) from public,anon,authenticated;
grant execute on function public.pass_register(text,text,text,uuid),public.pass_dashboard(),public.pass_demo_purchase(uuid),public.pass_staff(text,jsonb),public.pass_survey(uuid),public.pass_save(uuid,jsonb,boolean),public.comez_admin(text,jsonb),public.comez_delete_participant(text,text),public.pass_push_subscribe(jsonb) to authenticated;
grant execute on function public.pass_push_job(uuid),public.pass_push_result(uuid,text) to service_role;
commit;
