-- Geology scaffold: chapters and lessons only. NOT APPLIED.
--
-- The geology subject exists (slug geology) with is_active = false, 0 chapters, 15 papers and 69
-- questions, every one of them with lesson_id = null. This file builds the four chapters that the
-- sixteen existing geology lessons (now under biology, chapter "الأحياء وعلوم الأرض") already
-- describe, and mirrors those lessons under the geology subject. It changes no question, flips no
-- flag, and publishes nothing: is_active stays false until the owner answers whether geology is a
-- subject of its own or chapters inside biology.
--
-- WHY IT STOPS HERE: the 69 questions are not all about these four chapters. A keyword pass puts 58
-- of them in six groups (minerals 16, rocks 13, structures 12, environment 12, tectonics 4, intro 1)
-- and leaves 11 unclassified. Nothing in the database covers earthquakes, volcanoes, continental
-- drift, plate tectonics or the biosphere, so those questions cannot be placed from what we hold.
-- Their chapter and lesson list has to come from the ministry book before any of them gets a
-- lesson_id, and guessing it would file a question under a lesson that does not exist on the paper.

begin;

insert into chapters (subject_id, number, slug, name_ar, sort_order)
select s.id, v.number, v.slug, v.name_ar, v.number
from (values
  (1, 'geology-intro', 'علم الجيولوجيا ومادة الأرض'),
  (2, 'geology-structures', 'التراكيب الجيولوجية'),
  (3, 'geology-minerals', 'المعادن'),
  (4, 'geology-rocks', 'الصخور')
) as v(number, slug, name_ar)
cross join (select id from subjects where slug = 'geology') s
where not exists (select 1 from chapters c where c.subject_id = s.id and c.slug = v.slug);

insert into lessons (subject_id, chapter_id, number, slug, title, sort_order)
select s.id, c.id, v.number, v.slug, v.title, v.number
from (values
  ('geology-intro', 1, 'geology-l01', 'مادة الأرض وعلم الجيولوجيا وفروعه'),
  ('geology-intro', 2, 'geology-l02', 'أهمية الجيولوجيا في حياتنا وفوائد علم الأرض'),
  ('geology-intro', 3, 'geology-l03', 'مكونات كوكب الأرض: القشرة والوشاح واللب'),
  ('geology-structures', 4, 'geology-l04', 'التراكيب الجيولوجية الأولية والثانوية'),
  ('geology-structures', 5, 'geology-l05', 'الطيات'),
  ('geology-structures', 6, 'geology-l06', 'الفوالق'),
  ('geology-structures', 7, 'geology-l07', 'الفواصل'),
  ('geology-structures', 8, 'geology-l08', 'تراكيب عدم التوافق'),
  ('geology-minerals', 9, 'geology-l09', 'المعادن وتعريفها والتركيب البلوري'),
  ('geology-minerals', 10, 'geology-l10', 'الأنظمة البلورية'),
  ('geology-minerals', 11, 'geology-l11', 'خواص المعادن: البريق واللون'),
  ('geology-minerals', 12, 'geology-l12', 'مقياس الصلادة وخواص المعادن الأخرى'),
  ('geology-rocks', 13, 'geology-l13', 'الصخور النارية'),
  ('geology-rocks', 14, 'geology-l14', 'الصخور الرسوبية'),
  ('geology-rocks', 15, 'geology-l15', 'الصخور المتحولة ومظاهر التحول'),
  ('geology-rocks', 16, 'geology-l16', 'دورة الصخور في الطبيعة')
) as v(chapter_slug, number, slug, title)
cross join (select id from subjects where slug = 'geology') s
join chapters c on c.subject_id = s.id and c.slug = v.chapter_slug
where not exists (select 1 from lessons l where l.subject_id = s.id and l.slug = v.slug);

commit;

-- read back:
-- select c.number, c.name_ar, count(l.id) as lessons from chapters c left join lessons l on l.chapter_id = c.id
--   where c.subject_id = (select id from subjects where slug='geology') group by 1,2 order by 1;

-- rollback:
-- delete from lessons where slug like 'geology-l%';
-- delete from chapters where slug like 'geology-%';
