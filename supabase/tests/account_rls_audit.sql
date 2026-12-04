-- Run after the migration in your Supabase SQL Editor.
-- This is a structural audit, NOT a replacement for actual two-account RLS tests.
do $$
declare v_table text;
begin
  foreach v_table in array array[
    'byteclub_progress_events','byteclub_topic_confidence',
    'byteclub_daily_results','byteclub_student_settings'
  ] loop
    if not exists (
      select 1 from pg_catalog.pg_class t
      join pg_catalog.pg_namespace n on n.oid=t.relnamespace
      where n.nspname='public' and t.relname=v_table and t.relrowsecurity
    ) then
      raise exception 'RLS missing for table %', v_table;
    end if;
    if exists (
      select 1 from information_schema.role_table_grants
      where table_schema='public' and table_name=v_table and grantee='anon'
    ) then
      raise exception 'Anonymous grants must not be present for %', v_table;
    end if;
    if not exists (
      select 1 from pg_catalog.pg_policies
      where schemaname='public' and tablename=v_table and roles @> array['authenticated']::name[]
    ) then
      raise exception 'Missing authenticated owner policies for %', v_table;
    end if;
  end loop;
end $$;

-- The test MUST continue in a staging project with two real verified accounts:
-- A: insert, read, update own confidence, read own daily; reject B's rows.
-- B: insert, read, update own confidence, read own daily; reject A's rows.
-- Anon: cannot SELECT, INSERT, UPDATE or DELETE any table.
-- Verify that event UPDATE is forbidden even for the owner.
-- Delete A's account, then confirm A's event/confidence/daily/settings rows
-- are gone by ON DELETE CASCADE, without affecting B.
