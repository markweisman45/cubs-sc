-- End-of-day auto-log (Dec 2026, Mark's rule)
-- If an athlete checks off ANY set on a day but never taps Finish, the whole session is logged
-- as done ("as written") once that day is over in Chicago. RPE / minutes stay blank and the day
-- is marked auto:true, so it counts for completion but adds no session load.
--
-- The job only writes the day record (day:W-D with auto + autoFill). The athlete page fills every
-- set at the prescribed numbers (sets marked auto:true) the next time his link opens, because the
-- prescription (sets per week, loads, reps) is worked out in program.html.
--
-- Applies to sets checked on or after 2026-12-14 (the day the rule started) so older blocks keep
-- the compliance they had.

create extension if not exists pg_cron;

create or replace function public.auto_complete_sessions()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  r record; s record;
  newlog jsonb; changed boolean; n integer := 0;
  today date := (now() at time zone 'America/Chicago')::date;
  rule_start bigint := (extract(epoch from timestamptz '2026-12-14 00:00 America/Chicago') * 1000)::bigint;
  w integer; d integer; dayobj jsonb; trained date;
begin
  for r in select id, pb_state, completion_log from public.athlete_programs
           where jsonb_typeof(completion_log) = 'object' loop
    newlog := r.completion_log; changed := false;
    for s in
      select split_part(e.key, '-', 1) || '-' || split_part(e.key, '-', 2) as wd, max((e.value->>'t')::bigint) as last_t
      from jsonb_each(r.completion_log) e
      where e.key ~ '^\d+-\d+-\d+-\d+-\d+$' and (e.value->>'done') = 'true' and (e.value->>'t') ~ '^\d+$'
      group by 1
    loop
      if coalesce(newlog->('day:' || s.wd)->>'done', 'false') = 'true' then continue; end if;
      if s.last_t < rule_start then continue; end if;
      trained := (to_timestamp(s.last_t / 1000.0) at time zone 'America/Chicago')::date;
      if trained >= today then continue; end if;   -- his day isn't over yet
      w := split_part(s.wd, '-', 1)::int; d := split_part(s.wd, '-', 2)::int;
      dayobj := r.pb_state->'weekData'->w->'days'->d;
      newlog := newlog || jsonb_build_object('day:' || s.wd, jsonb_build_object(
        'done', true, 'auto', true, 'autoFill', true,
        'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
        'date', to_char(trained, 'YYYY-MM-DD'), 't', s.last_t,
        'week', w + 1, 'day', dayobj->'day', 'dayLabel', coalesce(dayobj->>'label', ''),
        'note', '', 'rpe', null, 'min', null, 'pain', null));
      changed := true; n := n + 1;
    end loop;
    if changed then
      update public.athlete_programs set completion_log = newlog, completion_updated_at = now() where id = r.id;
    end if;
  end loop;
  return n;
end $$;

revoke all on function public.auto_complete_sessions() from public, anon, authenticated;

-- Athlete saves now MERGE into the stored log instead of replacing it, so an auto-logged day
-- isn't wiped by a phone that still had the link open from before midnight. The athlete page
-- never deletes log entries (un-checking sets done:false), so merging loses nothing.
create or replace function public.athlete_save_log(tok text, pid text, log jsonb)
returns json
language plpgsql
security definer
set search_path to 'public'
as $$
declare r json;
begin
  update public.athlete_programs
     set completion_log = (case when jsonb_typeof(completion_log) = 'object' then completion_log else '{}'::jsonb end) || log,
         completion_updated_at = now()
   where id::text = pid and athlete = public.athlete_link_athlete(tok)
  returning json_build_object('updated_at', updated_at) into r;
  if r is null then raise exception 'not allowed'; end if;
  return r;
end $$;

-- 00:05 Chicago in winter (06:05 UTC; 01:05 in summer) — right after his day ends
select cron.unschedule(jobid) from cron.job where jobname = 'auto-complete-sessions';
select cron.schedule('auto-complete-sessions', '5 6 * * *', 'select public.auto_complete_sessions()');
