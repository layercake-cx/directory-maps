begin;
do $$ begin if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if; end $$;
insert into clients values ('a',true),('b',true);
insert into contacts values ('a','11111111-1111-1111-1111-111111111111','owner',false,'Budget owner');
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into ai_models values ('33333333-3333-3333-3333-333333333333','anthropic','test','active');
insert into integrations values (gen_random_uuid(),'b','anthropic','connected','ai');
insert into integration_credentials select id from integrations;
create function pg_temp.ticket() returns jsonb language sql as $$
 insert into benchmark_dispatch_keys default values returning jsonb_build_object('token',token) $$;
do $$
declare
 mid uuid:='33333333-3333-3333-3333-333333333333';
 b uuid; e uuid; o uuid; s uuid; m uuid; cfg jsonb; q jsonb; req jsonb; r uuid; job jsonb; token jsonb; a uuid; receipt jsonb;
begin
 assert benchmark_routes('a')='[]';
 insert into integrations values(gen_random_uuid(),'a','anthropic','connected','ai');
 insert into integration_credentials select id from integrations where client_id='a';
 b:=(benchmark_workspace('a','create','{"name":"Run"}')->>'id')::uuid;
 e:=(benchmark_workspace('a','edition',jsonb_build_object('benchmark_id',b,'name','Pilot','segments','[]'::jsonb))->>'id')::uuid;
 o:=(benchmark_workspace('a','organisation',jsonb_build_object('benchmark_id',b,'name','Original'))->>'id')::uuid;
 s:=(benchmark_methods('a','publish','{"kind":"skill","name":"Facts","body":{"instructions":"Look up history","inputs":[{"name":"organisation","type":"text"}],"outputs":[{"name":"fact","type":"text"}],"tools":["search","model"],"timeout":20,"retries":1,"cost":100}}')->>'id')::uuid;
 m:=(benchmark_methods('a','publish',jsonb_build_object('kind','method','name','Method','body',jsonb_build_object('steps',(
 select jsonb_agg(jsonb_build_object('dimension','A','question','Q','weight',w,'evidence','source','missing','review','skill',s,'depends',dep) order by w)
 from (values (30,'[]'::jsonb),(31,'[]'::jsonb),(39,'[1,2]'::jsonb)) steps(w,dep)
 ))))->>'id')::uuid;
 cfg:=benchmark_methods('a','preview',jsonb_build_object('method',m,'edition',e,'benchmark',b,'revision',1,'members',jsonb_build_array(jsonb_build_object('id',o,'revision',1))));
 req:=jsonb_build_object('preview',cfg,'edition',e,'search',mid);
 begin perform benchmark_execution('a','quote',req);raise exception 'Missing rate';exception when others then if sqlerrm not like 'Choose a connected%' then raise;end if;end;
 insert into benchmark_rates(client_id,model_id,input_pence,output_pence,max_input,search_pence) values('a',mid,1000,1000,3000,1);
 q:=benchmark_execution('a','quote',req);
 assert (q->>'maximum')::int=36;
 update integrations set status='error' where client_id='a';
 begin perform benchmark_execution('a','start',req||q||'{"amount":10}');raise exception 'Disconnected';exception when others then if sqlerrm not like 'Choose a connected%' then raise;end if;end;
 update integrations set status='connected' where client_id='a';
 r:=(benchmark_execution('a','start',req||q||'{"amount":10}')->>'id')::uuid;
 assert benchmark_execution('a','start',req||q||'{"amount":10}')->>'id'=r::text;
 assert (select count(*) from benchmark_tasks)=3;
 perform benchmark_dispatch();
 assert (select count(*) from benchmark_dispatch_keys)=2;
 begin update benchmark_editions set name='Edited' where id=e;raise exception 'Mutable';exception when others then if sqlerrm not like 'Frozen edition%' then raise;end if;end;
 begin perform benchmark_execution('b','status',req);raise exception 'Tenant leak';exception when insufficient_privilege then null;end;
 update benchmark_organisations set name='Changed' where id=o;
 req:=jsonb_build_object('edition',e,'run',r);
 perform benchmark_execution('a','pause',req);
 assert benchmark_worker('claim',pg_temp.ticket())='null'::jsonb;
 perform benchmark_execution('a','resume',req);
 token:=pg_temp.ticket();
 job:=benchmark_worker('claim',token);
 assert job#>>'{subject,name}'='Original';
 begin perform benchmark_worker('claim',token);raise exception 'Replayed';exception when insufficient_privilege then null;end;
 a:=(job->>'attempt')::uuid;
 assert benchmark_worker('claim',pg_temp.ticket())='null'::jsonb;
 assert (select held=6 from benchmark_runs where id=r);
 assert benchmark_worker('dispatch',job)='true'::jsonb;
 assert benchmark_worker('dispatch',job)='false'::jsonb;
 receipt:=jsonb_build_object('attempt',a,'outcome','done','amount',5,'result','{"fields":{"fact":"one"}}'::jsonb);
 perform benchmark_worker('settle',receipt);
 perform benchmark_worker('settle',receipt);
 assert (select spent=5 and held=0 from benchmark_runs where id=r);
 perform benchmark_worker('claim',pg_temp.ticket());
 assert (select state='budget' from benchmark_runs where id=r);
 perform benchmark_execution('a','increase',req||'{"previous":10,"amount":30}');
 perform benchmark_execution('a','resume',req);
 job:=benchmark_worker('claim',pg_temp.ticket());
 update benchmark_attempts set expires=now()-interval '5 minutes' where state='reserved';
 perform benchmark_sweep();
 assert (select held=0 from benchmark_runs where id=r);
 update benchmark_tasks set eligible=now();
 job:=benchmark_worker('claim',pg_temp.ticket());
 assert benchmark_worker('dispatch',job)='true'::jsonb;
 update benchmark_attempts set expires=now()-interval '5 minutes' where state='dispatched';
 perform benchmark_sweep();
 assert (select held=6 and state='reconcile' from benchmark_runs where id=r);
 assert benchmark_worker('claim',pg_temp.ticket())='null'::jsonb;
 perform benchmark_worker('settle',receipt||jsonb_build_object('attempt',job->'attempt'));
 perform benchmark_execution('a','resume',req);
 job:=benchmark_worker('claim',pg_temp.ticket());
 assert jsonb_array_length(job->'prior')=2;
 perform benchmark_execution('a','cancel',req);
 assert benchmark_worker('dispatch',job)='false'::jsonb;
 assert (select state='cancelled' and held=0 and spent=10 from benchmark_runs where id=r);
 -- Synthetic second run to check exhausted retries, blocked dependencies and an empty queue.
 insert into benchmark_editions(benchmark_id,name) values(b,'Retry') returning id into e;
 insert into benchmark_runs(edition_id,client_id,frozen,cap)
  select e,'a',frozen,100 from benchmark_runs where id=r returning id into r;
 insert into benchmark_tasks(run_id,subject,position,dependencies) values(r,o,1,'{}'),(r,o,2,'{1}');
 for i in 1..2 loop
  job:=benchmark_worker('claim',pg_temp.ticket());
  assert benchmark_worker('dispatch',job)='true'::jsonb;
  perform benchmark_worker('settle',jsonb_build_object('attempt',job->'attempt','outcome','retry','amount',1));
  update benchmark_tasks set eligible=now() where run_id=r;
 end loop;
 assert (select state='failed' and spent=2 and held=0 from benchmark_runs where id=r);
 assert exists(select 1 from benchmark_tasks where run_id=r and state='blocked');
 insert into benchmark_editions(benchmark_id,name) values(b,'Empty') returning id into e;
 insert into benchmark_runs(edition_id,client_id,frozen,cap) values(e,'a','{}',100) returning id into r;
 perform benchmark_sweep();
 assert (select state='failed' from benchmark_runs where id=r);
end $$;
rollback;
