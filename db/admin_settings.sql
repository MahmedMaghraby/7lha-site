-- إعدادات الأدمن (الإظهار/الإخفاء والجدولة). صف واحد لكل مفتاح، والقيمة JSON.
create table if not exists public.admin_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;

-- قراءة عامة: كل صفحة في الموقع بتقرا إعدادات الإظهار من المتصفح.
drop policy if exists admin_settings_read on public.admin_settings;
create policy admin_settings_read on public.admin_settings
  for select using (true);

-- كتابة لحساب الأدمن بس.
drop policy if exists admin_settings_write on public.admin_settings;
create policy admin_settings_write on public.admin_settings
  for all
  using ((auth.jwt() ->> 'email') = 'mahmedmostafa970@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'mahmedmostafa970@gmail.com');
