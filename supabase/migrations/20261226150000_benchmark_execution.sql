-- Phase 3. Dry run: BEGIN; [file] ROLLBACK;
-- Check benchmark, organisation and edition counts before/after. Verify RLS,
-- empty run/attempt tables, service-only worker grants and one dispatch job.
-- Additive. No provider connections, spending approvals or prices seeded.
select set_config('bench.execution_before',jsonb_build_array(
 (select count(*) from public.benchmarks),(select count(*) from public.benchmark_editions),
 (select count(*) from public.benchmark_organisations))::text,true);

-- Staff certify GBP upper bounds against the customer's provider agreement.
-- One call per attempt, <= 1024 output tokens and at most one hosted search.
create table public.benchmark_rates(
 client_id text references public.clients(id) on delete cascade,
 model_id uuid references public.ai_models(id) on delete cascade,
 input_pence integer not null check(input_pence between 1 and 100000000),
 output_pence integer not null check(output_pence between 1 and 100000000),
 max_input integer not null check(max_input between 1024 and 10000000),
 search_pence integer check(search_pence between 1 and 100000),
 verified_by uuid not null default auth.uid(),
 expires_at timestamptz not null default now()+interval '30 days',
 primary key(client_id,model_id)
);
create table public.benchmark_runs(
 id uuid primary key default gen_random_uuid(),
 edition_id uuid not null unique references public.benchmark_editions(id),
 client_id text not null references public.clients(id),
 frozen jsonb not null,
 state text not null default 'running' check(state in ('running','paused','budget','reconcile','cancelling','cancelled','review','failed')),
 cap bigint not null check(cap between 1 and 100000000),
 spent bigint not null default 0 check(spent>=0),
 held bigint not null default 0 check(held>=0),
 approved_by uuid not null default auth.uid(),
 created_at timestamptz not null default now()
);
create index benchmark_run_queue on public.benchmark_runs(state,created_at);
create table public.benchmark_tasks(
 id uuid primary key default gen_random_uuid(),
 run_id uuid not null references public.benchmark_runs(id),
 subject uuid not null, position integer not null, dependencies integer[] not null,
 state text not null default 'ready' check(state in ('ready','leased','done','failed','blocked','uncertain','cancelled')),
 tries integer not null default 0, eligible timestamptz not null default now(),
 result jsonb, reason text,
 unique(run_id,subject,position)
);
create index benchmark_task_queue on public.benchmark_tasks(run_id,state,eligible);
create table public.benchmark_attempts(
 id uuid primary key default gen_random_uuid(), task_id uuid not null references public.benchmark_tasks(id),
 num integer not null, reserved bigint not null check(reserved>0), charged bigint check(charged>=0),
 state text not null check(state in ('reserved','dispatched','uncertain','settled')),
 expires timestamptz not null, receipt jsonb, created_at timestamptz default now(), unique(task_id,num)
);
create index benchmark_expiry on public.benchmark_attempts(expires) where state in ('reserved','dispatched');
create table public.benchmark_run_events(
 id uuid primary key default gen_random_uuid(), run_id uuid not null references public.benchmark_runs(id),
 actor uuid default auth.uid(), event text not null, details jsonb, at_time timestamptz default clock_timestamp()
);
create table public.benchmark_dispatch_keys(token uuid primary key default gen_random_uuid(),expires timestamptz default now()+interval '70 seconds');
do $$ declare t text; begin
 foreach t in array array['benchmark_rates','benchmark_runs','benchmark_tasks','benchmark_attempts','benchmark_run_events','benchmark_dispatch_keys'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;

create function public.benchmark_routes(customer text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
  'id',m.id,'provider',m.provider,'model',m.model_id,'integration',i.id,'currency','GBP',
  'input',r.input_pence,'output',r.output_pence,'context',r.max_input,
  'search',case when i.provider='anthropic' then r.search_pence end,
  'maximum',ceil((r.input_pence::numeric*r.max_input+1024::numeric*r.output_pence)/1000000)
 ) order by m.provider,m.model_id),'[]') from public.integrations i
 join public.integration_credentials c on c.integration_id=i.id
 join public.ai_models m on m.provider=i.provider and m.status='active'
 left join public.benchmark_rates r on r.client_id=i.client_id and r.model_id=m.id and r.expires_at>now()
 where i.client_id=customer and i.status='connected' and i.integration_type='ai'
 and i.provider in ('openai','gemini','anthropic')
$$;
revoke all on function public.benchmark_routes(text) from public,anon,authenticated;

create function public.benchmark_quote(customer text, eid uuid, params jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 ed public.benchmark_editions; plan jsonb; method public.benchmark_definitions;
 subjects jsonb; steps jsonb:='[]'; step jsonb; skill public.benchmark_definitions;
 routes jsonb:=public.benchmark_routes(customer); route jsonb; search boolean; bound bigint; total bigint:=0;
begin
 select e.* into ed from public.benchmark_editions e join public.benchmarks b on e.benchmark_id=b.id
 where e.id=eid and b.client_id=customer for update of e;
 if not found then raise exception 'Edition unavailable'; end if;
 select inputs into plan from public.benchmark_method_previews where edition_id=eid for update;
 if plan is null or plan is distinct from params->'preview' or ed.revision<>(plan->>'revision')::int
 then raise exception 'Validate the current edition again'; end if;
 select * into strict method from public.benchmark_definitions where id=(plan->>'method')::uuid and client_id=customer and published and kind='method';
 select jsonb_agg(to_jsonb(o) order by o.id) into subjects from public.benchmark_organisations o
 where o.benchmark_id=ed.benchmark_id and not(o.id=any(ed.excluded));
 if subjects is null or (select jsonb_agg(jsonb_build_object('id',x->'id','revision',x->'revision') order by x->>'id')
  from jsonb_array_elements(subjects) x) is distinct from plan->'members' then raise exception 'Population changed. Revalidate.'; end if;
 for step in select value from jsonb_array_elements(method.body->'steps') loop
  select * into strict skill from public.benchmark_definitions where id=(step->>'skill')::uuid and client_id=customer and published and kind='skill';
  search:=skill.body->'tools' ? 'search';
  if not search and not (skill.body->'tools' ? 'model') then raise exception 'A structured assessment needs a model or hosted search. Revise the skill.'; end if;
  select x into route from jsonb_array_elements(routes) x where x->>'id'=params->>(case when search then 'search' else 'model' end);
  if route->>'maximum' is null or (search and route->>'search' is null) then raise exception 'Choose a connected, priced route for each step'; end if;
  bound:=(route->>'maximum')::bigint+case when search then (route->>'search')::bigint else 0 end;
  if bound>(skill.body->>'cost')::int then raise exception 'Verified maximum (% pence) exceeds skill cap for %',bound,skill.name; end if;
  steps:=steps||jsonb_build_array(jsonb_build_object('step',step,'skill',skill.body,'version',skill.version,'route',route,'maximum',bound));
  total:=total+bound*(1+(skill.body->>'retries')::int);
 end loop;
 return jsonb_build_object('preview',plan,'edition',to_jsonb(ed),'subjects',subjects,'steps',steps,'maximum',total*jsonb_array_length(subjects));
end $$;
revoke all on function public.benchmark_quote(text,uuid,jsonb) from public,anon,authenticated;

-- Call only while holding the run row lock. Propagate permanent failures through
-- the acyclic graph and close even if the last worker never returned.
create function public.benchmark_finish(rid uuid) returns void language plpgsql security definer set search_path='' as $$
declare r public.benchmark_runs; begin
 select * into strict r from public.benchmark_runs where id=rid for update;
 if r.state in ('cancelled','review','failed') then return; end if;
 if r.state='cancelling' then
  update public.benchmark_tasks set state='cancelled' where run_id=rid and state='ready';
 else
  loop
   update public.benchmark_tasks t set state='blocked',reason='Dependency failed'
    where t.run_id=rid and t.state='ready' and exists(select 1 from public.benchmark_tasks d where
      d.run_id=rid and d.subject=t.subject and d.position=any(t.dependencies) and d.state in ('failed','blocked'));
   exit when not found;
  end loop;
 end if;
 if exists(select 1 from public.benchmark_tasks where run_id=rid and state='uncertain') or r.spent>r.cap then
  if r.state<>'cancelling' then update public.benchmark_runs set state='reconcile' where id=rid; end if;
  if r.held>0 or (r.spent>r.cap and r.state<>'cancelling') then return; end if;
 end if;
 if not exists(select 1 from public.benchmark_tasks where run_id=rid and state in ('ready','leased','uncertain')) then
  update public.benchmark_runs set state=case when r.state='cancelling' then 'cancelled'
    when not exists(select 1 from public.benchmark_tasks where run_id=rid) or exists(
     select 1 from public.benchmark_tasks where run_id=rid and state in ('failed','blocked')) then 'failed' else 'review' end where id=rid;
 end if;
end $$;
revoke all on function public.benchmark_finish(uuid) from public,anon,authenticated;

create function public.benchmark_settle(aid uuid, outcome text, amount bigint, payload jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare r public.benchmark_runs; a public.benchmark_attempts; t public.benchmark_tasks; retries int;
begin
 select x.* into strict r from public.benchmark_runs x join public.benchmark_tasks y on y.run_id=x.id
 join public.benchmark_attempts z on z.task_id=y.id where z.id=aid for update of x;
 select * into strict a from public.benchmark_attempts where id=aid for update;
 select * into strict t from public.benchmark_tasks where id=a.task_id;
 if a.state='settled' then return; end if;
 if outcome is null or (outcome='done' and a.state='reserved') then raise exception 'Invalid attempt state';end if;
 if a.num<>t.tries or t.state not in ('leased','uncertain') then raise exception 'Stale attempt'; end if;
 if outcome='unknown' then
  update public.benchmark_attempts set state='uncertain' where id=aid;
  update public.benchmark_tasks set state='uncertain',reason='Check provider receipt' where id=t.id;
 else
  if amount is null or amount<0 or outcome not in ('done','retry','failed','release') then raise exception 'Invalid receipt'; end if;
  retries:=(r.frozen->'steps'->(t.position-1)->'skill'->>'retries')::int;
  update public.benchmark_attempts set state='settled',charged=amount,receipt=payload-'result' where id=aid;
  update public.benchmark_runs set held=held-a.reserved,spent=spent+amount,
    state=case when amount>a.reserved and state<>'cancelling' then 'reconcile' else state end where id=r.id;
  update public.benchmark_tasks set
   state=case when outcome='done' then 'done' when r.state='cancelling' then 'cancelled'
    when (outcome='release' and tries<retries+3) or (outcome='retry' and tries<=retries) then 'ready' else 'failed' end,
   reason=payload->>'reason',result=payload->'result',eligible=now()+interval '15 seconds'*least(tries,4)
   where id=t.id;
 end if;
 perform public.benchmark_finish(r.id);
end $$;
revoke all on function public.benchmark_settle(uuid,text,bigint,jsonb) from public,anon,authenticated;

create function public.benchmark_execution(p_client text,p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 eid uuid:=(p_data->>'edition')::uuid; r public.benchmark_runs; q jsonb;
 amount bigint:=(p_data->>'amount')::bigint; aid uuid:=(p_data->>'attempt')::uuid;
 details jsonb;
begin
 -- Same active customer, feature switch and management checks as population editing.
 if auth.uid() is null or not exists(select 1 from public.benchmark_editions e join public.benchmarks b on b.id=e.benchmark_id
   join public.clients c on c.id=b.client_id join public.feature_flag_overrides f on f.client_id=c.id
   where e.id=eid and c.id=p_client and c.is_active and f.flag_key='benchmarks' and f.enabled and
    (public.is_admin() or exists(select 1 from public.contacts u where u.client_id=c.id and u.user_id=auth.uid()
       and (u.is_primary or u.role in ('owner','manager'))))) then raise exception 'Manager access required' using errcode='42501'; end if;
 if p_action='rate' then
  if not coalesce(public.is_admin(),false) or not exists(select 1 from jsonb_array_elements(public.benchmark_routes(p_client)) x
    where x->>'id'=p_data->>'model') then raise exception 'Staff verification required'; end if;
  insert into public.benchmark_rates(client_id,model_id,input_pence,output_pence,max_input,search_pence)
   values(p_client,(p_data->>'model')::uuid,(p_data->>'input')::int,(p_data->>'output')::int,
     (p_data->>'context')::int,(p_data->>'searchCost')::int)
   on conflict(client_id,model_id) do update set input_pence=excluded.input_pence,output_pence=excluded.output_pence,
     max_input=excluded.max_input,search_pence=excluded.search_pence,verified_by=auth.uid(),expires_at=excluded.expires_at;
  return '{}'::jsonb;
 end if;
 if p_action='quote' then
  q:=public.benchmark_quote(p_client,eid,p_data);
  return jsonb_build_object('maximum',q->'maximum','fingerprint',md5(q::text),'steps',
    (select jsonb_agg(jsonb_build_object('model',x->'route'->'model','maximum',x->'maximum','retries',x->'skill'->'retries',
       'timeout',x->'skill'->'timeout','search',x->'skill'->'tools' ? 'search') order by n)
     from jsonb_array_elements(q->'steps') with ordinality t(x,n)));
 end if;
 if p_action='start' then
  perform 1 from public.benchmark_editions where id=eid for update;
 end if;
 select * into r from public.benchmark_runs where edition_id=eid and client_id=p_client for update;
 if p_action='status' then
  return jsonb_build_object('routes',public.benchmark_routes(p_client),'staff',public.is_admin(),'run',case when r.id is not null then (to_jsonb(r)-'frozen')||jsonb_build_object('population',jsonb_array_length(r.frozen->'subjects'),'version',r.frozen#>'{preview,version}','revision',r.frozen#>'{preview,revision}') end,
   'counts',(select jsonb_object_agg(state,n) from (select state,count(*) n from public.benchmark_tasks where run_id=r.id group by state) s),
   'issues',coalesce((select jsonb_agg(s) from (select t.position,t.reason,t.state,a.id,a.reserved from public.benchmark_tasks t
     join public.benchmark_attempts a on a.task_id=t.id and a.num=t.tries where t.run_id=r.id and t.state in ('failed','uncertain')
     order by (t.state='uncertain') desc,t.position limit 20) s),'[]'));
 elsif p_action='start' then
  if r.id is not null then return jsonb_build_object('id',r.id); end if;
  q:=public.benchmark_quote(p_client,eid,p_data);
  if md5(q::text) is distinct from p_data->>'fingerprint' then raise exception 'Quote changed. Preview again.'; end if;
  insert into public.benchmark_runs(client_id,edition_id,frozen,cap) values(p_client,eid,q,amount) returning * into r;
  insert into public.benchmark_tasks(run_id,subject,position,dependencies)
   select r.id,(o->>'id')::uuid,n,array(select jsonb_array_elements_text(x->'step'->'depends')::int)
   from jsonb_array_elements(q->'subjects') o cross join jsonb_array_elements(q->'steps') with ordinality s(x,n);
 elsif r.id is null or r.id is distinct from (p_data->>'run')::uuid or r.state in ('cancelled','review','failed') then
  raise exception 'Run unavailable';
 elsif p_action='pause' and r.state='running' then
  update public.benchmark_runs set state='paused' where id=r.id;
 elsif p_action='resume' and r.state in ('paused','budget','reconcile') and r.spent<=r.cap
   and not exists(select 1 from public.benchmark_tasks where run_id=r.id and state='uncertain') then
  update public.benchmark_runs set state='running' where id=r.id;
 elsif p_action='cancel' then
  update public.benchmark_runs set state='cancelling' where id=r.id;
 elsif p_action='increase' and amount>r.cap and p_data->>'previous'=r.cap::text then
  if not (coalesce(public.is_admin(),false) or exists(select 1 from public.contacts where client_id=p_client and user_id=auth.uid() and role='owner'))
   then raise exception 'Budget increases require an owner or platform admin'; end if;
  update public.benchmark_runs set cap=amount where id=r.id;
 elsif p_action='reconcile' and coalesce(public.is_admin(),false) and amount>=0 and length(btrim(p_data->>'reference')) between 1 and 100
   and exists(select 1 from public.benchmark_attempts a join public.benchmark_tasks t on t.id=a.task_id
    where a.id=aid and t.run_id=r.id and a.state='uncertain') then
  perform public.benchmark_settle(aid,case when amount=0 then 'retry' else 'failed' end,amount,
    jsonb_build_object('reason','Manually reconciled','reference',p_data->>'reference'));
 else raise exception 'Action unavailable for this run'; end if;
 insert into public.benchmark_run_events(run_id,event,details) values(r.id,p_action,
   jsonb_build_object('amount',amount,'previous',p_data->'previous','attempt',aid));
 perform public.benchmark_finish(r.id);
 return jsonb_build_object('id',r.id);
end $$;
revoke all on function public.benchmark_execution(text,text,jsonb) from public,anon;
grant execute on function public.benchmark_execution(text,text,jsonb) to authenticated;

create function public.benchmark_frozen_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.benchmark_runs where edition_id=old.id) then raise exception 'Frozen edition. Create a new edition to make changes.'; end if;
 return new;
end $$;
revoke all on function public.benchmark_frozen_guard() from public,anon,authenticated;
create trigger benchmark_frozen before update on public.benchmark_editions for each row execute function public.benchmark_frozen_guard();

create function public.benchmark_preview_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.benchmark_runs where edition_id=new.edition_id) then raise exception 'This edition is frozen'; end if;
 return new;
end $$;
revoke all on function public.benchmark_preview_guard() from public,anon,authenticated;
create trigger benchmark_preview_frozen before insert or update on public.benchmark_method_previews for each row execute function public.benchmark_preview_guard();

create function public.benchmark_worker(op text,data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r public.benchmark_runs; t public.benchmark_tasks; a public.benchmark_attempts;
 step jsonb; route jsonb; subject_data jsonb; bound bigint; aid uuid:=(data->>'attempt')::uuid;
begin
 if op='settle' then
  perform public.benchmark_settle(aid,data->>'outcome',(data->>'amount')::bigint,data);
  return '{}'::jsonb;
 elsif op='dispatch' then
  select b.* into strict r from public.benchmark_runs b join public.benchmark_tasks x on x.run_id=b.id
    join public.benchmark_attempts y on y.task_id=x.id where y.id=aid for update of b;
  select * into strict a from public.benchmark_attempts where id=aid for update;
  if a.state<>'reserved' or a.expires<=now() then return 'false'; end if;
  select * into strict t from public.benchmark_tasks where id=a.task_id;
  route:=r.frozen->'steps'->(t.position-1)->'route';
  if r.state<>'running' or not(public.benchmark_routes(r.client_id) @> jsonb_build_array(route))
     or not exists(select 1 from public.clients c join public.feature_flag_overrides f on c.id=f.client_id
        where c.id=r.client_id and c.is_active and f.flag_key='benchmarks' and f.enabled)
  then
   update public.benchmark_runs set state='paused' where id=r.id and state='running';
   perform public.benchmark_settle(aid,'release',0,'{"reason":"Dispatch paused"}'); return 'false';
  end if;
  update public.benchmark_attempts set state='dispatched' where id=aid;
  return 'true';
 elsif op is distinct from 'claim' then raise exception 'Unknown worker command'; end if;
 delete from public.benchmark_dispatch_keys where token=(data->>'token')::uuid and expires>now();
 if not found then raise exception 'Invalid dispatch' using errcode='42501'; end if;
 for r in select * from public.benchmark_runs where state='running' order by created_at for update skip locked loop
  select x.* into t from public.benchmark_tasks x where x.run_id=r.id and x.state='ready' and x.eligible<=now()
    and not exists(select 1 from public.benchmark_tasks d where d.run_id=r.id and d.subject=x.subject
     and d.position=any(x.dependencies) and d.state<>'done')
   order by x.position,x.eligible,x.id limit 1 for update;
  if not found then perform public.benchmark_finish(r.id); continue; end if;
  step:=r.frozen->'steps'->(t.position-1); route:=step->'route'; bound:=(step->>'maximum')::bigint;
  if r.held+r.spent+bound>r.cap then
   if r.held=0 then update public.benchmark_runs set state='budget' where id=r.id; end if;
   continue;
  end if;
  update public.benchmark_runs set held=held+bound where id=r.id;
  update public.benchmark_tasks set state='leased',tries=tries+1,reason=null where id=t.id;
  insert into public.benchmark_attempts(task_id,num,reserved,state,expires)
    values(t.id,t.tries+1,bound,'reserved',now()+interval '90 seconds') returning * into a;
  select x into strict subject_data from jsonb_array_elements(r.frozen->'subjects') x where x->>'id'=t.subject::text;
  return jsonb_build_object('attempt',a.id,'client',r.client_id,'run',r.id,'task',t.id,'spec',step,
    'subject',subject_data,'prior',coalesce((select jsonb_agg(d.result->'fields' order by d.position) from public.benchmark_tasks d
      where d.run_id=r.id and d.subject=t.subject and d.position=any(t.dependencies)),'[]'));
 end loop;
 return 'null'::jsonb;
end $$;
revoke all on function public.benchmark_worker(text,jsonb) from public,anon,authenticated;
grant execute on function public.benchmark_worker(text,jsonb) to service_role;

create function public.benchmark_sweep() returns void language plpgsql security definer set search_path='' as $$
declare a record; rid uuid;
begin
 for a in select x.id,x.state from public.benchmark_attempts x join public.benchmark_tasks t on t.id=x.task_id
  join public.benchmark_runs r on r.id=t.run_id where x.state in ('reserved','dispatched') and x.expires<=now()
  order by r.id limit 100 for update of r skip locked loop
  perform public.benchmark_settle(a.id,case when a.state='reserved' then 'release' else 'unknown' end,0,'{"reason":"Lease expired"}');
 end loop;
 for rid in select id from public.benchmark_runs where state in ('running','cancelling') for update skip locked loop
  perform public.benchmark_finish(rid);
 end loop;
 delete from public.benchmark_dispatch_keys where expires<=now();
end $$;
revoke all on function public.benchmark_sweep() from public,anon,authenticated;

-- Hosted scheduler. Single-use dispatch tickets are consumed inside the claim transaction.
do $$ begin
 if current_setting('bench.execution_before')::jsonb<>jsonb_build_array(
 (select count(*) from public.benchmarks),(select count(*) from public.benchmark_editions),
 (select count(*) from public.benchmark_organisations)) or
 (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity and
 relname in ('benchmark_rates','benchmark_runs','benchmark_tasks','benchmark_attempts','benchmark_run_events','benchmark_dispatch_keys'))<>6
 or exists(select 1 from public.benchmark_runs) or exists(select 1 from public.benchmark_tasks)
 or exists(select 1 from public.benchmark_attempts)
 or has_function_privilege('authenticated','public.benchmark_worker(text,jsonb)','execute')
 or has_function_privilege('anon','public.benchmark_execution(text,text,jsonb)','execute')
 then raise exception 'Execution integrity check failed'; end if;
end $$;

-- Hosted cron start
create function public.benchmark_dispatch() returns void language plpgsql security definer set search_path='' as $$
declare base text; ticket uuid; jobs int;
begin
 perform public.benchmark_sweep();
 select count(*) into jobs from (select 1 from public.benchmark_tasks t join public.benchmark_runs r on r.id=t.run_id
  where t.state='ready' and t.eligible<=now() and r.state='running' and not exists(
   select 1 from public.benchmark_tasks d where d.run_id=t.run_id and d.subject=t.subject
     and d.position=any(t.dependencies) and d.state<>'done') limit 4) ready;
 if jobs=0 then return; end if;
 select rtrim(decrypted_secret,'/') into strict base from vault.decrypted_secrets where name='project_url';
 if base !~ '^https://[a-z0-9]+[.]supabase[.]co$' then raise exception 'Check project URL'; end if;
 for i in 1..jobs loop
  insert into public.benchmark_dispatch_keys default values returning token into ticket;
  perform net.http_post(url:=base||'/functions/v1/process_benchmark_tasks',
    headers:=jsonb_build_object('Content-Type','application/json','x-dispatch-ticket',ticket::text),
    body:='{}'::jsonb,timeout_milliseconds:=75000);
 end loop;
end $$;
revoke all on function public.benchmark_dispatch() from public,anon,authenticated;
do $$ begin
 if not exists(select 1 from vault.decrypted_secrets where name='project_url'
   and rtrim(decrypted_secret,'/') ~ '^https://[a-z0-9]+[.]supabase[.]co$')
 then raise exception 'Project URL not configured'; end if;
 if exists(select 1 from cron.job where jobname='benchmark-dispatch') then raise exception 'Dispatch exists'; end if;
end $$;
select cron.schedule('benchmark-dispatch','* * * * *','select public.benchmark_dispatch();');
do $$ begin
 if (select count(*) from cron.job where jobname='benchmark-dispatch' and active)<>1 then raise exception 'Dispatch inactive'; end if;
end $$;
