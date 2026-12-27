-- Disposable fixture only. Exercise the same authenticated boundary used by both portals.
begin;
do $$ begin if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if; end $$;
insert into clients values ('a',true),('b',true);
insert into contacts values ('a','11111111-1111-1111-1111-111111111111','manager',false,'Manager');
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into directories values ('d','a','Members',true);
insert into directory_entries values ('e','d','Society','https://example.org','York','UK',true);
set local role authenticated;
do $$
declare b jsonb; o jsonb; e jsonb; r jsonb; c jsonb; d jsonb; new_id text; scope text;
begin
 b:=jsonb_build_object('benchmark_id',benchmark_workspace('a','create','{"name":"Pilot"}')->>'id');
 r:=benchmark_workspace('a','open',b)->'benchmark';
 assert r->>'display_currency'='GBP';
 perform benchmark_workspace('a','settings',b||r||'{"name":"Updated","purpose":"Test","reporting_language":"cy-GB"}');
 b:=b||'{"revision":2}';
 begin perform benchmark_workspace('b','duplicate',b||'{"scope":"settings","name":"Wrong"}');
  raise exception 'Tenant leak'; exception when insufficient_privilege then null; end;
 o:=benchmark_workspace('a','organisation',b||'{"name":"First"}');
 e:=benchmark_workspace('a','edition',b||jsonb_build_object('name','Study','segments','[]'::jsonb,'included',jsonb_build_array(o->'id')));
 perform benchmark_workspace('a','organisation',b||'{"name":"Second"}');
 perform benchmark_workspace('a','copy',b||jsonb_build_object('directory_id','d','rows',benchmark_workspace('a','preview',b||'{"directory_id":"d"}')));
 assert benchmark_workspace('a','open',b)#>'{editions,0,included}'=jsonb_build_array(o->'id');
 assert benchmark_workspace('a','list')#>>'{0,organisation_count}'='3';
 b:=b||jsonb_build_object('edition_id',e->'id');
 perform benchmark_workspace('a','duplicate_edition',b||'{"name":"Study 2"}');
 assert benchmark_workspace('a','open',b)#>'{editions,0,included}'=jsonb_build_array(o->'id');
 foreach scope in array array['settings','organisations','edition'] loop
  c:=benchmark_workspace('a','duplicate',b||jsonb_build_object('name','Copy','scope',scope));
  d:=benchmark_workspace('a','open',jsonb_build_object('benchmark_id',c->'id'));
  assert d#>>'{benchmark,reporting_language}'='cy-GB';
  assert jsonb_array_length(d->'organisations')=(case when scope='settings' then 0 else 3 end);
  assert jsonb_array_length(d->'editions')=(case when scope='edition' then 1 else 0 end);
  if scope='edition' then
   new_id:=d#>>'{organisations,0,id}';
   assert new_id<>o->>'id' and d#>'{editions,0,included}'=jsonb_build_array(new_id);
   assert d#>>'{editions,0,frozen}'='false';
   begin perform benchmark_workspace('a','duplicate_edition',b||jsonb_build_object('name','Leak','edition_id',c->'edition_id'));
    raise exception 'Foreign edition'; exception when insufficient_privilege then null; end;
   begin perform benchmark_workspace('a','edition',b||jsonb_build_object('name','Leak','segments','[]'::jsonb,'included',jsonb_build_array(new_id)));
    raise exception 'Foreign member'; exception when others then if sqlerrm<>'Invalid population' then raise; end if; end;
  end if;
 end loop;
 perform benchmark_workspace('a','archive',b);
 begin perform benchmark_workspace('a','organisation',b||'{"name":"Forbidden"}'); raise exception 'Archive bypass';
 exception when others then if sqlerrm not like 'Restore this%' then raise; end if; end;
 assert jsonb_array_length(benchmark_workspace('a','open',b)->'editions')=2;
 perform benchmark_workspace('a','restore',b||'{"revision":3}');
end $$;
reset role;
-- A frozen edition must copy only its original subjects, without its run or validation.
do $$
declare b uuid; e uuid; o uuid; r uuid; mid uuid; d jsonb; copy_id uuid;
begin
 select id into b from benchmarks where name='Updated';
 select id into e from benchmark_editions where benchmark_id=b and name='Study';
 select id into o from benchmark_organisations where benchmark_id=b and name='Second';
 insert into benchmark_definitions(client_id,kind,root_id,version,published,name,body)
 values('a','method',gen_random_uuid(),1,true,'Study method','{}') returning id into mid;
 insert into benchmark_runs(edition_id,client_id,frozen,cap)
 values(e,'a',jsonb_build_object('subjects',jsonb_build_array(jsonb_build_object('id',o)),
  'preview',jsonb_build_object('method',mid)),10) returning id into r;
 begin perform benchmark_workspace('a','archive',jsonb_build_object('benchmark_id',b,'revision',4));
  raise exception 'Live archive'; exception when others then if sqlerrm not like 'Finish or cancel%' then raise; end if; end;
 update benchmark_runs set state='review' where id=r;
 perform benchmark_workspace('a','archive',jsonb_build_object('benchmark_id',b,'revision',4));
 begin insert into benchmark_reviewers(run_id,user_id) values(r,gen_random_uuid()); raise exception 'Review bypass';
 exception when others then if sqlerrm not like 'Restore this%' then raise; end if; end;
 d:=benchmark_workspace('a','duplicate',jsonb_build_object('benchmark_id',b,'revision',5,'scope','edition','name','Frozen copy','edition_id',e));
 copy_id:=(d->>'edition_id')::uuid;
 assert (select copied_method_id=mid from benchmark_editions where id=copy_id);
 assert (select array_agg(x.name) from benchmark_organisations x join benchmark_editions y on y.benchmark_id=x.benchmark_id
  where y.id=copy_id and not(x.id=any(y.excluded)))=array['Second'];
 assert not exists(select 1 from benchmark_runs where edition_id=copy_id);
 assert not exists(select 1 from benchmark_method_previews where edition_id=copy_id);
end $$;
rollback;
