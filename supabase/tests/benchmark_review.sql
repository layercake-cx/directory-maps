begin;
do $$ begin if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if; end $$;
create or replace function auth.uid() returns uuid language sql as $$select current_setting('bench.actor')::uuid$$;
select set_config('bench.actor','11111111-1111-1111-1111-111111111111',true);
insert into clients values('a',true),('b',true);
insert into contacts values('a',auth.uid(),'manager',false,'Manager'),('a','22222222-2222-2222-2222-222222222222','member',false,'Reviewer');
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into benchmarks(id,client_id,name) values('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','a','Pilot');
insert into benchmark_editions(id,benchmark_id,name) values('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','2026');
insert into benchmark_runs(id,edition_id,client_id,cap,state,frozen)
select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee','a',100,'review',jsonb_build_object(
 'preview','{"version":2}'::jsonb,
 'edition','{"segments":[{"name":"West","field":"city","value":"York"},{"name":"Trade","field":"labels","value":"Trade"}]}'::jsonb,
 'steps','[{"step":{"dimension":"Reach","question":"Public?","weight":50,"missing":"exclude"}},{"step":{"dimension":"Reach","question":"Access?","weight":50,"missing":"zero"}}]'::jsonb,
 'subjects',jsonb_agg(jsonb_build_object('id',lpad(i::text,32,'0')::uuid,'name','Private-'||i,'city',case when i<6 then 'York' end,'labels',case when i<7 then '["Trade"]'::jsonb else '[]'::jsonb end)))
 from generate_series(1,12) i;
insert into benchmark_tasks(run_id,subject,position,dependencies,state,result)
select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',lpad(i::text,32,'0')::uuid,n,'{}','done',
 '{"sources":["https://example.org/a","https://example.org/b"],"capturedAt":"2026-12-20T10:00:00Z","fields":{"fact":"Private finding"},"captures":[{"excerpt":"Public text"},{"excerpt":"Different account"}]}'::jsonb
 from generate_series(1,12)i cross join generate_series(1,2)n;
set local role authenticated;
do $$
declare
 mgr text:='11111111-1111-1111-1111-111111111111'; reviewer text:='22222222-2222-2222-2222-222222222222';
 req jsonb:='{"run":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","purpose":"Quality assurance","subject":"00000000-0000-0000-0000-000000000001"}';
 response jsonb; val jsonb; decision jsonb; draft jsonb; t jsonb; subject jsonb;
begin
 begin perform benchmark_review('a','inspect',req);raise exception 'Manager leaked';exception when insufficient_privilege then null;end;
 perform benchmark_review('a','assign',req||jsonb_build_object('user',reviewer,'enabled',true));
 perform set_config('bench.actor',reviewer,true);
 assert jsonb_array_length(benchmark_review('a','inbox'))=1;
 perform set_config('bench.actor',mgr,true);
 draft:=benchmark_review('a','draft',req||jsonb_build_object('digest',benchmark_review('a','reports',req)->'digest'));
 perform set_config('bench.actor',reviewer,true);
 begin
  perform benchmark_review('a','approve',req||jsonb_build_object('report',draft#>'{history,0,id}','digest',draft->'digest'));
  raise exception 'Unresolved draft approved';
 exception when others then if sqlerrm not like 'Resolve outstanding%' then raise;end if;end;
 begin perform benchmark_review('b','inspect',req);raise exception 'Tenant leak';exception when insufficient_privilege then null;end;
 begin perform benchmark_review('a','subjects',req-'purpose');raise exception 'Missing purpose';exception when others then if sqlerrm not like 'Choose an access%' then raise;end if;end;
 response:=benchmark_review('a','inspect',req);
 assert response->>'issues'='2' and response->>'score' is null;
 assert response#>>'{tasks,0,result,captures,0,excerpt}'='Public text';
 for subject in select value from jsonb_array_elements(benchmark_review('a','subjects',req)) loop
  val:=req||jsonb_build_object('subject',subject->'id');
  for t in select value from jsonb_array_elements(benchmark_review('a','inspect',val)->'tasks') loop
   decision:=val||jsonb_build_object('task',t->'id','revision',0,'disposition','scored','score',case t->>'position' when '1' then 80 else 40 end,
    'links','["supports","contradicts"]'::jsonb,'confidence','medium','rationale','Explained conflict');
   perform benchmark_review('a','decide',decision);
  end loop;
 end loop;
 response:=benchmark_review('a','inspect',req);
 assert (response->>'score')::numeric=60 and (response->>'coverage')::int=2;
 decision:=decision||req||jsonb_build_object('task',response#>'{tasks,0,id}','revision',1,'disposition','missing','score',null);
 perform benchmark_review('a','decide',decision);
 response:=benchmark_review('a','inspect',req);
 assert (response->>'score')::numeric=40 and response->>'denominator'='50' and response->>'coverage'='1';
 begin perform benchmark_review('a','decide',decision);raise exception 'Stale edit accepted';exception when others then if sqlerrm not like 'Review changed%' then raise;end if;end;
 perform benchmark_review('a','decide',decision||jsonb_build_object('task',response#>'{tasks,1,id}'));
 response:=benchmark_review('a','inspect',req);
 assert (response->>'score')::numeric=0 and response->>'coverage'='0';
 perform set_config('bench.actor',mgr,true);
 response:=benchmark_review('a','reports',req);
 assert response#>>'{preview,groups,0,count}'='12' and response#>>'{preview,groups,1,mean}' is null and response#>>'{preview,groups,2,mean}' is null;
 assert response::text not like '%Private%';
 draft:=benchmark_review('a','draft',req||jsonb_build_object('digest',response->'digest'));
 val:=req||jsonb_build_object('report',draft#>'{history,0,id}','digest',draft->'digest');
 perform set_config('bench.actor',reviewer,true);
 perform benchmark_review('a','decide',decision||'{"revision":2,"score":50,"disposition":"scored"}');
 begin perform benchmark_review('a','approve',val);raise exception 'Stale approved';exception when others then if sqlerrm not like 'Draft is stale%' then raise;end if;end;
 perform set_config('bench.actor',mgr,true);
 draft:=benchmark_review('a','draft',req||jsonb_build_object('digest',benchmark_review('a','reports',req)->'digest'));
 val:=req||jsonb_build_object('report',draft#>'{history,0,id}','digest',draft->'digest');
 perform set_config('bench.actor',reviewer,true);
 response:=benchmark_review('a','approve',val);
 assert jsonb_array_length(response->'history')=3 and response#>>'{history,0,reviewer}'=reviewer;
 perform set_config('bench.actor',mgr,true);
 perform benchmark_review('a','assign',req||jsonb_build_object('user',reviewer,'enabled',false));
 perform set_config('bench.actor',reviewer,true);
 begin perform benchmark_review('a','inspect',req);raise exception 'Access after revocation';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin assert exists(select 1 from benchmark_review_events where action='inspect' and purpose='Quality assurance'); end $$;
rollback;
