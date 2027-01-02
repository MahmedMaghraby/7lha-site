-- ============================================================
-- الحسابات في حلّها: بروفايل الطالب، مواده، وربط إجاباته القديمة.
--
-- يُشغّل مرة واحدة في Supabase -> SQL Editor. آمن لو اشتغل تاني.
--
-- اللي بيعمله، بالكلام العادي:
--   1. profiles: صف لكل مستخدم في auth.users. الاسم والموبايل والسنة
--      والشعبة. الموبايل هنا للتواصل، مش هوية الدخول: الدخول إيميل
--      وباسورد، لأن التسجيل بالموبايل في سوبابيز لازمه OTP والـSMS
--      محدود على الخطة المجانية.
--   2. user_subjects: المواد اللي الطالب اختارها.
--   3. attempts.user_id: عمود جديد جنب user_key. الضيف بيفضل بـuser_key
--      زي ما هو، والمسجل بيتربط بـuser_id.
--   4. claim_attempts: أول ما الطالب يسجل، إجاباته اللي على الجهاز
--      بتتنقل لحسابه مرة واحدة. اللي حل ٢٠ سؤال قبل ما يسجل مش المفروض
--      يخسرهم.
--
-- اللي ما بيعملهوش: مفيش دفع، مفيش صلاحيات جديدة على المحتوى، ومفيش
-- قراءة لإجابات حد تاني. الزائر بيفضل يحل ويشوف الحل زي ما هو.
-- ============================================================

-- 1. البروفايل
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text,
  phone      text,
  year       text,
  track      text check (track in ('science-bio', 'science-math', 'arts')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: own row read"   on public.profiles;
drop policy if exists "profiles: own row insert" on public.profiles;
drop policy if exists "profiles: own row update" on public.profiles;

create policy "profiles: own row read"   on public.profiles for select using (auth.uid() = id);
create policy "profiles: own row insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: own row update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- 2. المواد اللي الطالب اختارها
create table if not exists public.user_subjects (
  user_id    uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, subject_id)
);

alter table public.user_subjects enable row level security;

drop policy if exists "user_subjects: own rows" on public.user_subjects;
create policy "user_subjects: own rows" on public.user_subjects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. الإجابة بتربط بالحساب لما يكون فيه حساب
alter table public.attempts add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists attempts_user_id_idx on public.attempts (user_id);

-- القراءة: صاحب الصف بس. الإدخال زي ما هو مفتوح للزائر والمسجل.
-- (الـpolicy بتاعة الإدخال موجودة من قبل كده؛ مش بنلمسها هنا.)
drop policy if exists "attempts: own rows read" on public.attempts;
create policy "attempts: own rows read" on public.attempts for select using (auth.uid() is not null and auth.uid() = user_id);

-- 3b. الصلاحيات. RLS بتقرر أي صف، والـgrant بيقرر أصلاً هل الدور يقدر
-- يلمس الجدول. من غير السطور دي، الجداول الجديدة بترجع 42501 «permission
-- denied» للمستخدم المسجل حتى لو الـpolicy بتاعته صح — وده اللي حصل فعلاً
-- في أول تجربة تسجيل.
grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.user_subjects to authenticated;
grant select on public.attempts to authenticated;
grant insert on public.attempts to anon, authenticated;

-- 4. نقل إجابات الجهاز لحساب الطالب، مرة واحدة
create or replace function public.claim_attempts(local_key text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  moved integer;
begin
  if auth.uid() is null then
    return 0;
  end if;
  update public.attempts
     set user_id = auth.uid()
   where user_key = local_key
     and user_id is null;
  get diagnostics moved = row_count;
  return moved;
end;
$$;

revoke all on function public.claim_attempts(text) from public;
grant execute on function public.claim_attempts(text) to authenticated;

-- 5. البروفايل بيتعمل لوحده أول ما المستخدم يدخل
create or replace function public.ensure_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.ensure_profile();
