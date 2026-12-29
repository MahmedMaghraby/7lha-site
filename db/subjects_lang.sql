-- لغة تدريس المادة. السويتش «عربي / لغات» بيفلتر بيها، بدل ما يخمّن من السلاج.
alter table public.subjects add column if not exists lang text not null default 'ar';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'subjects_lang_check') then
    alter table public.subjects add constraint subjects_lang_check check (lang in ('ar','en'));
  end if;
end $$;

-- التعبئة: السلاج اللي بينتهي بـ_en إنجليزي، والباقي عربي.
update public.subjects set lang = case when slug like '%\_en' then 'en' else 'ar' end;
