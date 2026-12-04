-- Byte Club student progress storage — Supabase SQL Editor migration v1
-- APPLY TO A NEW PROJECT AFTER DPO/SAFEGUARDING APPROVAL.
-- Only progress metadata, no student names, answers, code or AI chat.
-- No service-role key is used by the web app. Do not disable RLS.
begin;

create table if not exists public.byteclub_progress_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null,
  at timestamptz not null,
  course text not null,
  topic_id text not null default '',
  kind text not null,
  correct smallint not null,
  source text not null,
  primary key (user_id,event_id),
  constraint byteclub_event_course check (course in ('GCSE Edexcel','GCSE OCR','GCSE AQA','OCR A Level')),
  constraint byteclub_event_topic check (
    topic_id='' or
    (course='GCSE Edexcel' and topic_id in ('1','2','3','4','5','6')) or
    (course='GCSE OCR' and topic_id in ('11','12','13','14','15','16','21','22','23','24','25')) or
    (course='GCSE AQA' and topic_id in ('1','2','3','4','5','6','7','8')) or
    (course='OCR A Level' and topic_id in ('0','1','2','3','4','5','6','7','8','9','10','11'))
  ),
  constraint byteclub_event_valid_kind check (
    (kind='question' and source in
      ('gcse-quiz','ocr-quiz','aqa-quiz','a-level-bank','a-level-check','daily-byte')) or
    (kind='coding' and source='python-lab') or
    (kind='written' and source='exam-practice' and correct=0) or
    (kind='completed' and source='unit-complete')
  ),
  constraint byteclub_event_result check (correct in (0,1)),
  constraint byteclub_event_date check (at >= '2025-01-01'::timestamptz)
);
create index if not exists byteclub_event_user_date_idx
  on public.byteclub_progress_events(user_id,at desc);

create table if not exists public.byteclub_topic_confidence (
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null,
  topic_id text not null,
  level text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id,course,topic_id),
  constraint byteclub_confidence_course check (course in ('GCSE Edexcel','GCSE OCR','GCSE AQA','OCR A Level')),
  constraint byteclub_confidence_topic check (
    (course='GCSE Edexcel' and topic_id in ('1','2','3','4','5','6')) or
    (course='GCSE OCR' and topic_id in ('11','12','13','14','15','16','21','22','23','24','25')) or
    (course='GCSE AQA' and topic_id in ('1','2','3','4','5','6','7','8')) or
    (course='OCR A Level' and topic_id in ('0','1','2','3','4','5','6','7','8','9','10','11'))
  ),
  constraint byteclub_confidence_level check (level in ('need','developing','confident'))
);

create table if not exists public.byteclub_daily_results (
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null,
  day date not null,
  score smallint not null,
  total smallint not null default 8,
  updated_at timestamptz not null default now(),
  primary key (user_id,course,day),
  constraint byteclub_daily_course check (course in ('GCSE Edexcel','GCSE OCR','GCSE AQA','OCR A Level')),
  constraint byteclub_daily_score check (total=8 and score between 0 and 8),
  constraint byteclub_daily_date check (day >= '2025-01-01'::date)
);

create table if not exists public.byteclub_student_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_course text not null default 'GCSE Edexcel',
  updated_at timestamptz not null default now(),
  constraint byteclub_settings_course check (preferred_course in ('GCSE Edexcel','GCSE OCR','GCSE AQA','OCR A Level'))
);

alter table public.byteclub_progress_events enable row level security;
alter table public.byteclub_topic_confidence enable row level security;
alter table public.byteclub_daily_results enable row level security;
alter table public.byteclub_student_settings enable row level security;

-- Explicitly deny access to anonymous clients, even if schema grants change.
revoke all on table public.byteclub_progress_events from public, anon, authenticated;
revoke all on table public.byteclub_topic_confidence from public, anon, authenticated;
revoke all on table public.byteclub_daily_results from public, anon, authenticated;
revoke all on table public.byteclub_student_settings from public, anon, authenticated;

grant select, insert, delete on table public.byteclub_progress_events to authenticated;
grant select, insert, update, delete on table public.byteclub_topic_confidence to authenticated;
grant select, insert, update, delete on table public.byteclub_daily_results to authenticated;
grant select, insert, update, delete on table public.byteclub_student_settings to authenticated;

-- Progress events are append-only and immutable. Inserting a duplicate event_id
-- with onConflict + ignoreDuplicates must never overwrite an earlier event.
create policy "Student reads only own progress events"
  on public.byteclub_progress_events for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Student inserts only own progress events"
  on public.byteclub_progress_events for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Student deletes only own progress events"
  on public.byteclub_progress_events for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Student reads only own topic confidence"
  on public.byteclub_topic_confidence for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Student inserts only own topic confidence"
  on public.byteclub_topic_confidence for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Student updates only own topic confidence"
  on public.byteclub_topic_confidence for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Student deletes only own topic confidence"
  on public.byteclub_topic_confidence for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Student reads only own Daily Byte results"
  on public.byteclub_daily_results for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Student inserts only own Daily Byte results"
  on public.byteclub_daily_results for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Student updates only own Daily Byte results"
  on public.byteclub_daily_results for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Student deletes only own Daily Byte results"
  on public.byteclub_daily_results for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Student reads only own settings"
  on public.byteclub_student_settings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Student inserts only own settings"
  on public.byteclub_student_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Student updates only own settings"
  on public.byteclub_student_settings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Student deletes only own settings"
  on public.byteclub_student_settings for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;

-- Retention: activate this schedule ONLY after reviewing agreed retention terms,
-- pg_cron availability and the legal/privacy basis with the DPO. Without it,
-- cloud event rows are NOT automatically purged at 365 days.
-- create extension if not exists pg_cron with schema pg_catalog;
-- select cron.schedule('byteclub-events-365-days','15 3 * * *',
--   $$delete from public.byteclub_progress_events where at < now()-interval '365 days'$$);
