-- Dry run: BEGIN; [whole file] ROLLBACK;
-- Verify unchanged customer/definition/edition/run counts, RLS and ownership below.
select set_config('bench.library_before',jsonb_build_array(
 (select count(*) from public.clients),(select count(*) from public.benchmark_definitions),
 (select count(*) from public.benchmark_editions),(select count(*) from public.benchmark_runs))::text,true);

do $$ begin
 if exists(select 1 from pg_class where oid in ('public.benchmark_definitions'::regclass,
  'public.benchmark_editions'::regclass) and not relrowsecurity)
 or exists(select 1 from public.benchmark_definitions d left join public.clients c on c.id=d.client_id where c.id is null)
 then raise exception 'Check existing research ownership and RLS'; end if;
end $$;

create table public.benchmark_resources (
 id uuid primary key default gen_random_uuid(),
 client_id text not null references public.clients(id) on delete cascade,
 kind text not null check(kind in ('methodology','research','individual','segment','global')),
 archived boolean not null default false
);
create index benchmark_resource_customer on public.benchmark_resources(client_id);
create table public.benchmark_resource_versions (
 id uuid primary key default gen_random_uuid(),
 resource_id uuid not null references public.benchmark_resources(id) on delete cascade,
 version integer not null check(version>0),
 name text not null check(length(btrim(name)) between 1 and 180),
 description text not null check(length(description)<=2000),
 filename text not null check(length(filename) between 4 and 255 and lower(right(filename,3))='.md'
   and filename !~ '[[:cntrl:]/]' and strpos(filename,chr(92))=0),
 markdown text not null check(octet_length(markdown) between 1 and 262144 and markdown ~ '[^[:space:]]'
   and translate(markdown,E'\r\n\t','') !~ '[[:cntrl:]]'),
 uploaded_by uuid not null default auth.uid(),
 uploaded_at timestamptz not null default clock_timestamp(),
 unique(resource_id,version)
);
alter table public.benchmark_resources enable row level security;
alter table public.benchmark_resource_versions enable row level security;
revoke all on public.benchmark_resources,public.benchmark_resource_versions from public,anon,authenticated;

-- Only this command can create versions. Metadata listings exclude file contents.
create function public.benchmark_library(p_client text,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 resource public.benchmark_resources;
 latest public.benchmark_resource_versions;
 result jsonb;
 content text:=p_data->>'markdown';
begin
 if public.benchmark_methods(p_client,'access','{}') is distinct from 'true'::jsonb then
   raise exception 'Research author access required' using errcode='42501';
 end if;
 if p_action in ('list','history') then
   select coalesce(jsonb_agg(to_jsonb(v)||jsonb_build_object('kind',r.kind,'archived',r.archived,
    'uploader',coalesce((select nullif(c.name,'') from public.contacts c where c.client_id=p_client
       and c.user_id=v.uploaded_by limit 1),v.uploaded_by::text))
    order by r.archived,v.uploaded_at desc,v.version desc),'[]') into result
   from public.benchmark_resources r cross join lateral (
     select id,resource_id,name,description,version,filename,uploaded_at,uploaded_by
     from public.benchmark_resource_versions where resource_id=r.id order by version desc
     limit case when p_action='list' then 1 end
   ) v where r.client_id=p_client and (p_action='list' or r.id=(p_data->>'resource_id')::uuid);
   return result;
 elsif p_action='read' then
   select jsonb_build_object('filename',v.filename,'markdown',v.markdown) into result
    from public.benchmark_resource_versions v join public.benchmark_resources r on r.id=v.resource_id
    where r.client_id=p_client and v.id=(p_data->>'id')::uuid;
   if not found then raise exception 'Version unavailable' using errcode='42501'; end if;
   return result;
 end if;
 if p_action='upload' and p_data->>'resource_id' is null then
   insert into public.benchmark_resources(client_id,kind) values(p_client,p_data->>'kind') returning * into resource;
 else
   select * into resource from public.benchmark_resources where client_id=p_client and id=(p_data->>'resource_id')::uuid for update;
   if not found then raise exception 'Resource unavailable' using errcode='42501'; end if;
   select * into latest from public.benchmark_resource_versions where resource_id=resource.id order by version desc limit 1;
   if latest.id is distinct from (p_data->>'base')::uuid then raise exception 'Version changed. Refresh the library.'; end if;
 end if;
 if p_action in ('archive','restore') then
   update public.benchmark_resources set archived=(p_action='archive') where id=resource.id;
   return jsonb_build_object('resource_id',resource.id);
 elsif p_action is distinct from 'upload' or resource.archived or resource.kind is distinct from p_data->>'kind' then
   raise exception 'Choose an active resource of the same type';
 end if;
 if jsonb_typeof(p_data->'markdown') is distinct from 'string' or octet_length(content)>262144 then
   raise exception 'Upload one Markdown file up to 256 KiB';
 end if;
 if resource.kind='research' and content !~* '(^|\n)#{1,6}[ \t]+(expected |structured )?outputs?:?[ \t]*\r?\n[[:space:]]*[^#[:space:]]' then
   raise exception 'Add an Expected output heading and describe the fields below it.';
 end if;
 insert into public.benchmark_resource_versions(resource_id,version,name,description,filename,markdown)
 values(resource.id,coalesce(latest.version,0)+1,btrim(p_data->>'name'),coalesce(p_data->>'description',''),
   p_data->>'filename',content) returning * into latest;
 return jsonb_build_object('resource_id',resource.id,'id',latest.id,'version',latest.version);
end $$;
revoke all on function public.benchmark_library(text,text,jsonb) from public,anon;
grant execute on function public.benchmark_library(text,text,jsonb) to authenticated;

-- Verify counts, private access, RLS, no orphan versions and no changes to older definitions.
do $$ begin
 if current_setting('bench.library_before')::jsonb<>jsonb_build_array(
 (select count(*) from public.clients),(select count(*) from public.benchmark_definitions),
 (select count(*) from public.benchmark_editions),(select count(*) from public.benchmark_runs))
 or exists(select 1 from pg_class where oid in ('public.benchmark_resources'::regclass,
 'public.benchmark_resource_versions'::regclass,'public.benchmark_definitions'::regclass,
 'public.benchmark_editions'::regclass) and not relrowsecurity)
 or exists(select 1 from public.benchmark_resources)
 or exists(select 1 from public.benchmark_resource_versions)
 or has_function_privilege('anon','public.benchmark_library(text,text,jsonb)','execute')
 or has_table_privilege('authenticated','public.benchmark_resource_versions','select')
 then raise exception 'Library integrity check failed'; end if;
end $$;
