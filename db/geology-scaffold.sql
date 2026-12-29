-- Geology scaffold: seven chapters, sixteen lessons, and the chapter of every geology question.
-- PREPARED, NOT APPLIED. is_active on the geology subject stays false.
--
-- The chapter list is the ministry book's own contents page, read from the PDF the owner pointed at
-- (Geology_environment_3sec.pdf): part one, geology — 1 علم الجيولوجيا ومادة الأرض, 2 المعادن,
-- 3 الصخور, 4 الحركات الأرضية والانجراف القاري, 5 التوازن في الحركة بين الماء والهواء واليابس;
-- part two, environmental science — 6 مفاهيم بيئية, 7 استنزاف الموارد البيئية.
-- "التراكيب الجيولوجية" is NOT a chapter: the book puts structural geology inside chapter 1, so the
-- eight structure lessons sit there.
--
-- The sixteen lessons are the ones that already exist under biology (chapter الأحياء وعلوم الأرض),
-- mirrored under the geology subject. Chapters 4-7 have no lessons yet: the book's contents page
-- lists chapters only, and inventing lesson names would file questions under a heading the student
-- cannot find on the paper. Their questions are placed by chapter, which is what the page tree needs.
--
-- Questions are placed by `chapter_id`. The eleven the keyword pass could not place were read one by
-- one; two of them are judgement calls worth a second look (noted at the bottom).

begin;

insert into chapters (subject_id, number, slug, name_ar, sort_order)
select s.id, v.number, v.slug, v.name_ar, v.number
from (values
  (1, 'geology-ch1', 'علم الجيولوجيا ومادة الأرض'),
  (2, 'geology-ch2', 'المعادن'),
  (3, 'geology-ch3', 'الصخور'),
  (4, 'geology-ch4', 'الحركات الأرضية والانجراف القاري'),
  (5, 'geology-ch5', 'التوازن في الحركة بين الماء والهواء واليابس'),
  (6, 'geology-ch6', 'مفاهيم بيئية'),
  (7, 'geology-ch7', 'استنزاف الموارد البيئية')
) as v(number, slug, name_ar)
cross join (select id from subjects where slug = 'geology') s
where not exists (select 1 from chapters c where c.subject_id = s.id and c.slug = v.slug);

insert into lessons (subject_id, chapter_id, number, slug, title, sort_order)
select s.id, c.id, v.number, v.slug, v.title, v.number
from (values
  ('geology-ch1', 1, 'geology-l01', 'مادة الأرض وعلم الجيولوجيا وفروعه'),
  ('geology-ch1', 2, 'geology-l02', 'أهمية الجيولوجيا في حياتنا وفوائد علم الأرض'),
  ('geology-ch1', 3, 'geology-l03', 'مكونات كوكب الأرض: القشرة والوشاح واللب'),
  ('geology-ch1', 4, 'geology-l04', 'التراكيب الجيولوجية الأولية والثانوية'),
  ('geology-ch1', 5, 'geology-l05', 'الطيات'),
  ('geology-ch1', 6, 'geology-l06', 'الفوالق'),
  ('geology-ch1', 7, 'geology-l07', 'الفواصل'),
  ('geology-ch1', 8, 'geology-l08', 'تراكيب عدم التوافق'),
  ('geology-ch2', 9, 'geology-l09', 'المعادن وتعريفها والتركيب البلوري'),
  ('geology-ch2', 10, 'geology-l10', 'الأنظمة البلورية'),
  ('geology-ch2', 11, 'geology-l11', 'خواص المعادن: البريق واللون'),
  ('geology-ch2', 12, 'geology-l12', 'مقياس الصلادة وخواص المعادن الأخرى'),
  ('geology-ch3', 13, 'geology-l13', 'الصخور النارية'),
  ('geology-ch3', 14, 'geology-l14', 'الصخور الرسوبية'),
  ('geology-ch3', 15, 'geology-l15', 'الصخور المتحولة ومظاهر التحول'),
  ('geology-ch3', 16, 'geology-l16', 'دورة الصخور في الطبيعة')
) as v(chapter_slug, number, slug, title)
cross join (select id from subjects where slug = 'geology') s
join chapters c on c.subject_id = s.id and c.slug = v.chapter_slug
where not exists (select 1 from lessons l where l.subject_id = s.id and l.slug = v.slug);

-- place the 69 questions on their chapter
update questions set chapter_id = (select id from chapters where slug = 'geology-ch1')
  where id in ('74e8a378-89f6-4c36-b695-8debeb8836d6', '1df37a81-3ba3-4ee7-b006-5f85cd6c5df3', '654d0849-2a13-4bb1-952b-4e818731afe5', 'c820c628-3f2b-4070-99fb-df09a4154510', 'f7aa37d2-4856-4586-a989-33cfea84319b', 'c5329409-f32e-4e72-9b0b-fd86adf79334', '0f613861-5863-4ca5-8265-7c204ecca69c', '16849261-f5e3-48cb-9503-7ed7f9888811', 'cc1e4d52-5e66-4263-a5b9-dbf54c9fdf93', '3d8bb82c-6dc5-4aae-a9b9-bd3713176a5a', '0d0e8ebb-5bb7-4a7d-aa13-97d178c74f4c', 'ab7bd8f4-9dcd-4369-93fe-3b754d37b1d5');
update questions set chapter_id = (select id from chapters where slug = 'geology-ch2')
  where id in ('4ccfe3b8-f479-4d1c-bff5-cd45d6e2b838', 'bad0ffb3-2c83-4d4c-9d8e-701d5c03d890', 'b5e23e72-6961-41f5-b9c7-6e1cfbe3a0ec', 'c47609f1-1621-401d-b04d-6f9a27778d34', 'ff701f68-a56c-44f2-bdfa-fb5cbd2bf16f', 'ab67dd22-c24b-4f27-9c69-1b3b89debf36', 'b9bf9a7d-970e-41bd-8628-2d658d34aa0a', '638c7a4d-1341-4ae2-b30d-aa32f2cc28b9', '75fe156b-0e33-4e95-ad70-6aad05a2d821', '7de83951-a9ef-4d8f-bee1-a4e980dea8a3', 'e2ca14e3-23a8-4ba4-959d-e4ffc971de16', '8530cc70-7e17-4172-9bb0-3830afec8f9f', '57e70f15-4356-4795-9574-309c3d43b05e', '9e51f3c0-29ce-4e52-bda0-8c9eb67ab07a', '334c6fd6-bcb3-49f6-856b-853a5b1d5a4c');
update questions set chapter_id = (select id from chapters where slug = 'geology-ch3')
  where id in ('2e1f587c-5a6e-4190-8e59-2b84a6d81acb', '60ef4209-1974-471f-ae50-f9deb2f0e44c', '91543290-f796-4f7a-b4db-360d52aebea1', '2e0cbda5-e4d2-4fd7-8072-9759cca58261', '54654598-18fb-41b1-823a-643425f0f93f', '0c7297eb-747f-4ac1-bd03-81f2386244ce', '4804af17-7cdb-4e4f-9da7-57d7381211fb', '0c686e4a-2899-437c-8770-117ff35f695c', '96e08500-5feb-4b47-9a95-875f0efb3b49', '8da7af52-eaba-4416-9eb4-c6d6952fee76', '07d61c90-5580-4260-be65-dca133154d8f', 'b5746951-a5bc-4a3a-bea9-3d80ce61d7d4', 'a055d734-9b75-4f6f-b187-99799d317441');
update questions set chapter_id = (select id from chapters where slug = 'geology-ch4')
  where id in ('287ebfdf-4cd7-45d1-b9ea-5d5b377f9ad6', '54495d18-b527-4ca9-a5c9-528598239f58', 'c70c3b25-de29-4d7b-a909-566bfe63314d', '6aa11f8d-3677-4acc-86af-17ea03cae2b9', '2e9ae9c3-7a25-4372-95ac-81ffc90891d4', '48263ea0-af94-4758-9c10-412dc2c8c9c0', '29b0ac3a-be52-45e7-a7b1-13973afea122', '80684cdc-ad6c-4946-8dd2-a8af1d81ab76');
update questions set chapter_id = (select id from chapters where slug = 'geology-ch5')
  where id in ('2c071ea3-6522-4d53-82ea-c91df8d1dda8', 'd850fe5c-9ca2-4836-81f3-90e5f5724b45', '2dc7d530-c7d0-47e2-8f91-8ddce3d2cf64', 'e1dad6b3-7828-43de-8490-be059498e863', '88e359a7-9fc1-457e-b862-1470c5bd05c6', 'db258172-418b-4aaf-ac7c-90816d187d3b', '5132f5ef-81f1-4b85-ba7d-902d93c89e21');
update questions set chapter_id = (select id from chapters where slug = 'geology-ch6')
  where id in ('14e60c66-76fd-4240-a562-6555821a15b6', '77e64414-6827-4102-8757-94803c4bdf95', '1181356b-611b-4a37-a584-504a8b4fb89f', '28fed89a-6638-4f76-b283-adcefe6476d3', '3ee7280a-2aa0-46f4-a0c1-56ff56264e9f', '12e6ac3c-f654-4541-83a8-6254de5fe9dd', '783dc0a7-634f-45ae-be0c-0e9082904697', '64d40af3-cd0c-4a49-8209-71818e075305');
update questions set chapter_id = (select id from chapters where slug = 'geology-ch7')
  where id in ('bb1ed430-27a0-4073-8fbd-68efac1f0111', 'e2d8f8d2-cc16-4b4d-a4e6-bd33c337ef42', 'ff9bd30b-cc91-4335-9b03-3b13954c069d', '9105f7df-0bc6-4802-a0ea-1f679f003d00', '65dd69f2-5e1b-4e0c-bb74-2aac231f5fa4', '4f1bec88-b2d3-408f-a5ef-ef4a5b5e05a1');

-- read back: every geology question should now carry a chapter
-- select c.number, c.name_ar, count(q.id) from chapters c left join questions q on q.chapter_id = c.id
--   where c.subject_id = (select id from subjects where slug='geology') group by 1,2 order by 1;

commit;

-- rollback:
-- update questions set chapter_id = null where subject_id = (select id from subjects where slug='geology');
-- delete from lessons where slug like 'geology-l%';
-- delete from chapters where slug like 'geology-ch%';

-- TWO PLACEMENTS THAT ARE JUDGEMENT CALLS, not read off the paper:
--   geology_2023 q36 (المحتوى الملحي على محور X) → chapter 5. It is about water, but the graph
--     alone does not say whether the book files it under 5 or under 7.
--   geology_2023 q26 (حفزية أسماك على جانبي طبقة) → chapter 1 as a structure. It could be a
--     stratigraphy question; the paper's own heading would settle it.
