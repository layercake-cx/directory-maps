begin;
do $$ begin if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if; end $$;
insert into clients values ('a',true),('b',true);
insert into contacts values ('a',auth.uid(),'member',false,'Author'),('b',auth.uid(),'owner',true,'Owner');
insert into feature_flag_overrides values ('benchmarks','a',true),('benchmarks','b',true);
insert into benchmark_authors(client_id,user_id) values('a',auth.uid());
set local role authenticated;
do $$
declare doc jsonb:='{"kind":"research","name":"Study","filename":"study.md","markdown":"## Expected output\n- name"}';
 v jsonb; second jsonb; bad jsonb; k text;
begin
 begin perform * from benchmark_resource_versions; raise exception 'Direct read'; exception when insufficient_privilege then null; end;
 v:=benchmark_library('a','upload',doc);
 assert benchmark_library('a','list')#>>'{0,uploader}'='Author';
 assert not (benchmark_library('a','list')->0 ? 'markdown');
 assert benchmark_library('b','history',v)='[]'::jsonb;
 foreach k in array array['read','archive','upload'] loop
  begin perform benchmark_library('b',k,doc||v); raise exception 'Tenant leak'; exception when insufficient_privilege then null; end;
 end loop;
 doc:=doc||v||jsonb_build_object('base',v->'id');
 for bad in select value from jsonb_array_elements('[{"filename":"skills.zip"},{"markdown":"Missing heading"},{"markdown":"## Output\n "},{"kind":"segment"}]')
  union all select jsonb_build_object('markdown',repeat('x',262145)) loop
  begin perform benchmark_library('a','upload',doc||bad); raise exception 'Accepted invalid input';
  exception when others then if sqlerrm='Accepted invalid input' then raise; end if; end;
 end loop;
 second:=benchmark_library('a','upload',doc||'{"markdown":"## Output\r\n- activity"}');
 assert second->>'version'='2' and jsonb_array_length(benchmark_library('a','list'))=1;
 assert jsonb_array_length(benchmark_library('a','history',v))=2;
 begin perform benchmark_library('a','upload',doc); raise exception 'Stale write';
 exception when others then if sqlerrm not like 'Version changed%' then raise; end if; end;
 doc:=doc||jsonb_build_object('base',second->'id');
 perform benchmark_library('a','archive',doc);
 assert benchmark_library('a','read',v)->>'markdown'=doc->>'markdown';
 begin perform benchmark_library('a','upload',doc); raise exception 'Archived write';
 exception when others then if sqlerrm not like 'Choose an active%' then raise; end if; end;
 perform benchmark_library('a','restore',doc);
 foreach k in array array['methodology','individual','segment','global'] loop
  perform benchmark_library('a','upload',jsonb_build_object('name',k,'kind',k,'filename','notes.md','markdown','Instructions'));
 end loop;
 assert jsonb_array_length(benchmark_library('a','list'))=5;
end $$;
reset role;
delete from benchmark_authors where client_id='a' and user_id=auth.uid();
set local role authenticated;
do $$ begin
 begin perform benchmark_library('a','list'); raise exception 'Revoked author'; exception when insufficient_privilege then null; end;
end $$;
rollback;
