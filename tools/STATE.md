
## 2026-12-26 — figure manifest `question_no` column is not the printed question number
`figures_manifest_2025-2270a99b.csv` carries a note saying the DB link must be made by matching
`question_no` ("the printed question number in the paper"). That column just repeats N from the
filename: checked all 36 rows against the DB `questions.question_no`, 1 of 36 agrees (file 1 -> q1,
coincidence) and the other 35 are exactly N vs the row's real number (file 85 -> q15, file 127 ->
geology q4, file 149 -> q89). Do not map by that column. The only valid link stays an exact
question-text match, which is what `bio_2025_models_id_map.csv` is built on.

## 2026-12-26 — chapter merges done in the database (math 21->5, physics 12->8)
Method that worked and must be reused:
1. Group chapters by prefix of `name_ar` (never retype Arabic names — a single wrong letter
   ("تعامد" typed as "تعاد") crashed a half-run merge; read the names from the API instead).
2. keeper = the chapter in the group with the most questions, so the surviving slug is the
   most-linked one. Rename the keeper, set `number` and `sort_order` to the new 1..n.
3. PATCH every question, paper and lesson off the absorbed chapters onto the keeper FIRST,
   then DELETE the absorbed chapters. Questions keep their `external_id`; only `chapter_id`
   changes, so every question still has exactly one chapter.
4. Verify: sum of questions per remaining chapter equals the pre-merge subject total, and
   the count of questions with a NULL chapter_id is 0.
Results: math 60 questions in 5 chapters (6/9/15/20/10), physics 413 in 8
(60/92/78/56/52/20/24/31). `chapters` slugs were left untouched so old URLs keep working.

The subject page's per-chapter number is the PUBLISHED count (held rows excluded), not the
total — physics #1 shows 58 with 60 in the table because 2 rows are held.

## 2026-12-26 — biology_en chapter 7 is 22 geology rows, all held
`biology_en` #7 «الأحياء وعلوم الأرض» is invisible on the site because all 22 of its rows are
`flagged=true` with reason «صف جيولوجيا داخل الأحياء الإنجليزية». Read all 22: 21 are pure
geology (minerals, crystal systems, rocks, folds/faults, plate boundaries, Earth layers,
volcanoes), 0 are fossils/eras/evolution, 1 is ambiguous (`biology_en_model2-24`, Wadi
El-Hitan fossil photo but the question tests branches of geology). So the flag is right for
21 of 22. Nothing moved; awaiting main's decision.

## 2026-12-26 — OPEN CONTENT GAP: biology_en has no real "Biology and Earth Sciences" chapter
The 21 geology rows that sat in `biology_en` chapter 7 were moved out to the geology subject, so
`biology_en` is now 6 chapters / 70 published / 1 held. The one held row is
`biology_en_model2-24` (Wadi El-Hitan fossil photo, tests branches of geology) — kept held by
main's decision. Chapter 7 «الأحياء وعلوم الأرض» is still in the table with that single held row,
so the subject page shows 6 chapters.

That means the actual content of the Egyptian biology unit «الأحياء وعلوم الأرض» — fossils,
geological eras, evolution, origin of life — is MISSING from biology_en. This is a content gap,
not a layout issue: the chapter was never filled with biology material, it had been holding
geology questions that belonged to the geology subject. Someone has to author or import that unit.

## 2026-12-26 — moving questions between subjects needs papers too
Question pages are only generated for rows with a `paper_id` (`getStaticPaths` filters `q.paper`),
so a question moved to another subject with its old paper would get a chip pointing at a paper
that does not exist under the new subject. When the 21 geology rows moved, two geology papers
were created — `geo_model1_en`, `geo_model2_en` («نموذج تدريبي (1)/(2) — جيولوجيا (إنجليزي) —
٢٠٢٥/٢٠٢٦», kind `model`, sort 148/149) — and the rows were renumbered 1..n inside them. The
two English biology model papers keep their question numbers with gaps where the geology rows
were (1..23, 33..42, 45, 46). `external_id` was left untouched, so the moved rows still carry
`biology_en_model1-*` keys. Chapters were assigned by topic: الجيولوجيا الطبيعية 4, المعادن 6,
الصخور 8, التراكيب الجيولوجية 3.
Geology after the move: 109 rows, 5 chapters (14/35/27/32/1), 2 held.

## 2026-12-26 — most "held for a missing figure" rows are not figure problems
The 214 figure-blocked rows were an early estimate. Read live: the whole site had 60 flagged rows, and
only 17 of them mention a figure at all. Of those 17, seven could be answered from the text alone and
five were unflagged after checking the choices and the key:
`geology_2023-12` (in geology «الشكل» means the geological formation, not a drawing),
`statistics_en_model2-1` (hypothetical scatter plot), `chem_model2_2026-38` (cell emfs are in the stem),
`chem_model3_2026-9` (the three tests are described in words), `geology_2024-4` (both sections described).
Two more turned out to hide a paper defect rather than a figure: `chem_model1_2026-45` (the stem chain
says C + H2SO4 -> A while the solution builds A from D, and final_answer never names A) and
`chem_model9_2026-33` (stem says iron(III) salts, key needs iron(II) oxalate and FeO). Both stay held
with the real reason written into flag_reason.
Lesson: a held row's flag_reason is a claim to check, not a fact. Unflagging one is cheap only after
reading its choices, key and solution.

## 2026-12-26 — الكيمياء: ١٦ ورقة × ٤٦ = ٧٣٦ صف، صفر فجوة

**اللي كان غلط:** ٣١ سؤال كانوا غايبين تمامًا عن الموقع — مش محجوبين، مش موجودين في الجدول أصلاً.
- `chem2025_model1_2025` كان ٣٧ صف (ناقص ١١، ١٢، ١٥، ٢٣، ٢٦، ٢٨، ٣٢، ٣٧، ٤٥)
- `chem2025_model3_2025` ٤١ (ناقص ١، ٧، ١٠، ٤٣، ٤٥)
- `chem2025_model4_2025` ٤٠ (ناقص ١، ٤، ٣٠، ٣٥، ٤٣، ٤٦)
- `chem2025_model5_2025` ٤٥ (ناقص ٤٦)
- `chem2025_min4_2025` ٣٦ (ناقص ٦، ٩، ١٠، ١٢، ١٥، ٢٧، ٢٨، ٣٤، ٣٩، ٤٦)
أوراق ٢٠٢٦ كانت كاملة (٤٦ لكل ورقة) — العيب كان في أوراق ٢٠٢٥ بس.

**السبب:** مسار إدخال أوراق ٢٠٢٥ ماكانش بيمر على الـloader اللي بيعرف يكتب الصفوف المحجوبة. `/workspace/load-out/held-back.json` من آخر تشغيل للّودر (١٤:١٠) فيه ٨٧ صف متحجز، **ولا واحد منهم من ٢٠٢٥**. و`tools/load-supabase.py` عنده `HELD_IN_TABLE = True` — يعني الصف المحجوب بيتكتب في الجدول بـ`flagged=true` مش بيتشال. الفلتر اللي بيرمي فعلاً موجود في `apply_chem_batch.py`: بيعمل upsert للصفوف الموجودة بس (`if not ex: continue`)، فأي صف جديد بيتطبع ويترمي من الـpayload.

**اللي اتعمل:** ٣١ صف اتقالوا (٢٢ من أوراق ٢٠٢٥ + ٩ في model1)، وكل أوراق الكيميا بقت ٤٦/٤٦ بأرقام ١-٤٦ كاملة.

**قاعدة للوكيل اللي بعدي:** الباتشات بتكتب في **الداتابيز**، والبناء بيولّد الصفحات منها. فمحتاج **كوميت حقيقي** (زي سطر السجل ده) عشان ينشر — كوميت فاضي بيضيّع بناءات ومش بينشر حاجة.

**عيوب اتصلحت في نفس الجلسة:**
- `image` = سلسلة فاضية في ٣٧ صف (٣٢ فيزيا + ٥ كيميا) → كلها NULL دلوقتي.
- `image` بيشاور على ملف مش موجود في `public/figures` → الصفوف دي بقت NULL لحد ما الصورة تترفع (فيها ١١ صف في `chem2025_model1_2025`).
- `external_id` = NULL في ٢٢ صف دخلوا النهاردة → اتصلحوا كلهم `<slug>-<رقم>`.
- الفحص الشامل: ٥٨٣ صف بـ`image` حقيقي، **كلهم ملفاتهم موجودة**.

**الفحص اللي بيتكرر:** `image` مش NULL → اسم الملف لازم يكون في `public/figures`؛ و`image` ميكونش `""`.

## 2026-12-28 — الكيمياء: أوراق ٢٠٢١-٢٠٢٣ من الأرشيف (تفريز الأسئلة من PDF الوزارة)

٦ أوراق اتفزّت واتحطّت في الداتابيز بصفوف كاملة: ٢٠٢٥ أول (٤٣)، ٢٠٢١ أول (٤٥)، ٢٠٢١ ثانٍ (٤٦)،
٢٠٢٢ أول (٤٧)، ٢٠٢٢ ثانٍ (٤٩)، ٢٠٢٣ أول (٤٣ = ٤١ اختيار + ٢ مقالي). ورقة ٧ = ٢٠٢٣ ثانٍ (٤٤ = ٤٢ + ٢).
الدرجات flat_1 لكل الكيمياء زي باقي المواد.

**ملف نموذج الإجابة الرسمي للوزارة (مرجع فقط، مش مصدر الإجابات):**
`https://bablsheet.blob.core.windows.net/examanswer/scinece-exammodels.pdf` — ١١٢ صفحة، الكيمياء العربي
صفحات ٥٣-٥٧، ٤ نماذج (أ/ب/ج/د) × ٤٦ سؤال. **ترقيم أسئلته مختلف عن ترقيم أوراق الأرشيف**، فمينفعش
يستخدم كبديل لمفتاح الورقة. المصدر الأساسي للإجابات هو شارات «الإجابة (x)» جنب كل سؤال في صفحات
الحل، وشبكة الإجابات الصغيرة في صفحة المفتاح تأكيد بس.

**أسئلة مفتاحها «نموذج» بدون حرف:** بتتحول `type=essay` بالنص الرسمي حرفيًا في `final_answer`،
`choices`/`correct_choice` = NULL، وشرح فاضي لو النموذج مختصر — ومش بتتشال.

### chem_2024_first_session (دور أول ٢٠٢٤)
- 44 سؤالًا: 42 اختيار من متعدد + سؤالان essay (٢ و٣٩) لأن مفتاح الوزارة يعطى «نموذج» بلا حرف.
- 7 أشكال: 25، 28، 31، 34، 39، 43، 44.
- **عيوب طباعة فى الورقة الأصلية** (لا تُصلح، تُترك كما هى):
  - س٣١: الشكل المطبوع يظهر السلسلة كألكان (CH₃–CH₂–CH(C₂H₅)–CH₂–CH₃) بينما نص الحل الرسمى يعطى HC≡C–CH(C₂H₅)–CH₂–CH₃، والمفتاح ب (3-إيثيل-1-بنتاين). أُبقى السؤال لأن المفتاح والحل الرسمى متفقان.
  - س٤٠: صيغة (X) المطبوعة CₙHₙO₂ غير ممكنة كيميائيًا؛ الحل الرسمى يوضح أن (X) كحول أليفاتى ثنائى الهيدروكسيل و(Y) فينول أروماتى ثنائى الهيدروكسيل.

## 2026-12-29 — الكيمياء: أوراق ٢٠٢٣ ثانٍ – ٢٠٢٦ أول (٥ أوراق = ٢٢١ سؤالًا، صفر مستبعد)

الأوراق الخمس اللي كان الـPDF بتاعها مرفوع وعدد أسئلتها في الجدول = صفر اتفزّت بالكامل من HTML
الأرشيف (نص السؤال والاختيارات واسم الدرس) + PDF الوزارة (المفتاح والشرح، بالعين على ٣٠٠dpi).
كل سؤال متربط ببابه ودرسه وورقته، والدرجات `flat_1` زي باقي الكيمياء.

| الورقة | الأسئلة | اختيار | مقالي | أشكال |
|---|---|---|---|---|
| `chem_2023_second_session` | 44 | 42 | 3، 37 | 7 |
| `chem_2024_first_session` | 44 | 42 | 2، 39 | 7 |
| `chem_2024_second_session` | 44 | 42 | 4، 37 | 3 |
| `chem_2025_first_session` | 43 | 41 | 7، 37 | 4 |
| `chem_2026_first_session` | 46 | 44 | 30، 39 | 9 |

إجمالي الكيمياء (١٠ أوراق من الأرشيف) = **٤٥١ سؤالًا**، و٦٥ شكلًا في `public/figures`.
الأشكال: استخراج الصورة المدمجة نفسها `pdfimages -png -f P -l P` (العلامة المائية 357x505 بتتجاهل،
الأشكال الحقيقية أعرض)، قص و`-trim`، تكبير ٢٠٠٪، webp q92، وفحص كل صورة بالعين.

**الأسئلة اللي مفتاحها «نموذج» بدون حرف** بقت `type=essay` بالنص الرسمي حرفيًا في `final_answer`،
والاختيارات و`correct_choice` = NULL، والشكل بتاعها بيفضل مربوط بيها: ٢٠٢٣ ثانٍ ٣ و٣٧،
٢٠٢٤ أول ٢ و٣٩، ٢٠٢٤ ثانٍ ٤ و٣٧، ٢٠٢٥ أول ٧ و٣٧، ٢٠٢٦ أول ٣٠ و٣٩. **صفر سؤال مستبعد** في الخمس أوراق.

**ملف نموذج الإجابات الرسمي للوزارة** (موجود، مرجع فقط ومش مصدر الإجابات):
`https://bablsheet.blob.core.windows.net/examanswer/scinece-exammodels.pdf` — ترقيم أسئلته مختلف عن
ترقيم أوراق الأرشيف، فمينفعش يستخدم كبديل لمفتاح الورقة. المصدر: شارات «الإجابة (x)» في صفحات الحل،
وشبكة الإجابات الصغيرة في صفحة المفتاح تأكيد بس.

**سؤال ٤٤ في ٢٠٢٦ أول** اختياراته الأربعة رسومات تراكيب حلقية، فالنص المكتوب للاختيارات وصف للرسم
(ميتا/بارا، مجموعتا COOH أو واحدة) والصورة مرفقة بالسؤال عشان الطالب يشوف الرسم نفسه.
