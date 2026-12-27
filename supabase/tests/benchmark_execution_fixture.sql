-- Disposable database only, after benchmark_methods.sql.
do $$ begin if current_setting('bench.test_fixture',true) is distinct from 'isolated' then raise exception 'Fixture required'; end if; end $$;
create role service_role;
create table integrations(id uuid primary key,client_id text,provider text,status text,integration_type text);
create table integration_credentials(integration_id uuid);
create table ai_models(id uuid primary key,provider text,model_id text,status text);
create schema vault;
create view vault.decrypted_secrets as select 'https://fixture.supabase.co'::text decrypted_secret,'project_url'::text name;
create schema net;
create function net.http_post(url text, headers jsonb,body jsonb,timeout_milliseconds int) returns int language sql as $$select 1$$;
create schema cron;
create table cron.job(jobname text,active boolean);
create function cron.schedule(text,text,text) returns void language sql as $$insert into cron.job values($1,true)$$;
create function cron.unschedule(text) returns void language sql as $$delete from cron.job where jobname=$1$$;
