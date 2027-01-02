-- مسار الدفع اليدوي: تحويل على المحفظة ثم تفعيل يدوي من /admin/
-- شغّله مرة واحدة في SQL editor بتاع Supabase. آمن لو اتنفّذ تاني.

-- ١) طلبات الاشتراك: اللي الطالب بيبعته بعد ما يحوّل
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text not null,
  subjects text[] not null default '{}',   -- سلاجات المواد المدفوعة: physics, chemistry...
  amount integer,                          -- بالجنيه، لو الطالب كتبه
  transfer_ref text,                       -- رقم عملية التحويل
  proof_url text,                          -- لينك صورة الإثبات لو اترفعت
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists payment_requests_status_idx on public.payment_requests (status, created_at desc);

-- ٢) الاشتراك المفتوح: صف لكل طالب × مادة
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_slug text not null,
  request_id uuid references public.payment_requests(id) on delete set null,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (user_id, subject_slug)
);
create index if not exists subscriptions_user_idx on public.subscriptions (user_id);

-- ٣) الصلاحيات: الطالب يبعت طلب ويقرا طلباته، ويقرا اشتراكاته. مفيش كتابة مباشرة
--    على subscriptions — التفعيل بيتم من /admin/ بحساب الأدمن.
alter table public.payment_requests enable row level security;
alter table public.subscriptions enable row level security;

drop policy if exists pr_insert_own on public.payment_requests;
create policy pr_insert_own on public.payment_requests
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists pr_select_own on public.payment_requests;
create policy pr_select_own on public.payment_requests
  for select to authenticated using (user_id = auth.uid());

drop policy if exists sub_select_own on public.subscriptions;
create policy sub_select_own on public.subscriptions
  for select to authenticated using (user_id = auth.uid());

-- ٤) التفعيل من /admin/ بيمر من هنا: الدالة بتتأكد إن اللي بينادي أدمن،
--    وبعدها بتفتح المواد وتقفل الطلب. مفيش كتابة مباشرة على subscriptions.
create or replace function public.activate_payment_request(req_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.payment_requests;
  s text;
  admin_email text := 'mahmedmostafa970@gmail.com';
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> admin_email then
    raise exception 'not_admin';
  end if;
  select * into r from public.payment_requests where id = req_id;
  if not found then raise exception 'request_not_found'; end if;
  if r.user_id is null then raise exception 'request_has_no_user'; end if;
  foreach s in array r.subjects loop
    insert into public.subscriptions (user_id, subject_slug, request_id)
    values (r.user_id, s, r.id)
    on conflict (user_id, subject_slug) do update set request_id = excluded.request_id;
  end loop;
  update public.payment_requests set status = 'approved', decided_at = now() where id = req_id;
  return json_build_object('ok', true, 'subjects', r.subjects);
end;
$$;

create or replace function public.reject_payment_request(req_id uuid, note text default null)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare admin_email text := 'mahmedmostafa970@gmail.com';
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> admin_email then
    raise exception 'not_admin';
  end if;
  update public.payment_requests
     set status = 'rejected', admin_note = coalesce(note, admin_note), decided_at = now()
   where id = req_id;
  return json_build_object('ok', true);
end;
$$;

revoke all on function public.activate_payment_request(uuid) from anon;
revoke all on function public.reject_payment_request(uuid, text) from anon;
grant execute on function public.activate_payment_request(uuid) to authenticated;
grant execute on function public.reject_payment_request(uuid, text) to authenticated;
