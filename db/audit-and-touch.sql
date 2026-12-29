-- 2026-12-29 — updated_at بيتحرّك مع أي تعديل، وجدول تدقيق على الأعمدة الحساسة.
-- آمن: مفيش أي تعديل على داتا موجودة. بيتشغّل مرة واحدة، وتشغيله تاني مش بيكسر حاجة.

-- ١) updated_at = now() على أي UPDATE
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_updated_at on public.questions;
create trigger trg_touch_updated_at
  before update on public.questions
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_touch_updated_at on public.papers;
create trigger trg_touch_updated_at
  before update on public.papers
  for each row execute function public.touch_updated_at();

-- ٢) جدول التدقيق: مين غيّر إيه وامتى
create table if not exists public.question_audit (
  id          bigserial primary key,
  question_id uuid        not null,
  column_name text        not null,
  old_value   text,
  new_value   text,
  changed_at  timestamptz not null default now(),
  actor       text
);

create index if not exists question_audit_q_idx on public.question_audit (question_id, changed_at desc);
create index if not exists question_audit_time_idx on public.question_audit (changed_at desc);

create or replace function public.audit_question_change()
returns trigger
language plpgsql
as $$
declare
  who text;
begin
  -- الـactor: المستخدم اللي جوه التوكن، ولو مفيش (service role) بنسجّل الدور.
  begin
    who := coalesce(
      nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
      current_user
    );
  exception when others then
    who := current_user;
  end;

  if new.flagged is distinct from old.flagged then
    insert into public.question_audit (question_id, column_name, old_value, new_value, actor)
    values (new.id, 'flagged', old.flagged::text, new.flagged::text, who);
  end if;

  if new.correct_choice is distinct from old.correct_choice then
    insert into public.question_audit (question_id, column_name, old_value, new_value, actor)
    values (new.id, 'correct_choice', old.correct_choice, new.correct_choice, who);
  end if;

  if new.image is distinct from old.image then
    insert into public.question_audit (question_id, column_name, old_value, new_value, actor)
    values (new.id, 'image', old.image, new.image, who);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_audit_question on public.questions;
create trigger trg_audit_question
  after update on public.questions
  for each row execute function public.audit_question_change();

-- ٣) الأوراق: وجود الـPDF وأي تعديل على الأعمدة الحساسة
create table if not exists public.paper_audit (
  id          bigserial primary key,
  paper_id    uuid        not null,
  column_name text        not null,
  old_value   text,
  new_value   text,
  changed_at  timestamptz not null default now(),
  actor       text
);

create or replace function public.audit_paper_change()
returns trigger
language plpgsql
as $$
declare
  who text;
begin
  begin
    who := coalesce(
      nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub',
      current_user
    );
  exception when others then
    who := current_user;
  end;

  if new.pdf_url is distinct from old.pdf_url then
    insert into public.paper_audit (paper_id, column_name, old_value, new_value, actor)
    values (new.id, 'pdf_url', old.pdf_url, new.pdf_url, who);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_audit_paper on public.papers;
create trigger trg_audit_paper
  after update on public.papers
  for each row execute function public.audit_paper_change();

-- الرجوع (rollback):
-- drop trigger if exists trg_audit_question on public.questions;
-- drop trigger if exists trg_audit_paper on public.papers;
-- drop trigger if exists trg_touch_updated_at on public.questions;
-- drop trigger if exists trg_touch_updated_at on public.papers;
-- drop function if exists public.audit_question_change(), public.audit_paper_change(), public.touch_updated_at();
-- drop table if exists public.question_audit, public.paper_audit;
