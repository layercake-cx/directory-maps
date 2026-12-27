begin;
do $$ begin if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if; end $$;
create or replace function auth.uid() returns uuid language sql as $$select current_setting('bench.actor')::uuid$$;
create table auth.users(id uuid,email text,email_confirmed_at timestamptz);
insert into auth.users values('44444444-4444-4444-4444-444444444444','rep@example.org',now());
select set_config('bench.actor','11111111-1111-1111-1111-111111111111',true);
insert into clients values('a',true),('b',true);
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into ai_models values ('33333333-3333-3333-3333-333333333333','anthropic','test','active');
insert into integrations values(gen_random_uuid(),'a','anthropic','connected','ai');
insert into integration_credentials select id from integrations;
insert into benchmark_rates(client_id,model_id,input_pence,output_pence,max_input) select 'a',id,100,100,2000 from ai_models;
do $$
declare c text; b uuid; e uuid; r uuid; o uuid; t uuid; ids jsonb:='{}'; snap jsonb; v uuid;
begin
 foreach c in array array['a','b'] loop
 insert into contacts values(c,auth.uid(),'manager',false,'Manager'),(c,'22222222-2222-2222-2222-222222222222','member',false,'Author'),
 (c,'33333333-3333-3333-3333-333333333333','member',false,'Reviewer');
 insert into benchmarks(client_id,name) values(c,'Pilot') returning id into b;
 insert into benchmark_editions(benchmark_id,name) values(b,'Edition') returning id into e;
 insert into benchmark_organisations(benchmark_id,name) values(b,'Org') returning id into o;
 insert into benchmark_runs(client_id,edition_id,cap,state,frozen) values(c,e,10,'review',jsonb_build_object(
 'preview','{"version":1}'::jsonb,'maximum',10,'edition','{"segments":[]}'::jsonb,
 'subjects',jsonb_build_array(jsonb_build_object('id',o,'name','Org')),
 'steps',jsonb_build_array(jsonb_build_object('maximum',10,'skill','{"retries":1}'::jsonb,'step','{"weight":100,"dimension":"Access"}'::jsonb,'route',benchmark_routes(c)->0)))) returning id into r;
 insert into benchmark_tasks(run_id,subject,position,dependencies,state) values(r,o,1,'{}','done') returning id into t;
 insert into benchmark_decisions(task_id,revision,disposition,score,rationale,confidence,links) values(t,1,'scored',70,'Private finding','high','[]');
 insert into benchmark_reviewers(run_id,user_id) select r,user_id from contacts where client_id=c and role='member';
 snap:=benchmark_report_payload(r);
 insert into benchmark_report_versions(run_id,version,inputs,output,digest) values(r,1,snap->'inputs',snap->'output',encode(sha256(convert_to(snap::text,'UTF8')),'hex')) returning id into v;
 insert into benchmark_approvals(report_id,digest) select id,digest from benchmark_report_versions where id=v;
 insert into benchmark_organisations(benchmark_id,name) values(b,'New entrant');
 ids:=ids||jsonb_build_object(c,jsonb_build_object('client',c,'run',r,'subject',o,'purpose','Quality assurance','baseline',v));
 end loop;
 perform set_config('bench.ids',ids::text,true);
end $$;
set local role authenticated;
do $$
declare mgr text:='11111111-1111-1111-1111-111111111111'; author text:='22222222-2222-2222-2222-222222222222';
 checker text:='33333333-3333-3333-3333-333333333333'; participant text:='44444444-4444-4444-4444-444444444444';
 ids jsonb:=current_setting('bench.ids')::jsonb; c text; q jsonb; res jsonb; original jsonb;
begin
 begin perform * from benchmark_individual_reports;raise exception 'Direct read';exception when insufficient_privilege then null;end;
 begin insert into benchmark_access_grants default values;raise exception 'Direct write';exception when insufficient_privilege then null;end;
 foreach c in array array['a','b'] loop
 q:=ids->c;
 perform set_config('bench.actor',author,true);
 perform benchmark_delivery('compose',q||jsonb_build_object('recommendations','Private-'||c));
 q:=q||jsonb_build_object('report',benchmark_delivery('versions',q)#>'{versions,0,id}');
 begin perform benchmark_delivery('approve',q);raise exception 'Self approval';exception when raise_exception then if sqlerrm not like 'Independent%' then raise;end if;end;
 perform set_config('bench.actor',participant,true);
 begin perform benchmark_delivery('open',q);raise exception 'Draft leaked';exception when insufficient_privilege then null;end;
 perform set_config('bench.actor',checker,true);
 perform benchmark_delivery('approve',q);
 perform set_config('bench.actor',mgr,true);
 begin perform benchmark_delivery('download',q);raise exception 'Staff leak';exception when insufficient_privilege then null;end;
 perform benchmark_delivery('grant',q||jsonb_build_object('user',participant,'email','rep@example.org','verification','Confirmed directly','expires',now()+interval '1 day'));
 q:=q||jsonb_build_object('grant',benchmark_delivery('manage',q)#>'{reports,0,grants,0,id}');
 ids:=ids||jsonb_build_object(c,q);
 end loop;
 perform set_config('bench.actor',participant,true);
 assert jsonb_array_length(benchmark_delivery('mine'))=2;
 assert benchmark_delivery('open',ids->'a')->>'recommendations'='Private-a';
 begin perform benchmark_delivery('open',(ids->'a')||'{"client":"b"}');raise exception 'Wrong customer';exception when insufficient_privilege then null;end;
 perform set_config('bench.actor',mgr,true);
 q:=ids->'a';
 perform benchmark_delivery('revoke',q);
 original:=benchmark_review('a','reports',q);
 res:=benchmark_delivery('manage',q);
 perform benchmark_delivery('later',q||jsonb_build_object('subject',res#>'{entrants,0,id}','revision',1,'cost',10));
 assert benchmark_review('a','reports',q)=original;
 perform set_config('bench.actor',participant,true);
 begin perform benchmark_delivery('download',q);raise exception 'Revoked download';exception when insufficient_privilege then null;end;
 assert benchmark_delivery('download',ids->'b')->>'recommendations'='Private-b';
 perform set_config('bench.ids',ids::text,true);
end $$;
reset role;
-- Exercise dispatch suppression, settlement and the entire separate assessment.
do $$
declare late uuid; parent uuid; sid uuid; req jsonb; ticket jsonb; job jsonb; snap jsonb; val jsonb;
begin
 select l.run_id,l.subject,v.run_id into strict late,sid,parent from benchmark_later_assessments l join benchmark_report_versions v on v.id=l.baseline;
 snap:=benchmark_report_payload(parent);
 insert into benchmark_dispatch_keys default values returning jsonb_build_object('token',token) into ticket;
 job:=benchmark_worker('claim',ticket);
 assert job#>>'{subject,name}'='New entrant';
 update feature_flag_overrides set enabled=false where client_id='a';
 assert benchmark_worker('dispatch',job)='false'::jsonb;
 assert (select state='paused' and held=0 from benchmark_runs where id=late);
 update feature_flag_overrides set enabled=true where client_id='a';
 perform set_config('bench.actor','11111111-1111-1111-1111-111111111111',true);
 select jsonb_build_object('edition',edition_id,'run',id,'client','a','subject',sid,'purpose','Quality assurance') into req from benchmark_runs where id=late;
 perform benchmark_execution('a','resume',req);
 update benchmark_tasks set eligible=now() where run_id=late;
 insert into benchmark_dispatch_keys default values returning jsonb_build_object('token',token) into ticket;
 job:=benchmark_worker('claim',ticket);
 assert benchmark_worker('dispatch',job)='true'::jsonb;
 perform benchmark_worker('settle',jsonb_build_object('attempt',job->'attempt','outcome','done','amount',3,'result','{"sources":["https://example.org"],"capturedAt":"2026-12-26T10:00:00Z"}'::jsonb));
 assert (select state='review' and spent=3 and held=0 from benchmark_runs where id=late);
 insert into benchmark_reviewers(run_id,user_id) select late,user_id from contacts where role='member' and client_id='a';
 perform set_config('bench.actor','22222222-2222-2222-2222-222222222222',true);
 perform benchmark_review('a','decide',req||jsonb_build_object('task',(select id from benchmark_tasks where run_id=late),'revision',0,
  'score',75,'confidence','high','links','["supports"]'::jsonb,'disposition','scored','rationale','Later assessment'));
 perform benchmark_delivery('compose',req||'{"recommendations":"Keep up the work"}');
 val:=benchmark_delivery('versions',req);
 assert val#>>'{reference,version}'='1';
 req:=req||jsonb_build_object('report',val#>'{versions,0,id}');
 perform set_config('bench.actor','33333333-3333-3333-3333-333333333333',true);
 perform benchmark_delivery('approve',req);
 perform set_config('bench.actor','44444444-4444-4444-4444-444444444444',true);
 begin perform benchmark_delivery('open',req);raise exception 'Guessed report';exception when insufficient_privilege then null;end;
 perform set_config('bench.actor','11111111-1111-1111-1111-111111111111',true);
 perform benchmark_delivery('grant',req||jsonb_build_object('user','44444444-4444-4444-4444-444444444444','email','rep@example.org','verification','Confirmed directly','expires',now()+interval '1 day'));
 perform set_config('bench.actor','44444444-4444-4444-4444-444444444444',true);
 assert (benchmark_delivery('open',req)->>'score')::numeric=75;
 assert benchmark_report_payload(parent)=snap;
end $$;
update benchmark_access_grants set expires_at=now()-interval '1 day' where revoked_at is null;
do $$ begin
 assert benchmark_delivery('mine')='[]';
 assert (select count(*) from benchmark_later_assessments)=1;
 assert exists(select from benchmark_review_events where action='download');
 perform set_config('bench.actor','11111111-1111-1111-1111-111111111111',true);
 perform benchmark_delivery('archive',current_setting('bench.ids')::jsonb->'b');
 assert exists(select from benchmark_individual_reports where archived_at is not null);
end $$;
rollback;
