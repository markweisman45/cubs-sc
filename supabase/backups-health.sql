-- Weekly cloud backup + health check (Dec 2026, director review)
-- Every Sunday 02:10 Chicago (08:10 UTC) the whole cloud store (cubs_sc_data + athlete_programs)
-- is copied into public.cubs_sc_backups. The newest 6 copies are kept (only old BACKUP rows are
-- removed — never live data). Restoring is done by hand with Mark's OK.
-- coach_health() lets the signed-in coach see, on the Today screen, whether the nightly
-- auto-log job and the weekly backup actually ran.

create table if not exists public.cubs_sc_backups (
  id bigserial primary key,
  taken_at timestamptz not null default now(),
  data_rows jsonb not null,
  program_rows jsonb not null
);
alter table public.cubs_sc_backups enable row level security;   -- no policies: only the functions below touch it
revoke all on public.cubs_sc_backups from anon, authenticated;

create or replace function public.backup_cloud()
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $$
declare new_id bigint;
begin
  insert into public.cubs_sc_backups (data_rows, program_rows)
  values (
    coalesce((select jsonb_agg(to_jsonb(d)) from public.cubs_sc_data d), '[]'::jsonb),
    coalesce((select jsonb_agg(to_jsonb(p)) from public.athlete_programs p), '[]'::jsonb)
  ) returning id into new_id;
  delete from public.cubs_sc_backups where id not in (select id from public.cubs_sc_backups order by taken_at desc limit 6);
  return new_id;
end $$;
revoke all on function public.backup_cloud() from public, anon, authenticated;

create or replace function public.coach_health()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'autolog', (select jsonb_build_object('at', d.start_time, 'status', d.status)
                from cron.job_run_details d join cron.job j on j.jobid = d.jobid
                where j.jobname = 'auto-complete-sessions' order by d.start_time desc limit 1),
    'backup', (select jsonb_build_object('at', max(taken_at), 'n', count(*)) from public.cubs_sc_backups),
    'db_mb', round(pg_database_size(current_database()) / 1048576.0)
  );
end $$;
revoke all on function public.coach_health() from public, anon;
grant execute on function public.coach_health() to authenticated;

select cron.unschedule('weekly-backup') where exists (select 1 from cron.job where jobname = 'weekly-backup');
select cron.schedule('weekly-backup', '10 8 * * 0', 'select public.backup_cloud()');
