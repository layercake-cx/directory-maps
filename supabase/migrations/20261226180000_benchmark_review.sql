-- Dry run: BEGIN; [this file] ROLLBACK;
-- Verify unchanged run/task counts, empty new tables, RLS and private grants.
-- No source changes. The five-person disclosure floor is a staging assumption.
select set_config('bench.review_counts',jsonb_build_array(
 (select count(*) from public.benchmark_runs),(select count(*) from public.benchmark_tasks))::text,true);

create table public.benchmark_reviewers(
 run_id uuid references public.benchmark_runs(id), user_id uuid,
 assigned_by uuid not null default auth.uid(), primary key(run_id,user_id)
);
create table public.benchmark_review_events(
 id uuid primary key default gen_random_uuid(),run_id uuid not null references public.benchmark_runs(id),
 actor uuid not null default auth.uid(), action text not null, purpose text not null,
 target uuid, happened_at timestamptz not null default clock_timestamp()
);
create index benchmark_review_log on public.benchmark_review_events(run_id,happened_at);
create table public.benchmark_decisions(
 id uuid primary key default gen_random_uuid(),task_id uuid not null references public.benchmark_tasks(id),
 revision integer not null, reviewer uuid not null default auth.uid(), created_at timestamptz not null default clock_timestamp(),
 disposition text not null check(disposition in ('scored','missing','unresolved')),
 score numeric check(score between 0 and 100), rationale text not null check(length(btrim(rationale)) between 1 and 3000),
 confidence text not null check(confidence in ('high','medium','low','unknown')),
 links jsonb not null, unique(task_id,revision),
 check((score is not null)=(disposition='scored'))
);
create table public.benchmark_disclosure_rules(
 client_id text primary key references public.clients(id),minimum integer not null check(minimum between 3 and 10000)
);
create table public.benchmark_report_versions(
 id uuid primary key default gen_random_uuid(),run_id uuid not null references public.benchmark_runs(id),
 version integer not null, author uuid not null default auth.uid(), created_at timestamptz not null default clock_timestamp(),
 inputs jsonb not null, output jsonb not null, digest text not null, unique(run_id,version)
);
create table public.benchmark_approvals(
 report_id uuid primary key references public.benchmark_report_versions(id),
 digest text not null, reviewer uuid not null default auth.uid(), approved_at timestamptz not null default clock_timestamp()
);
do $$ declare tab text; begin
 foreach tab in array array['benchmark_reviewers','benchmark_review_events','benchmark_decisions','benchmark_disclosure_rules','benchmark_report_versions','benchmark_approvals'] loop
  execute format('alter table public.%I enable row level security',tab);
  execute format('revoke all on public.%I from public,anon,authenticated',tab);
 end loop;
end $$;

-- Each observation has one effective weight. Exclusion removes the weight,
-- zero retains it, and unresolved findings prevent release.
create function public.benchmark_score_rows(rid uuid)
returns table(subject uuid,step_number integer,task uuid,decision uuid,dimension text,weight numeric,
  measured numeric,effective numeric,denominator numeric,issue boolean)
language sql stable security definer set search_path='' as $$
 with observations as (
 select t.subject,t.position,t.id,d.id decision,r.frozen->'steps'->(t.position-1)->'step' step,
 d.disposition,d.score from public.benchmark_tasks t join public.benchmark_runs r on r.id=t.run_id
 left join lateral (select * from public.benchmark_decisions where task_id=t.id order by revision desc limit 1) d on true
 where t.run_id=rid
 )
 select subject,position,id,decision,step->>'dimension',(step->>'weight')::numeric,score,
 case when disposition='scored' then score when disposition='missing' and step->>'missing'='zero' then 0 end,
 case when disposition='scored' or (disposition='missing' and step->>'missing'='zero') then (step->>'weight')::numeric else 0 end,
 disposition is null or disposition='unresolved' or (disposition='missing' and step->>'missing'='review')
 from observations
$$;
revoke all on function public.benchmark_score_rows(uuid) from public,anon,authenticated;

create function public.benchmark_report_payload(rid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 with base as (
  select r.*,coalesce(p.minimum,5) k from public.benchmark_runs r
  left join public.benchmark_disclosure_rules p using(client_id) where r.id=rid
 ), scores as materialized (select * from public.benchmark_score_rows(rid)),
 subjects as (
  select o->>'id' id,
    array(select n from jsonb_array_elements(b.frozen#>'{edition,segments}') with ordinality x(seg,n)
     where exists(select 1 from jsonb_array_elements_text(case when seg->>'field'='labels' then o->'labels'
        else jsonb_build_array(o->>(seg->>'field')) end) v where lower(btrim(v))=lower(btrim(seg->>'value'))) order by n) memberships,
    s.points,s.coverage,s.n,s.issues
  from base b cross join lateral jsonb_array_elements(b.frozen->'subjects') o
  left join (select subject,sum(effective*denominator)/nullif(sum(denominator),0) points,
   count(measured) coverage,count(*) n,count(*) filter(where issue) issues from scores group by subject) s on s.subject=(o->>'id')::uuid
 ), cohorts as (
  select 0::bigint n,'Overall' label union all
  select n,seg->>'name' from base b cross join lateral jsonb_array_elements(b.frozen#>'{edition,segments}') with ordinality x(seg,n)
 ), cells as (
  -- If any nonempty intersection (including the complement) could isolate a small
  -- group, suppress all segment comparisons. Include scored vs unscored status.
  select memberships,points is null absent,count(*) size from subjects group by 1,2
 ), totals as (
  select c.n,c.label,count(s.id) size,count(s.points) eligible,round(avg(s.points),2) mean,
   sum(s.coverage) covered,sum(s.n) possible
  from cohorts c left join subjects s on c.n=0 or c.n=any(s.memberships) group by c.n,c.label
 ), safe as (
  select t.*,case when t.size<b.k or t.eligible<b.k then 'Insufficient scored organisations'
   when t.size-t.eligible between 1 and b.k-1 then 'Small unscored group'
   when t.n>0 and exists(select 1 from cells where size<b.k) then 'Overlapping or complementary group too small'
   when t.mean in (0,100) then 'Individual scores could be inferred' end reason from totals t cross join base b
 )
 select jsonb_build_object('inputs',jsonb_build_object('run',rid,'rule','weighted-100-v1','minimum',k,
   'method',frozen#>'{preview,method}','methodVersion',frozen#>'{preview,version}',
   'scores',coalesce((select jsonb_agg(to_jsonb(s) order by s.subject,s.step_number) from scores s),'[]')),
   'output',jsonb_build_object('audience','Workspace managers and assigned reviewers','minimum',k,
    'rule','weighted-100-v1','methodVersion',frozen#>'{preview,version}',
    'limitations','Equal weight per scored organisation. Missing observations follow the edition rules. Groups may overlap.',
    'groups',(select jsonb_agg(case when reason is not null then jsonb_build_object('label',label,'suppressed',reason)
     else jsonb_build_object('label',label,'count',size,'scored',eligible,'mean',mean,'observed',covered,'possible',possible)
     end order by n) from safe)),
   'issues',coalesce((select sum(coalesce(issues,0)+abs(jsonb_array_length(b.frozen->'steps')-coalesce(n,0))) from subjects),1))
 from base b
$$;
revoke all on function public.benchmark_report_payload(uuid) from public,anon,authenticated;

create function public.benchmark_review(p_client text,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); manager boolean; assigned boolean; rid uuid:=(p_data->>'run')::uuid;
 target uuid; subj uuid; task public.benchmark_tasks; r public.benchmark_runs; report public.benchmark_report_versions;
 purpose text:=btrim(p_data->>'purpose'); rev int; links jsonb; payload jsonb; current_digest text; history jsonb; answer jsonb;
begin
 if actor is null or not exists(select 1 from public.clients c join public.feature_flag_overrides f on c.id=f.client_id
   where c.id=p_client and c.is_active and f.flag_key='benchmarks' and f.enabled)
   then raise exception 'Workspace unavailable' using errcode='42501'; end if;
 manager:=coalesce(public.is_admin(),false) or exists(select 1 from public.contacts c where c.client_id=p_client
   and c.user_id=actor and (c.is_primary or c.role in ('owner','manager')));
 if p_action='inbox' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',m.name,'edition',e.name,'state',b.state) order by b.created_at desc)
    from public.benchmark_reviewers a join public.benchmark_runs b on b.id=a.run_id
    join public.benchmark_editions e on b.edition_id=e.id join public.benchmarks m on e.benchmark_id=m.id
    where b.client_id=p_client and a.user_id=actor and exists(select 1 from public.contacts c where c.client_id=p_client and c.user_id=actor)),'[]');
 end if;
 select * into r from public.benchmark_runs where id=rid and client_id=p_client and state in ('review','failed') for update;
 if not found then raise exception 'Review unavailable' using errcode='42501'; end if;
 assigned:=exists(select 1 from public.benchmark_reviewers a join public.contacts c on c.user_id=a.user_id
   where c.client_id=p_client and a.user_id=actor and a.run_id=rid);
 if not manager and not assigned then raise exception 'Assignment required' using errcode='42501'; end if;
 if p_action='assign' and manager then
  target:=(p_data->>'user')::uuid;
  if target=actor or not exists(select 1 from public.contacts where client_id=p_client and user_id=target)
    then raise exception 'Select another workspace user'; end if;
  if (p_data->>'enabled')::boolean then
    insert into public.benchmark_reviewers(run_id,user_id) values(rid,target) on conflict do nothing;
  else delete from public.benchmark_reviewers where run_id=rid and user_id=target; end if;
  insert into public.benchmark_review_events(run_id,action,purpose,target) values(rid,'assign','Reviewer access '||(p_data->>'enabled'),target);
  return '{}'::jsonb;
 end if;
 if p_action='team' and manager then
  return coalesce((select jsonb_agg(jsonb_build_object('id',c.user_id,'name',c.name,'enabled',a.user_id is not null) order by c.name)
   from public.contacts c left join public.benchmark_reviewers a on a.user_id=c.user_id and a.run_id=rid
   where c.client_id=p_client and c.user_id is not null and c.user_id<>actor),'[]');
 end if;
 if p_action in ('subjects','inspect','decide') and assigned then
  if coalesce(purpose,'') not in ('Evidence verification','Quality assurance','Correction review')
    then raise exception 'Choose an access purpose'; end if;
  subj:=(p_data->>'subject')::uuid;
  if p_action='subjects' then
   select jsonb_agg(jsonb_build_object('id',s->'id','name',s->'name') order by s->>'name') into answer
   from jsonb_array_elements(r.frozen->'subjects') s;
  elsif p_action='inspect' then
   select jsonb_build_object('rule','weighted-100-v1','methodVersion',r.frozen#>'{preview,version}',
    'score',round(sum(effective*denominator)/nullif(sum(denominator),0),2),
    'denominator',sum(denominator),'coverage',count(measured),'total',count(*),'issues',count(*) filter(where issue),
    'dimensions',(select jsonb_agg(to_jsonb(d) order by d.dimension) from
     (select dimension,round(sum(effective*denominator)/nullif(sum(denominator),0),2) score,sum(denominator) denominator
      from public.benchmark_score_rows(rid) where subject=subj group by dimension) d),
    'tasks',jsonb_agg(jsonb_build_object('id',t.id,'position',t.position,'state',t.state,'reason',t.reason,
      'result',t.result,'step',r.frozen->'steps'->(t.position-1)->'step','skillVersion',r.frozen->'steps'->(t.position-1)->'version',
      'calculation',to_jsonb(s),'decision',to_jsonb(d)) order by t.position))
    into answer from public.benchmark_score_rows(rid) s join public.benchmark_tasks t on t.id=s.task
    left join public.benchmark_decisions d on d.id=s.decision where s.subject=subj;
  else
   select * into strict task from public.benchmark_tasks where run_id=rid and id=(p_data->>'task')::uuid and subject=subj;
   select coalesce(max(revision),0) into rev from public.benchmark_decisions where task_id=task.id;
   if rev is distinct from (p_data->>'revision')::int then raise exception 'Review changed. Reopen the finding.'; end if;
   links:=p_data->'links';
   if jsonb_typeof(links) is distinct from 'array' or jsonb_array_length(links)<>coalesce(jsonb_array_length(task.result->'sources'),0)
    or not (links <@ '["supports","contradicts","irrelevant"]'::jsonb) then raise exception 'Classify every source'; end if;
   if p_data->>'disposition'='scored' and (task.state<>'done' or not (links ? 'supports') or p_data->>'confidence'='unknown')
     then raise exception 'Scoring needs a completed finding, confidence and supporting evidence'; end if;
   insert into public.benchmark_decisions(task_id,revision,disposition,score,rationale,confidence,links)
    values(task.id,rev+1,p_data->>'disposition',(p_data->>'score')::numeric,p_data->>'rationale',p_data->>'confidence',links);
   answer:='{}';
  end if;
  insert into public.benchmark_review_events(run_id,action,purpose,target) values(rid,p_action,purpose,coalesce(task.id,subj));
  return answer;
 end if;
 if p_action is null or p_action not in ('reports','draft','approve') or (p_action='draft' and not manager)
   or (p_action='approve' and not assigned) then raise exception 'Review permission required' using errcode='42501'; end if;
 payload:=public.benchmark_report_payload(rid);
 current_digest:=encode(sha256(convert_to(payload::text,'UTF8')),'hex');
 if p_action='draft' then
  if current_digest is distinct from p_data->>'digest' then raise exception 'Results changed. Refresh before drafting.'; end if;
  select coalesce(max(version),0)+1 into rev from public.benchmark_report_versions where run_id=rid;
  insert into public.benchmark_report_versions(run_id,version,inputs,output,digest)
   values(rid,rev,payload->'inputs',payload->'output',current_digest) returning * into report;
 elsif p_action='approve' then
  select * into report from public.benchmark_report_versions where run_id=rid order by version desc limit 1;
  if report.id is null or report.id is distinct from (p_data->>'report')::uuid or report.digest<>current_digest
    or current_digest is distinct from p_data->>'digest' or report.output is distinct from payload->'output'
    then raise exception 'Draft is stale. Generate and review a new version.'; end if;
  if actor=r.approved_by or actor=report.author then raise exception 'Independent reviewer required'; end if;
  if (payload->>'issues')::int>0 then raise exception 'Resolve outstanding findings before approval'; end if;
  if not exists(select 1 from jsonb_array_elements(report.output->'groups') g where g ? 'mean')
    then raise exception 'No safe aggregate is available'; end if;
  insert into public.benchmark_approvals(report_id,digest) values(report.id,current_digest);
 end if;
 insert into public.benchmark_review_events(run_id,action,purpose,target) values(rid,p_action,'Aggregate report review',report.id);
 select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'version',v.version,'digest',v.digest,'output',v.output,
  'created',v.created_at,'author',v.author,'approved',a.approved_at,'reviewer',a.reviewer,
  'current',v.digest=current_digest,'independent',actor<>v.author and actor<>r.approved_by) order by v.version desc),'[]')
 into history from public.benchmark_report_versions v left join public.benchmark_approvals a on a.report_id=v.id where v.run_id=rid;
 return jsonb_build_object('digest',current_digest,'issues',payload->'issues','history',history,
  'manager',manager,'assigned',assigned,'preview',payload->'output');
end $$;
revoke all on function public.benchmark_review(text,text,jsonb) from public,anon;
grant execute on function public.benchmark_review(text,text,jsonb) to authenticated;

do $$ begin
 if current_setting('bench.review_counts')::jsonb<>jsonb_build_array((select count(*) from public.benchmark_runs),(select count(*) from public.benchmark_tasks))
 or (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity and relname in
 ('benchmark_reviewers','benchmark_review_events','benchmark_decisions','benchmark_disclosure_rules','benchmark_report_versions','benchmark_approvals'))<>6
 or exists(select 1 from public.benchmark_decisions) or exists(select 1 from public.benchmark_approvals)
 or exists(select 1 from public.benchmark_report_versions) or exists(select 1 from public.benchmark_reviewers)
 or exists(select 1 from public.benchmark_review_events) or exists(select 1 from public.benchmark_disclosure_rules)
 or has_function_privilege('anon','public.benchmark_review(text,text,jsonb)','execute')
 or has_function_privilege('authenticated','public.benchmark_score_rows(uuid)','execute')
 or has_function_privilege('authenticated','public.benchmark_report_payload(uuid)','execute')
 then raise exception 'Review integrity check failed'; end if;
end $$;
