-- أرشفة مادة من غير مسحها. الجيولوجيا بقت ٠ درس و٠ سؤال بعد مطابقة المنهج،
-- فبتتقفل بالفلاج ده بدل ما تتمسح (أسئلتها لسه في القاعدة).
alter table public.subjects add column if not exists is_active boolean not null default true;

-- الجيولوجيا مش في منهج ٢٠٢٦/٢٠٢٧.
update public.subjects set is_active = false where slug in ('geology');
