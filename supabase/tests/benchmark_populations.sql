-- Run only in an isolated PostgreSQL fixture with the Phase 1 migration applied.
begin;
do $$ begin
 if current_setting('bench.test_fixture',true) is distinct from 'isolated' then
  raise exception 'Run benchmark_fixture.psql in an empty disposable database';
 end if;
end $$;
insert into clients values ('a',true),('b',true);
insert into contacts values ('a','11111111-1111-1111-1111-111111111111','manager',false);
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into directories values ('d','a','Members',true),('x','b','Private',true);
insert into directory_entries values ('e','d','Society','https://example.org','York','UK',true),('f','d','Institute',null,null,null,true);
insert into categorisations values ('c','a','Sector',true);
insert into category_terms values ('t','c','Health');
insert into entry_category_terms values ('e','t');
set local role authenticated;
do $$
declare
 b jsonb; r jsonb; rows jsonb; org jsonb; draft jsonb;
begin
 begin perform benchmark_workspace('b','list'); raise exception 'Tenant leak'; exception when insufficient_privilege then null; end;
 begin perform * from benchmarks; raise exception 'Direct access'; exception when insufficient_privilege then null; end;
 begin perform * from benchmark_source_rows('b','x'); raise exception 'Source leak'; exception when insufficient_privilege then null; end;
 b:=jsonb_build_object('benchmark_id',benchmark_workspace('a','create','{"name":"Pilot"}')->>'id');
 begin perform benchmark_workspace('a','preview',b||'{"directory_id":"x"}'); raise exception 'Wrong directory'; exception when insufficient_privilege then null; end;
 rows:=benchmark_workspace('a','preview',b||'{"directory_id":"d"}');
 r:=b||jsonb_build_object('directory_id','d','rows',rows);
 begin perform benchmark_workspace('a','copy',jsonb_set(r,'{rows,0,name}','"stale"'));
   raise exception 'Stale accepted';
 exception when others then if sqlerrm not like 'Selection changed%' then raise; end if; end;
 assert benchmark_workspace('a','open',b)->'organisations'='[]'::jsonb;
 assert benchmark_workspace('a','copy',r)->>'copied'='2';
 assert benchmark_workspace('a','copy',r)->>'skipped'='2';
 org:=benchmark_workspace('a','open',b)->'organisations'->1;
 assert org->'labels'->>0='Sector: Health';
 perform benchmark_workspace('a','organisation',b||org||'{"name":"Local"}');
 begin perform benchmark_workspace('a','organisation',b||org); raise exception 'Stale edit';
 exception when others then if sqlerrm not like 'Organisation changed%' then raise; end if; end;
 perform benchmark_workspace('a','organisation',b||'{"name":"Direct"}');
 draft:=b||'{"name":"2026","segments":[{"name":"North","field":"city","value":"York"}]}'::jsonb
   ||jsonb_build_object('excluded',jsonb_build_array(org->>'id'));
 perform benchmark_workspace('a','edition',draft);
 assert benchmark_workspace('a','open',b)->'editions'->0->'excluded'=draft->'excluded';
end $$;
reset role;
update contacts set role='member' where client_id='a';
set local role authenticated;
do $$ begin
 begin perform benchmark_workspace('a','list'); raise exception 'Member allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update contacts set role='owner' where client_id='a';
update feature_flag_overrides set enabled=false where client_id='a';
set local role authenticated;
do $$ begin
 begin perform benchmark_workspace('a','list'); raise exception 'Flag bypassed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
delete from directory_entries where id in ('e','f');
do $$ begin assert (select count(*) from benchmark_organisations)=3; end $$;
rollback;
