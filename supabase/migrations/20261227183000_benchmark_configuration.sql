-- Dry run on staging: BEGIN; [entire migration] ROLLBACK;
-- Integrity: compare counts, RLS, orphan checks below before and after.
select set_config('bench.configuration_counts',jsonb_build_array(
 (select count(*) from public.clients),(select count(*) from public.directories),
 (select count(*) from public.benchmarks),(select count(*) from public.benchmark_organisations),
 (select count(*) from public.benchmark_editions),(select count(*) from public.benchmark_runs),
 (select count(*) from public.benchmark_tasks),(select count(*) from public.benchmark_report_versions))::text,true);

-- Fail before any schema changes if the existing access boundary is not intact.
do $$ begin
 if exists(select 1 from pg_class where oid in ('public.benchmarks'::regclass,'public.benchmark_editions'::regclass,
    'public.benchmark_organisations'::regclass) and not relrowsecurity)
 or exists(select 1 from public.benchmark_editions e left join public.benchmarks b on e.benchmark_id=b.id where b.id is null)
 or exists(select 1 from public.benchmark_organisations o left join public.benchmarks b on o.benchmark_id=b.id where b.id is null)
 then raise exception 'Check RLS and ownership before migrating'; end if;
end $$;
alter table public.benchmarks
 add column archived_at timestamptz,
 add column revision integer not null default 1,
 add column search_location text not null default 'GB' check(search_location ~ '^[A-Z]{2}$'),
 add column research_language text not null default 'en-GB' check(research_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
 add column reporting_language text not null default 'en-GB' check(reporting_language ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
 add column display_currency text not null default 'GBP' check(display_currency ~ '^[A-Z]{3}$');
alter table public.benchmark_editions
 add column created_at timestamptz,
 add column copied_method_id uuid references public.benchmark_definitions(id);
-- Older drafts have no creation timestamp. Keep it unknown.
alter table public.benchmark_editions alter column created_at set default clock_timestamp();

-- Keep authorisation in the original commands. Serialise writes with archive,
-- including operations reached through the reviewer inbox and delivery RPCs.
create function public.benchmark_active_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare ed uuid; rid uuid; bid uuid;
begin
 case tg_table_name
 when 'benchmark_editions','benchmark_organisations' then bid:=new.benchmark_id;
 when 'benchmark_method_previews','benchmark_runs' then ed:=new.edition_id;
 when 'benchmark_decisions' then select run_id into rid from public.benchmark_tasks where id=new.task_id;
 when 'benchmark_approvals' then select run_id into rid from public.benchmark_report_versions where id=new.report_id;
 when 'benchmark_access_grants' then select run_id into rid from public.benchmark_individual_reports where id=new.report_id;
 else rid:=new.run_id;
 end case;
 if rid is not null then select edition_id into ed from public.benchmark_runs where id=rid; end if;
 if ed is not null then select benchmark_id into bid from public.benchmark_editions where id=ed; end if;
 perform 1 from public.benchmarks where id=bid and archived_at is null for share;
 if not found then raise exception 'Restore this benchmark before making changes.'; end if;
 return new;
end $$;
revoke all on function public.benchmark_active_guard() from public,anon,authenticated;
create trigger benchmark_active before insert or update on public.benchmark_editions for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_organisations for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_method_previews for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert on public.benchmark_runs for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_decisions for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_approvals for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert on public.benchmark_access_grants for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_reviewers for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_report_versions for each row execute function public.benchmark_active_guard();
create trigger benchmark_active before insert or update on public.benchmark_individual_reports for each row execute function public.benchmark_active_guard();

create or replace function public.benchmark_workspace(p_client text, p_action text, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  bid uuid := (p_data->>'benchmark_id')::uuid;
  rid uuid := (p_data->>'id')::uuid;
  title text := btrim(p_data->>'name');

  parent public.benchmarks;
  source_edition public.benchmark_editions;
  target uuid;
  new_edition uuid;
  mapping jsonb;
  scope text:=p_data->>'scope';
  members uuid[];
  selected_method uuid;
  source_row record;
  copied integer := 0;
  seen integer := 0;
  changed integer;
  omitted uuid[];
  rules jsonb := p_data->'segments';
begin
  -- Preserve the reviewer-only inbox scope, including non-manager reviewers.
  if p_action='inbox' then
    return coalesce((select jsonb_agg(item||jsonb_build_object('archived',b.archived_at is not null) order by n)
      from jsonb_array_elements(public.benchmark_review(p_client,'inbox','{}')) with ordinality i(item,n)
      join public.benchmark_runs r on r.id=(item->>'id')::uuid
      join public.benchmark_editions e on e.id=r.edition_id
      join public.benchmarks b on b.id=e.benchmark_id where b.client_id=p_client),'[]');
  end if;
  if auth.uid() is null or not exists (
    select 1 from public.clients c join public.feature_flag_overrides f on f.client_id=c.id
    where c.id=p_client and c.is_active and f.flag_key='benchmarks' and f.enabled
    and (public.is_admin() or exists(select 1 from public.contacts u where u.client_id=c.id
      and u.user_id=auth.uid() and (u.is_primary or u.role in ('owner','manager'))))
  ) then raise exception 'Benchmarks requires an enabled workspace and manager access.' using errcode='42501'; end if;


  if p_action='list' then
    return coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object(
      'organisation_count',(select count(*) from public.benchmark_organisations where benchmark_id=b.id),
      'edition_count',(select count(*) from public.benchmark_editions where benchmark_id=b.id),
      'latest',(select name from public.benchmark_editions where benchmark_id=b.id and created_at is not null order by created_at desc limit 1)
    ) order by b.archived_at is not null,b.created_at desc) from public.benchmarks b where b.client_id=p_client),'[]');
  elsif p_action='create' then
    insert into public.benchmarks(client_id,name,purpose,search_location,research_language,reporting_language,display_currency)
    values(p_client,title,coalesce(p_data->>'purpose',''),coalesce(p_data->>'search_location','GB'),
      coalesce(p_data->>'research_language','en-GB'),coalesce(p_data->>'reporting_language','en-GB'),
      coalesce(p_data->>'display_currency','GBP')) returning id into bid;
    return jsonb_build_object('id',bid);
  end if;

  select * into parent from public.benchmarks where id=bid and client_id=p_client for update;
  if not found then raise exception 'Benchmark unavailable' using errcode='42501'; end if;
  if p_action in ('settings','archive','restore','duplicate') and parent.revision is distinct from (p_data->>'revision')::int
    then raise exception 'Benchmark changed. Reopen before editing.'; end if;
  if parent.archived_at is not null and p_action not in ('open','restore','duplicate') then
    raise exception 'Restore this benchmark before making changes.'; end if;
  if p_action in ('archive','restore') then
    if p_action='archive' and exists(select 1 from public.benchmark_runs r join public.benchmark_editions e on e.id=r.edition_id
      where e.benchmark_id=bid and (r.state not in ('review','failed','cancelled') or r.held>0))
      then raise exception 'Finish or cancel outstanding research and settle charges before archiving.'; end if;
    update public.benchmarks set archived_at=case when p_action='archive' then now() end,revision=revision+1 where id=bid;
    return jsonb_build_object('id',bid);
  elsif p_action='settings' then
    update public.benchmarks set name=title,purpose=coalesce(p_data->>'purpose',''),search_location=p_data->>'search_location',
      research_language=p_data->>'research_language',reporting_language=p_data->>'reporting_language',
      display_currency=p_data->>'display_currency',revision=revision+1 where id=bid;
    return jsonb_build_object('id',bid);
  elsif p_action in ('duplicate','duplicate_edition') then
    target:=bid;
    if p_action='duplicate' then
      if scope is null or scope not in ('settings','organisations','edition') then raise exception 'Choose copy contents'; end if;
      insert into public.benchmarks(client_id,name,purpose,search_location,research_language,reporting_language,display_currency)
       values(p_client,title,parent.purpose,parent.search_location,parent.research_language,parent.reporting_language,parent.display_currency)
       returning id into target;
      if scope<>'settings' then
        -- Map original UUIDs explicitly, including direct entries with no directory key.
        select jsonb_object_agg(id::text,gen_random_uuid()) into mapping from public.benchmark_organisations where benchmark_id=bid;
        insert into public.benchmark_organisations(id,benchmark_id,name,website,city,country,labels,directory_id,entry_id,copied_at)
         select (mapping->>id::text)::uuid,target,name,website,city,country,labels,directory_id,entry_id,copied_at
          from public.benchmark_organisations where benchmark_id=bid;
      end if;
    end if;
    if p_action='duplicate_edition' or scope='edition' then
      select * into source_edition from public.benchmark_editions where benchmark_id=bid and id=(p_data->>'edition_id')::uuid;
      if not found then raise exception 'Edition unavailable' using errcode='42501'; end if;
      select array(select (x->>'id')::uuid from jsonb_array_elements(r.frozen->'subjects') x),
       (r.frozen#>>'{preview,method}')::uuid into members,selected_method
       from public.benchmark_runs r where r.edition_id=source_edition.id;
      if not found then
        members:=array(select id from public.benchmark_organisations where benchmark_id=bid and not(id=any(source_edition.excluded)));
      end if;
      selected_method:=coalesce(selected_method,(select method_id from public.benchmark_method_previews where edition_id=source_edition.id),
       source_edition.copied_method_id);
      insert into public.benchmark_editions(benchmark_id,name,segments,excluded,copied_method_id)
       values(target,case when target=bid then title else source_edition.name end,source_edition.segments,
        array(select case when target=bid then id else (mapping->>id::text)::uuid end
          from public.benchmark_organisations where benchmark_id=bid and not(id=any(members))),selected_method)
       returning id into new_edition;
    end if;
    return jsonb_build_object('id',target,'edition_id',new_edition);
  end if;
  if p_action='open' then
    return jsonb_build_object(
      'benchmark',(select to_jsonb(b) from public.benchmarks b where b.id=bid),
      'organisations',coalesce((select jsonb_agg(o order by o.name,o.id) from public.benchmark_organisations o where o.benchmark_id=bid),'[]'),
      'editions',coalesce((select jsonb_agg(to_jsonb(e)||jsonb_build_object(
         'frozen',r.id is not null,'run_state',r.state,
         'method_id',coalesce(p.method_id,e.copied_method_id),
         'included',case when r.id is null then array(select id from public.benchmark_organisations o
            where o.benchmark_id=bid and not(o.id=any(e.excluded)))
          else array(select (x->>'id')::uuid from jsonb_array_elements(r.frozen->'subjects') x) end)
         order by e.created_at desc nulls last,e.name desc) from public.benchmark_editions e
         left join public.benchmark_runs r on r.edition_id=e.id
         left join public.benchmark_method_previews p on p.edition_id=e.id where e.benchmark_id=bid),'[]'),
      'directories',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'name',d.name) order by d.name)
        from public.directories d where d.client_id=p_client and d.is_active),'[]'));
  elsif p_action='preview' then
    if not exists(select 1 from public.directories where id=p_data->>'directory_id' and client_id=p_client and is_active)
      then raise exception 'Directory unavailable' using errcode='42501'; end if;
    return coalesce((select jsonb_agg(snapshot order by snapshot->>'name',entry)
      from public.benchmark_source_rows(p_client,p_data->>'directory_id')),'[]');
  elsif p_action='copy' then
    members:=array(select id from public.benchmark_organisations where benchmark_id=bid);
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
    omitted:=array(select id from public.benchmark_organisations where benchmark_id=bid and not(id=any(members)));
    update public.benchmark_editions e set excluded=e.excluded||omitted,revision=e.revision+1
       where e.benchmark_id=bid and cardinality(omitted)>0 and not exists(select 1 from public.benchmark_runs r where r.edition_id=e.id);
    return jsonb_build_object('copied',copied,'skipped',seen-copied);
  elsif p_action='organisation' then
    if rid is null then
      insert into public.benchmark_organisations(benchmark_id,name,website,city,country,labels)
      values(bid,title,p_data->>'website',p_data->>'city',p_data->>'country',array(select jsonb_array_elements_text(p_data->'labels')))
      returning id into rid;
      omitted:=array[rid];
      update public.benchmark_editions e set excluded=e.excluded||omitted,revision=e.revision+1
       where e.benchmark_id=bid and cardinality(omitted)>0 and not exists(select 1 from public.benchmark_runs r where r.edition_id=e.id);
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
    if jsonb_typeof(p_data->'included') is distinct from 'array' then raise exception 'Reload to select organisations explicitly'; end if;
    members:=array(select distinct jsonb_array_elements_text(p_data->'included')::uuid);
    if exists(select 1 from unnest(members) t(id) where not exists(
      select 1 from public.benchmark_organisations o where o.id=t.id and o.benchmark_id=bid))
      then raise exception 'Invalid population'; end if;
    omitted:=array(select id from public.benchmark_organisations where benchmark_id=bid and not(id=any(members)));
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

-- Verify unchanged counts, RLS, customer and edition integrity.
do $$ begin
 if current_setting('bench.configuration_counts')::jsonb <> jsonb_build_array(
 (select count(*) from public.clients),(select count(*) from public.directories),
 (select count(*) from public.benchmarks),(select count(*) from public.benchmark_organisations),
 (select count(*) from public.benchmark_editions),(select count(*) from public.benchmark_runs),
 (select count(*) from public.benchmark_tasks),(select count(*) from public.benchmark_report_versions))
 or exists(select 1 from pg_class where oid in ('public.benchmarks'::regclass,'public.benchmark_editions'::regclass,
    'public.benchmark_organisations'::regclass) and not relrowsecurity)
 or exists(select 1 from public.benchmarks b left join public.clients c on b.client_id=c.id where c.id is null)
 or exists(select 1 from public.benchmark_editions e left join public.benchmarks b on e.benchmark_id=b.id where b.id is null)
 or exists(select 1 from public.benchmark_organisations o left join public.benchmarks b on o.benchmark_id=b.id where b.id is null)
 then raise exception 'Benchmark integrity check failed'; end if;
end $$;
