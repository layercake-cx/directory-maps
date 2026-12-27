-- Dry run: BEGIN; [this file] ROLLBACK;
-- Check existing benchmark, edition and organisation counts before/after.
-- Expect three empty RLS tables, no orphan rows, no anonymous execute or direct writes.
-- Additive only. Rollback disables the API and retains definitions.
select set_config('bench.method_counts',jsonb_build_array(
 (select count(*) from public.benchmarks),(select count(*) from public.benchmark_editions),
 (select count(*) from public.benchmark_organisations))::text,true);

create table public.benchmark_authors (
 client_id text references public.clients(id) on delete cascade,
 user_id uuid not null,
 granted_by uuid not null default auth.uid(),
 primary key(client_id,user_id)
);
create table public.benchmark_definitions (
 id uuid primary key default gen_random_uuid(),
 client_id text not null references public.clients(id) on delete cascade,
 kind text not null check(kind in ('skill','method')),
 root_id uuid not null,
 version integer not null check(version>0),
 published boolean not null,
 name text not null check(length(btrim(name)) between 1 and 180),
 body jsonb not null check(jsonb_typeof(body)='object'),
 author_id uuid not null default auth.uid(),
 saved_at timestamptz not null default clock_timestamp()
);
create unique index benchmark_published_version on public.benchmark_definitions(client_id,kind,root_id,version) where published;
create unique index benchmark_personal_draft on public.benchmark_definitions(client_id,kind,root_id,author_id) where not published;
create table public.benchmark_method_previews (
 edition_id uuid primary key references public.benchmark_editions(id) on delete cascade,
 method_id uuid not null references public.benchmark_definitions(id) on delete cascade,
 inputs jsonb not null,
 checked_by uuid not null default auth.uid(),
 checked_at timestamptz not null default now()
);
alter table public.benchmark_authors enable row level security;
alter table public.benchmark_definitions enable row level security;
alter table public.benchmark_method_previews enable row level security;
revoke all on public.benchmark_authors,public.benchmark_definitions,public.benchmark_method_previews from public,anon,authenticated;

-- Closed set of declarative operations. Instructions are plain text, never evaluated.
create function public.validate_benchmark_definition(customer text, kind_name text, doc jsonb)
returns void language plpgsql set search_path='' as $$
declare
 part jsonb; item jsonb; names text[]; field_name text; total numeric:=0;
 idx integer:=0; dep jsonb;
begin
 if jsonb_typeof(doc) is distinct from 'object' then raise exception 'Expected a definition'; end if;
 if kind_name='skill' then
   if doc - array['instructions','inputs','outputs','tools','timeout','retries','cost'] <> '{}'
      or jsonb_typeof(doc->'instructions') is distinct from 'string'
      or btrim(doc->>'instructions')='' then raise exception 'Provide instructions and approved settings only'; end if;
   foreach field_name in array array['inputs','outputs'] loop
     part:=doc->field_name;
     if jsonb_typeof(part) is distinct from 'array' or jsonb_array_length(part) not between 1 and 40
       then raise exception 'Define input and output fields'; end if;
     names:='{}';
     for item in select value from jsonb_array_elements(part) loop
       if jsonb_typeof(item) is distinct from 'object' or item - array['name','type'] <> '{}'
         or jsonb_typeof(item->'name') is distinct from 'string' or (item->>'name') !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$'
         or lower(item->>'name')=any(names) or coalesce(item->>'type','') not in ('text','number','boolean','url')
         then raise exception 'Use unique field names and supported types'; end if;
       names:=array_append(names,lower(item->>'name'));
     end loop;
   end loop;
   if jsonb_typeof(doc->'tools') is distinct from 'array' or jsonb_array_length(doc->'tools') not between 1 and 3
     or not (doc->'tools' <@ '["search","fetch_public","model"]'::jsonb)
     then raise exception 'Select approved public research tools'; end if;
   if jsonb_typeof(doc->'timeout') is distinct from 'number' or (doc->>'timeout')::integer not between 1 and 300
     or jsonb_typeof(doc->'retries') is distinct from 'number' or (doc->>'retries')::integer not between 0 and 3
     or jsonb_typeof(doc->'cost') is distinct from 'number' or (doc->>'cost')::integer not between 1 and 100000
     then raise exception 'Check timeout, retry and spending limits'; end if;
 elsif kind_name='method' then
   if doc - 'steps' <> '{}' or jsonb_typeof(doc->'steps') is distinct from 'array'
     or jsonb_array_length(doc->'steps') not between 1 and 100 then raise exception 'Define 1 to 100 steps'; end if;
   for item in select value from jsonb_array_elements(doc->'steps') loop
     idx:=idx+1;
     if jsonb_typeof(item) is distinct from 'object' or item - array['dimension','question','skill','evidence','weight','missing','depends'] <> '{}'
       or coalesce(item->>'missing','') not in ('exclude','zero','review')
       or jsonb_typeof(item->'weight') is distinct from 'number' or (item->>'weight')::numeric not between 0.01 and 100
       or jsonb_typeof(item->'depends') is distinct from 'array' then raise exception 'Check step % settings',idx; end if;
     foreach field_name in array array['dimension','question','evidence'] loop
       if jsonb_typeof(item->field_name) is distinct from 'string' or btrim(item->>field_name)=''
         then raise exception 'Complete % for step %',field_name,idx; end if;
     end loop;
     if not exists(select 1 from public.benchmark_definitions d where d.id=(item->>'skill')::uuid
       and d.client_id=customer and d.kind='skill' and d.published)
       then raise exception 'Choose a published workspace skill for step %',idx; end if;
     -- One-based step numbers. Only backward edges can be saved.
     for dep in select value from jsonb_array_elements(item->'depends') loop
       if jsonb_typeof(dep)<>'number' or dep::text::int not between 1 and idx-1
         then raise exception 'Step % can only depend on earlier steps',idx; end if;
     end loop;
     total:=total+(item->>'weight')::numeric;
   end loop;
   if total<>100 then raise exception 'Weights must total 100 percent'; end if;
 else raise exception 'Unknown definition type'; end if;
end $$;
revoke all on function public.validate_benchmark_definition(text,text,jsonb) from public,anon,authenticated;

create function public.benchmark_methods(p_client text,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 manager boolean; granted boolean; actor uuid:=auth.uid(); target uuid;
 previous public.benchmark_definitions; saved public.benchmark_definitions;
 method public.benchmark_definitions; edition public.benchmark_editions;
 kind_name text:=p_data->>'kind'; members jsonb; segments jsonb; snapshot jsonb; skills jsonb;
begin
 if actor is null or not exists(select 1 from public.clients c join public.feature_flag_overrides f on c.id=f.client_id
   where c.id=p_client and c.is_active and f.flag_key='benchmarks' and f.enabled)
   then raise exception 'Workspace unavailable' using errcode='42501'; end if;
 manager:=coalesce(public.is_admin(),false) or exists(select 1 from public.contacts c where c.client_id=p_client
   and c.user_id=actor and (c.is_primary or c.role in ('owner','manager')));
 granted:=exists(select 1 from public.benchmark_authors a join public.contacts c using(client_id,user_id)
   where a.client_id=p_client and a.user_id=actor);
 if p_action='access' then return to_jsonb(manager or granted); end if;
 if not (manager or granted) then raise exception 'Author access required' using errcode='42501'; end if;
 if p_action='selection' and manager then
   return coalesce((select jsonb_build_object('method',p.method_id) from public.benchmark_method_previews p
    join public.benchmark_editions e on e.id=p.edition_id join public.benchmarks b on b.id=e.benchmark_id
    where b.client_id=p_client and e.id=(p_data->>'edition')::uuid),'{}');
 end if;
 if p_action='library' then
   return jsonb_build_object('manager',manager,'items',coalesce((select jsonb_agg(to_jsonb(d)-'author_id' order by d.saved_at desc)
     from public.benchmark_definitions d where d.client_id=p_client and (d.published or d.author_id=actor)),'[]'),
     'team',case when manager then coalesce((select jsonb_agg(jsonb_build_object('id',c.user_id,'name',c.name,'enabled',a.user_id is not null) order by c.name)
       from public.contacts c left join public.benchmark_authors a using(client_id,user_id)
       where c.client_id=p_client and c.user_id is not null and c.role='member' and not coalesce(c.is_primary,false)),'[]') else '[]'::jsonb end);
 elsif p_action in ('draft','publish') then
   if octet_length(p_data::text)>100000 or kind_name is null or kind_name not in ('skill','method') then raise exception 'Invalid definition'; end if;
   if p_data->>'base' is not null then
     select * into previous from public.benchmark_definitions d where d.id=(p_data->>'base')::uuid and d.client_id=p_client
       and d.kind=kind_name and (d.published or d.author_id=actor);
     if not found then raise exception 'Version unavailable'; end if;
   end if;
   if kind_name='skill' and ((p_data->'body') - array['instructions','inputs','outputs','tools','timeout','retries','cost'] <> '{}'
     or not ((p_data->'body'->'tools') <@ '["search","fetch_public","model"]'::jsonb)) then
     raise exception 'Only registered tools and skill fields are allowed';
   end if;
   if p_action='publish' then perform public.validate_benchmark_definition(p_client,kind_name,p_data->'body'); end if;
   if previous.published=false then
     delete from public.benchmark_definitions where id=previous.id and author_id=actor and not published;
     if not found then raise exception 'Draft changed. Reload the library.'; end if;
   end if;
   insert into public.benchmark_definitions(client_id,kind,root_id,version,published,name,body)
     values(p_client,kind_name,coalesce(previous.root_id,gen_random_uuid()),case when previous.published=false then previous.version else coalesce(previous.version,0)+1 end,
       p_action='publish',btrim(p_data->>'name'),p_data->'body') returning * into saved;
   return jsonb_build_object('id',saved.id,'version',saved.version);
 end if;
 if not manager then raise exception 'Manager access required' using errcode='42501'; end if;
 if p_action='author' then
   target:=(p_data->>'user')::uuid;
   if not exists(select 1 from public.contacts where client_id=p_client and user_id=target) then raise exception 'Unknown workspace member'; end if;
   if (p_data->>'enabled')::boolean then
     insert into public.benchmark_authors(client_id,user_id) values(p_client,target) on conflict do nothing;
   else delete from public.benchmark_authors where client_id=p_client and user_id=target; end if;
   return '{}'::jsonb;
 elsif p_action<>'preview' or p_action is null then raise exception 'Unsupported operation'; end if;

 select * into method from public.benchmark_definitions d where d.id=(p_data->>'method')::uuid
   and d.client_id=p_client and d.kind='method' and d.published;
 if not found then raise exception 'Choose a published methodology'; end if;
 select e.* into edition from public.benchmark_editions e join public.benchmarks b on b.id=e.benchmark_id
   where b.client_id=p_client and e.id=(p_data->>'edition')::uuid and e.benchmark_id=(p_data->>'benchmark')::uuid for update of e;
 if not found or edition.revision is distinct from (p_data->>'revision')::integer then raise exception 'Edition changed. Reopen the benchmark.'; end if;
 select jsonb_agg(jsonb_build_object('id',o.id,'revision',o.revision) order by o.id) into members
   from public.benchmark_organisations o where o.benchmark_id=edition.benchmark_id and not(o.id=any(edition.excluded));
 if members is null then raise exception 'Include at least one organisation'; end if;
 if members is distinct from p_data->'members' then raise exception 'Population changed. Reopen the benchmark.'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',r->>'name','count',(
   select count(*) from public.benchmark_organisations o where o.benchmark_id=edition.benchmark_id and not(o.id=any(edition.excluded))
   and exists(select 1 from unnest(case r->>'field' when 'labels' then o.labels when 'city' then array[o.city] else array[o.country] end) v
     where lower(btrim(v))=lower(btrim(r->>'value'))))) order by pos),'[]') into segments
   from jsonb_array_elements(edition.segments) with ordinality t(r,pos);
 if members is distinct from (select jsonb_agg(jsonb_build_object('id',o.id,'revision',o.revision) order by o.id)
   from public.benchmark_organisations o where o.benchmark_id=edition.benchmark_id and not(o.id=any(edition.excluded)))
   then raise exception 'Population changed. Reopen the benchmark.'; end if;
 select jsonb_agg(jsonb_build_object('id',d.id,'name',d.name,'version',d.version) order by pos) into skills
   from jsonb_array_elements(method.body->'steps') with ordinality t(step,pos)
   join public.benchmark_definitions d on d.id=(step->>'skill')::uuid and d.client_id=p_client and d.published;
 snapshot:=jsonb_build_object('edition',edition.id,'revision',edition.revision,'members',members,
   'segments',segments,'method',method.id,'version',method.version,'skills',skills);
 insert into public.benchmark_method_previews(edition_id,method_id,inputs) values(edition.id,method.id,snapshot)
   on conflict(edition_id) do update set method_id=excluded.method_id, inputs=excluded.inputs,checked_by=actor,checked_at=now();
 return snapshot;
end $$;
revoke all on function public.benchmark_methods(text,text,jsonb) from public,anon;
grant execute on function public.benchmark_methods(text,text,jsonb) to authenticated;

do $$ begin
 if current_setting('bench.method_counts')::jsonb<>jsonb_build_array(
 (select count(*) from public.benchmarks),(select count(*) from public.benchmark_editions),
 (select count(*) from public.benchmark_organisations)) or
 (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity and
 relname in ('benchmark_authors','benchmark_definitions','benchmark_method_previews'))<>3
 or exists(select 1 from public.benchmark_authors) or exists(select 1 from public.benchmark_definitions)
 or exists(select 1 from public.benchmark_method_previews)
 or has_function_privilege('anon','public.benchmark_methods(text,text,jsonb)','execute')
 then raise exception 'Method integrity check failed'; end if;
end $$;
