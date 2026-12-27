-- Back up configuration first. Restore the previous frontend together with this rollback.
-- Restore archived benchmarks explicitly before rolling back. Retain all study and research rows.
do $$ begin
 if exists(select 1 from public.benchmarks where archived_at is not null) then raise exception 'Restore archived benchmarks first'; end if;
end $$;
create or replace function public.benchmark_workspace(p_client text, p_action text, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  bid uuid := (p_data->>'benchmark_id')::uuid;
  rid uuid := (p_data->>'id')::uuid;
  title text := btrim(p_data->>'name');
  source_row record;
  copied integer := 0;
  seen integer := 0;
  changed integer;
  omitted uuid[];
  rules jsonb := p_data->'segments';
begin
  if auth.uid() is null or not exists (
    select 1 from public.clients c join public.feature_flag_overrides f on f.client_id=c.id
    where c.id=p_client and c.is_active and f.flag_key='benchmarks' and f.enabled
    and (public.is_admin() or exists(select 1 from public.contacts u where u.client_id=c.id
      and u.user_id=auth.uid() and (u.is_primary or u.role in ('owner','manager'))))
  ) then raise exception 'Benchmarks requires an enabled workspace and manager access.' using errcode='42501'; end if;

  if p_action='list' then
    return coalesce((select jsonb_agg(b order by b.created_at desc) from public.benchmarks b where b.client_id=p_client),'[]');
  elsif p_action='create' then
    insert into public.benchmarks(client_id,name,purpose) values(p_client,title,coalesce(p_data->>'purpose','')) returning id into bid;
    return jsonb_build_object('id',bid);
  end if;

  if not exists(select 1 from public.benchmarks where id=bid and client_id=p_client) then
    raise exception 'Benchmark unavailable' using errcode='42501';
  end if;
  if p_action='open' then
    return jsonb_build_object(
      'benchmark',(select to_jsonb(b) from public.benchmarks b where b.id=bid),
      'organisations',coalesce((select jsonb_agg(o order by o.name,o.id) from public.benchmark_organisations o where o.benchmark_id=bid),'[]'),
      'editions',coalesce((select jsonb_agg(e order by e.name) from public.benchmark_editions e where e.benchmark_id=bid),'[]'),
      'directories',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'name',d.name) order by d.name)
        from public.directories d where d.client_id=p_client and d.is_active),'[]'));
  elsif p_action='preview' then
    if not exists(select 1 from public.directories where id=p_data->>'directory_id' and client_id=p_client and is_active)
      then raise exception 'Directory unavailable' using errcode='42501'; end if;
    return coalesce((select jsonb_agg(snapshot order by snapshot->>'name',entry)
      from public.benchmark_source_rows(p_client,p_data->>'directory_id')),'[]');
  elsif p_action='copy' then
    if coalesce(jsonb_array_length(p_data->'rows'),0)=0 then raise exception 'Select entries first'; end if;
    for source_row in select s.* from public.benchmark_source_rows(p_client,p_data->>'directory_id') s
      join jsonb_array_elements(p_data->'rows') r on r.value=s.snapshot order by s.entry
    loop
      seen := seen+1;
      insert into public.benchmark_organisations(benchmark_id,name,website,city,country,labels,directory_id,entry_id,copied_at)
      select bid,s->>'name',s->>'website',s->>'city',s->>'country',
        array(select jsonb_array_elements_text(s->'labels')),s->>'directory_id',source_row.entry,now()
        from (select source_row.snapshot s) src
      on conflict(benchmark_id,directory_id,entry_id) do nothing;
      get diagnostics changed = row_count;
      copied := copied+changed;
    end loop;
    if seen<>jsonb_array_length(p_data->'rows') then raise exception 'Selection changed. Refresh the directory and select again.'; end if;
    return jsonb_build_object('copied',copied,'skipped',seen-copied);
  elsif p_action='organisation' then
    if rid is null then
      insert into public.benchmark_organisations(benchmark_id,name,website,city,country,labels)
      values(bid,title,p_data->>'website',p_data->>'city',p_data->>'country',array(select jsonb_array_elements_text(p_data->'labels')))
      returning id into rid;
    else
      update public.benchmark_organisations set name=title,website=p_data->>'website',city=p_data->>'city',
        country=p_data->>'country',labels=array(select jsonb_array_elements_text(p_data->'labels')),revision=revision+1
      where id=rid and benchmark_id=bid and revision=(p_data->>'revision')::integer;
      if not found then raise exception 'Organisation changed. Reload before editing.'; end if;
    end if;
  elsif p_action='edition' then
    if rules is null or jsonb_typeof(rules)<>'array' or exists(select 1 from jsonb_array_elements(rules) r
      where coalesce(r->>'field','') not in ('country','city','labels') or coalesce(btrim(r->>'name'),'')=''
        or coalesce(btrim(r->>'value'),'')='') then raise exception 'Complete each segment'; end if;
    omitted := array(select distinct jsonb_array_elements_text(p_data->'excluded')::uuid);
    if exists(select 1 from unnest(omitted) t(id) where not exists(
      select 1 from public.benchmark_organisations o where o.id=t.id and o.benchmark_id=bid))
      then raise exception 'Invalid population'; end if;
    if rid is null then
      insert into public.benchmark_editions(benchmark_id,name,segments,excluded) values(bid,title,rules,omitted) returning id into rid;
    else
      update public.benchmark_editions set name=title, segments=rules, excluded=omitted,revision=revision+1
      where id=rid and benchmark_id=bid and revision=(p_data->>'revision')::integer;
      if not found then raise exception 'Draft changed. Reload before editing.'; end if;
    end if;
  else raise exception 'Unknown benchmark action';
  end if;
  return jsonb_build_object('id',rid);
end $$;
drop trigger benchmark_active on public.benchmark_editions;
drop trigger benchmark_active on public.benchmark_organisations;
drop trigger benchmark_active on public.benchmark_method_previews;
drop trigger benchmark_active on public.benchmark_runs;
drop trigger benchmark_active on public.benchmark_decisions;
drop trigger benchmark_active on public.benchmark_approvals;
drop trigger benchmark_active on public.benchmark_access_grants;
drop trigger benchmark_active on public.benchmark_reviewers;
drop trigger benchmark_active on public.benchmark_report_versions;
drop trigger benchmark_active on public.benchmark_individual_reports;
drop function public.benchmark_active_guard();
alter table public.benchmark_editions drop column created_at,drop column copied_method_id;
alter table public.benchmarks drop column archived_at,drop column revision,drop column search_location,
 drop column research_language,drop column reporting_language,drop column display_currency;
