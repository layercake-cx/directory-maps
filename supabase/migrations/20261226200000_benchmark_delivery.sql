-- Dry run: BEGIN; [whole file] ROLLBACK. Compare cohort and report counts,
-- verify RLS, empty child tables (zero orphans) and restricted RPC access.
select set_config('bench.delivery_before',jsonb_build_array((select count(*) from public.benchmark_runs),
 (select count(*) from public.benchmark_report_versions))::text,true);

create table public.benchmark_individual_reports(
 id uuid primary key default gen_random_uuid(), run_id uuid not null references public.benchmark_runs,
 subject uuid not null, version int not null, body jsonb not null, inputs jsonb not null,
 author uuid not null default auth.uid(), created_at timestamptz not null default now(),
 approver uuid, approved_at timestamptz, archived_at timestamptz,
 unique(run_id,subject,version), check(approver<>author)
);
create table public.benchmark_access_grants(
 id uuid primary key default gen_random_uuid(), report_id uuid not null references public.benchmark_individual_reports,
 user_id uuid not null, verification text not null check(length(btrim(verification)) between 5 and 200),
 issuer uuid not null default auth.uid(), issued_at timestamptz not null default now(),
 expires_at timestamptz not null, revoked_at timestamptz
);
create index benchmark_recipient on public.benchmark_access_grants(user_id,report_id);
create table public.benchmark_later_assessments(
 run_id uuid primary key references public.benchmark_runs, baseline uuid not null references public.benchmark_approvals(report_id),
 subject uuid not null, unique(baseline,subject)
);
do $$ declare t text; begin
 foreach t in array array['benchmark_individual_reports','benchmark_access_grants','benchmark_later_assessments'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
end $$;

create function public.benchmark_delivery(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); rid uuid:=(p_data->>'run')::uuid; sid uuid:=(p_data->>'subject')::uuid;
 target uuid:=(p_data->>'report')::uuid; customer text:=p_data->>'client';
 r public.benchmark_runs; rep public.benchmark_individual_reports; ed public.benchmark_editions;
 base public.benchmark_report_versions; manager boolean; assigned boolean;
 result jsonb; obs jsonb; item jsonb; payload jsonb; entrant public.benchmark_organisations;
 cost bigint; newrun uuid; nextedition uuid; recipient uuid; expiry timestamptz;
begin
 perform set_config('response.headers','[{"Cache-Control":"private, no-store"}]',true);
 if actor is null then raise insufficient_privilege; end if;
 if p_action in ('mine','open','download') then
  -- UUID is only a selector. No listing, workspace or staff role implies access.
  select jsonb_agg(jsonb_build_object('id',i.id,'client',b.client_id,'name',i.body->'organisation',
   'edition',i.body->'edition','benchmark',i.body->'benchmark','version',i.version,'approved',i.approved_at)
   order by i.approved_at desc) into result
  from public.benchmark_individual_reports i join public.benchmark_runs b on b.id=i.run_id
  join public.clients c on c.id=b.client_id and c.is_active
  join public.feature_flag_overrides f on f.client_id=c.id and f.flag_key='benchmarks' and f.enabled
  where i.approved_at is not null and i.archived_at is null and (p_action='mine' or (i.id=target and c.id=customer))
   and exists(select 1 from public.benchmark_access_grants g where g.report_id=i.id and g.user_id=actor
     and g.revoked_at is null and g.expires_at>now());
  if p_action='mine' then return coalesce(result,'[]'); end if;
  if result is null then raise insufficient_privilege; end if;
  select * into strict rep from public.benchmark_individual_reports where id=target and archived_at is null;
  insert into public.benchmark_review_events(run_id,action,purpose,target) values(rep.run_id,p_action,'Participant report',target);
  return rep.body;
 end if;
 select b.* into r from public.benchmark_runs b join public.clients c on c.id=b.client_id and c.is_active
 join public.feature_flag_overrides f on f.client_id=c.id and f.flag_key='benchmarks' and f.enabled
 where b.id=rid and b.client_id=customer and b.state in ('review','failed') for update of b;
 if not found then raise insufficient_privilege; end if;
 select * into strict ed from public.benchmark_editions where id=r.edition_id;
 manager:=coalesce(public.is_admin(),false) or exists(select 1 from public.contacts c where c.client_id=customer
   and c.user_id=actor and (c.is_primary or c.role in ('owner','manager')));
 assigned:=exists(select 1 from public.benchmark_reviewers a join public.contacts c on c.user_id=a.user_id
   where c.client_id=customer and a.user_id=actor and a.run_id=rid);
 if p_action='manage' and manager then
  return jsonb_build_object('reports',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.body->'organisation',
   'version',i.version,'grants',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'user',g.user_id,'expires',g.expires_at))
   from public.benchmark_access_grants g where g.report_id=i.id and g.revoked_at is null and g.expires_at>now()),'[]'))
   order by i.approved_at desc) from public.benchmark_individual_reports i where i.run_id=rid and i.approved_at is not null and i.archived_at is null),'[]'),
   'entrants',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'name',o.name,'revision',o.revision,'website',o.website))
    from public.benchmark_organisations o where o.benchmark_id=ed.benchmark_id and o.directory_id is null
    and not exists(select 1 from jsonb_array_elements(r.frozen->'subjects') x where x->>'id'=o.id::text)
    and not exists(select 1 from public.benchmark_later_assessments l join public.benchmark_report_versions v on v.id=l.baseline
     where l.subject=o.id and v.run_id=rid)),'[]'),
   'cost',(r.frozen->>'maximum')::bigint/nullif(jsonb_array_length(r.frozen->'subjects'),0));
 end if;
 if p_action='later' and manager then
  select * into base from public.benchmark_report_versions where run_id=rid order by version desc limit 1;
  cost:=(r.frozen->>'maximum')::bigint/nullif(jsonb_array_length(r.frozen->'subjects'),0);
  if base.id is null or base.id is distinct from (p_data->>'baseline')::uuid or cost is null or cost is distinct from (p_data->>'cost')::bigint
    or not exists(select 1 from public.benchmark_approvals where report_id=base.id)
    or base.digest<>encode(sha256(convert_to(public.benchmark_report_payload(rid)::text,'UTF8')),'hex')
    or exists(select 1 from public.benchmark_later_assessments where run_id=rid)
    then raise exception 'Current approved edition and exact budget required'; end if;
  if exists(select 1 from jsonb_array_elements(r.frozen->'steps') s where not exists(
    select 1 from jsonb_array_elements(public.benchmark_routes(customer)) x where x=s->'route'))
    then raise exception 'Original provider or pricing unavailable'; end if;
  select * into entrant from public.benchmark_organisations o where o.id=sid and o.benchmark_id=ed.benchmark_id
   and o.directory_id is null and o.revision=(p_data->>'revision')::int for update;
  if not found or exists(select 1 from jsonb_array_elements(r.frozen->'subjects') x where x->>'id'=sid::text)
   then raise exception 'Select a new direct entrant'; end if;
  nextedition:=gen_random_uuid();
  insert into public.benchmark_editions(id,benchmark_id,name,excluded)
   values(nextedition,ed.benchmark_id,left(ed.name,60)||' · '||left(entrant.name,60)||' · '||left(nextedition::text,8),
    array(select id from public.benchmark_organisations where benchmark_id=ed.benchmark_id and id<>sid)) returning * into ed;
  payload:=jsonb_set(r.frozen,'{preview,members}',jsonb_build_array(jsonb_build_object('id',sid,'revision',entrant.revision)))
   ||jsonb_build_object('subjects',jsonb_build_array(to_jsonb(entrant)),'edition',to_jsonb(ed),'maximum',cost,'baseline',base.id);
  insert into public.benchmark_runs(client_id,edition_id,cap,frozen) values(customer,nextedition,cost,payload) returning id into newrun;
  insert into public.benchmark_later_assessments values(newrun,base.id,sid);
  insert into public.benchmark_tasks(run_id,subject,position,dependencies)
   select newrun,sid,n,array(select jsonb_array_elements_text(x->'step'->'depends')::int)
   from jsonb_array_elements(payload->'steps') with ordinality s(x,n);
  target:=newrun;result:=jsonb_build_object('edition',ed.name,'run',newrun);
 elsif p_action in ('grant','revoke','archive') and manager then
  select * into rep from public.benchmark_individual_reports where run_id=rid and id=target and approved_at is not null and archived_at is null;
  if not found then raise insufficient_privilege; end if;
  if p_action='grant' then
   if rep.inputs is distinct from (select jsonb_agg(to_jsonb(s) order by step_number)
      from public.benchmark_score_rows(rid) s where subject=rep.subject)
      or exists(select from public.benchmark_individual_reports i where i.run_id=rid and i.subject=rep.subject
       and i.version>rep.version and i.approved_at is not null)
     then raise exception 'Superseded report. Review and grant the current version.'; end if;
   recipient:=(p_data->>'user')::uuid; expiry:=(p_data->>'expires')::timestamptz;
   if expiry is null or expiry<=now() or not exists(select 1 from auth.users u where u.id=recipient
     and u.email_confirmed_at is not null and lower(u.email)=lower(btrim(p_data->>'email')))
     then raise exception 'Check confirmed account details and future expiry'; end if;
   if exists(select 1 from public.benchmark_access_grants where report_id=target and user_id=recipient and revoked_at is null and expires_at>now())
    then raise exception 'Already granted'; end if;
   insert into public.benchmark_access_grants(report_id,user_id,verification,expires_at) values(target,recipient,p_data->>'verification',expiry);
  elsif p_action='revoke' then
   update public.benchmark_access_grants set revoked_at=now() where id=(p_data->>'grant')::uuid and report_id=target and revoked_at is null;
   if not found then raise insufficient_privilege; end if;
  else
   update public.benchmark_individual_reports set archived_at=now() where id=target;
   update public.benchmark_access_grants set revoked_at=now() where report_id=target and revoked_at is null;
  end if;
 else
  if not assigned or p_action is null or p_action not in ('versions','compose','approve')
    or coalesce(p_data->>'purpose','') not in ('Evidence verification','Quality assurance','Correction review')
    then raise insufficient_privilege; end if;
  select x into item from jsonb_array_elements(r.frozen->'subjects') x where x->>'id'=sid::text;
  if not found then raise insufficient_privilege; end if;
  select jsonb_agg(to_jsonb(s) order by step_number) into obs from public.benchmark_score_rows(rid) s where subject=sid;
  if p_action='versions' then
   select jsonb_agg(jsonb_build_object('id',i.id,'body',i.body,'current',i.inputs=obs,'approved',i.approved_at,
    'archived',i.archived_at,'independent',i.author<>actor and actor<>r.approved_by) order by i.version desc) into result
   from public.benchmark_individual_reports i where i.run_id=rid and i.subject=sid;
   target:=sid;
   result:=jsonb_build_object('versions',coalesce(result,'[]'),'reference',
    (select jsonb_build_object('version',v.version,'edition',e.name,'groups',v.output->'groups')
     from public.benchmark_later_assessments l join public.benchmark_report_versions v on l.baseline=v.id
     join public.benchmark_runs br on br.id=v.run_id join public.benchmark_editions e on e.id=br.edition_id
     where l.run_id=rid));
  else
   if obs is null or jsonb_array_length(obs)<>jsonb_array_length(r.frozen->'steps') or exists(
    select 1 from jsonb_array_elements(obs) x where (x->>'issue')::boolean)
    then raise exception 'Resolve all findings first'; end if;
   select * into rep from public.benchmark_individual_reports where run_id=rid and subject=sid order by version desc limit 1;
   if p_action='compose' then
    if coalesce(length(btrim(p_data->>'recommendations')),0) not between 5 and 5000 then raise exception 'Recommendations required'; end if;
    select jsonb_build_object('organisation',item->'name','edition',ed.name,'benchmark',b.name,'version',coalesce(rep.version,0)+1,
      'assessed',r.created_at,'baseline',(select jsonb_build_object('edition',e.name,'version',v.version)
       from public.benchmark_later_assessments l join public.benchmark_report_versions v on l.baseline=v.id
       join public.benchmark_runs br on br.id=v.run_id join public.benchmark_editions e on e.id=br.edition_id
       where l.run_id=rid),'method',r.frozen#>'{preview,version}',
      'score',round(sum(s.effective*s.denominator)/nullif(sum(s.denominator),0),2),'observed',count(s.measured),'total',count(*),
      'recommendations',btrim(p_data->>'recommendations')) into payload
    from public.benchmark_score_rows(rid) s cross join public.benchmarks b where s.subject=sid and b.id=ed.benchmark_id group by b.name;
    if payload->>'score' is null then raise exception 'Insufficient evidence'; end if;
    insert into public.benchmark_individual_reports(run_id,subject,version,body,inputs)
     values(rid,sid,(payload->>'version')::int,payload,obs) returning id into target;
   else
    if rep.id is null or rep.id is distinct from target or rep.author=actor or r.approved_by=actor or rep.inputs<>obs
      or rep.approved_at is not null or rep.archived_at is not null then raise exception 'Independent review of a current draft required'; end if;
    update public.benchmark_individual_reports set approver=actor,approved_at=now() where id=target;
   end if;
  end if;
 end if;
 insert into public.benchmark_review_events(run_id,action,purpose,target)
 values(rid,'delivery_'||p_action,case when p_action in ('versions','compose','approve') then p_data->>'purpose' else 'Report administration' end,target);
 return coalesce(result,'{}');
end $$;
revoke all on function public.benchmark_delivery(text,jsonb) from public,anon;
grant execute on function public.benchmark_delivery(text,jsonb) to authenticated;
do $$ begin
 if current_setting('bench.delivery_before')<>jsonb_build_array((select count(*) from public.benchmark_runs),
 (select count(*) from public.benchmark_report_versions))::text or exists(select from public.benchmark_individual_reports)
 or exists(select from public.benchmark_access_grants) or exists(select from public.benchmark_later_assessments)
 or (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity and relname in
 ('benchmark_individual_reports','benchmark_access_grants','benchmark_later_assessments'))<>3
 or has_function_privilege('anon','public.benchmark_delivery(text,jsonb)','execute') then raise exception 'Delivery integrity check failed'; end if;
end $$;
