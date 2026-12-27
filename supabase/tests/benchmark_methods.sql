-- Run only via benchmark_fixture.psql in a disposable database.
begin;
do $$ begin
 if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if;
end $$;
create or replace function auth.uid() returns uuid language sql as $$
 select coalesce(current_setting('bench.actor',true),'11111111-1111-1111-1111-111111111111')::uuid $$;
create or replace function public.is_admin() returns boolean language sql as $$ select current_setting('bench.staff',true)='yes' $$;
insert into clients values ('a',true),('b',true);
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into contacts values ('a','11111111-1111-1111-1111-111111111111','manager',false,'Manager'),
 ('a','22222222-2222-2222-2222-222222222222','member',false,'Partner');
set local role authenticated;
do $$
declare
 skill jsonb:='{"kind":"skill","name":"Public facts","body":{"instructions":"Find facts","inputs":[{"name":"url","type":"url"}],"outputs":[{"name":"fact","type":"text"}],"tools":["search"],"timeout":20,"retries":0,"cost":10}}';
 m jsonb:='{"kind":"method","name":"Pilot","body":{"steps":[{"dimension":"Reach","question":"Where?","weight":100,"depends":[],"evidence":"Source","missing":"review"}]}}';
 author jsonb:='{"user":"22222222-2222-2222-2222-222222222222","enabled":true}';
 d jsonb; s jsonb; v jsonb; b jsonb; e jsonb; a jsonb; r jsonb; invalid jsonb;
begin
 perform benchmark_methods('a','author',author);
 perform set_config('bench.actor',author->>'user',true);
 assert not (benchmark_methods('a','library')->>'manager')::boolean;
 begin perform benchmark_workspace('a','list'); raise exception 'Population leak'; exception when insufficient_privilege then null; end;
 begin perform benchmark_methods('b','library'); raise exception 'Tenant leak'; exception when insufficient_privilege then null; end;
 begin perform benchmark_methods('a','author',author); raise exception 'Author escalated'; exception when insufficient_privilege then null; end;
 for invalid in select value from jsonb_array_elements('[{"tools":["shell"]},{"script":"x"},{"timeout":0},{"retries":4},{"cost":-1},{"outputs":[]},{"inputs":[{"name":"a","type":"script"}]}]') loop
   begin perform benchmark_methods('a','publish',jsonb_set(skill,'{body}',(skill->'body')||invalid));raise exception 'Invalid skill accepted';
   exception when others then if sqlerrm='Invalid skill accepted' then raise; end if; end;
 end loop;
 d:=benchmark_methods('a','draft',skill);
 m:=jsonb_set(m,'{body,steps,0,skill}',d->'id');
 begin perform benchmark_methods('a','publish',m); raise exception 'Draft accepted';
 exception when others then if sqlerrm not like 'Choose a published%' then raise; end if; end;
 s:=benchmark_methods('a','publish',skill||jsonb_build_object('base',d->'id'));
 v:=benchmark_methods('a','publish',skill||jsonb_build_object('base',s->'id'));
 assert v->>'version'='2' and s->>'version'='1';
 m:=jsonb_set(m,'{body,steps,0,skill}',s->'id');
 for invalid in select value from jsonb_array_elements('[{"depends":[1]},{"weight":99},{"missing":"guess"},{"dimension":""},{"evidence":""}]') loop
  begin perform benchmark_methods('a','publish',jsonb_set(m,'{body,steps,0}',(m#>'{body,steps,0}')||invalid)); raise exception 'Invalid method accepted';
  exception when others then if sqlerrm='Invalid method accepted' then raise; end if; end;
 end loop;
 perform set_config('bench.staff','yes',true);
 assert (benchmark_methods('b','library')->>'manager')::boolean;
 begin perform benchmark_methods('b','publish',m); raise exception 'Foreign skill accepted';
 exception when others then if sqlerrm not like 'Choose a published%' then raise; end if; end;
 v:=benchmark_methods('a','publish',m);
 perform set_config('bench.staff','no',true);
 perform set_config('bench.actor','11111111-1111-1111-1111-111111111111',true);
 b:=benchmark_workspace('a','create','{"name":"Sample"}');
 e:=benchmark_workspace('a','edition',jsonb_build_object('benchmark_id',b->'id')||'{"name":"2026","segments":[{"name":"UK","field":"country","value":"uk"}]}'::jsonb);
 a:=jsonb_build_object('benchmark',b->'id','edition',e->'id','revision',1,'method',v->'id','members','[]'::jsonb);
 begin perform benchmark_methods('a','preview',a); raise exception 'Empty cohort';
 exception when others then if sqlerrm not like 'Include at least%' then raise; end if; end;
 r:=benchmark_workspace('a','organisation',jsonb_build_object('benchmark_id',b->'id','name','Society','country','UK'));
 begin perform benchmark_methods('a','preview',a); raise exception 'Stale population';
 exception when others then if sqlerrm not like 'Population changed%' then raise; end if; end;
 a:=jsonb_set(a,'{members}',jsonb_build_array(r||'{"revision":1}'::jsonb));
 r:=benchmark_methods('a','preview',a);
 assert r#>>'{segments,0,count}'='1' and r#>>'{skills,0,version}'='1';
 assert benchmark_methods('a','selection',a)->'method'=v->'id';
 begin perform benchmark_methods('a','preview',a||'{"revision":2}'::jsonb); raise exception 'Stale edition';
 exception when others then if sqlerrm not like 'Edition changed%' then raise; end if; end;
 perform benchmark_methods('a','author',author||'{"enabled":false}'::jsonb);
 perform set_config('bench.actor',author->>'user',true);
 begin perform benchmark_methods('a','library'); raise exception 'Revocation failed'; exception when insufficient_privilege then null; end;
end $$;
rollback;
