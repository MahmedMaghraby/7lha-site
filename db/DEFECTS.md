# Known defects

## audit actor is not a person (2026-12-29)
`public.question_audit.actor` and `paper_audit.actor` record the JWT `sub`
when the change comes through the app, but a change made from the Supabase
SQL editor (or any service-role connection) records `postgres` / `service_role`.
So the audit trail always tells you WHICH column changed and WHEN — it does
NOT always tell you who. Do not read `actor = 'postgres'` as "the dashboard owner".
Audited columns: questions.flagged, questions.correct_choice, questions.image,
papers.pdf_url. Lesson/chapter moves are not audited; only `updated_at` moves.

## Curriculum gaps (2026-12-29)
- applied-math: no lesson for "resultant of forces in space" until 6-2 was added by hand.
  Lesson numbers/slugs are coupled (slug = physics-bac2-1-5), so lessons cannot be
  inserted in the middle without renumbering; new lessons go at the end of their chapter
  and are positioned by sort_order only.
- Geology has no chapters/lessons under the `geology` subject, while 16 geology lessons
  (س-1..س-16) and 197 geology questions live under `biology`. Unresolved — needs a
  product decision before any geology paper can be placed.
- `papers` had no `updated_at` column; the audit trigger on it failed every papers update
  (42703) until the column was added on 2026-12-29.

## Counting rows with the anon key gives the wrong number (2026-12-29)
`subjects`/`topics`/`questions` are protected by RLS. The public anon key that ships in
the site bundle can read only part of a table, so a count or a "the table has only N rows"
conclusion taken with anon is wrong. Real example: the Cambridge 0620 chapter tree looked
like ONE chapter through anon; it actually holds 49. Any fact about the shape or size of
the database must be read in the Supabase SQL Editor or with the service role.

## `topics.chapter_number` is a running index, not the syllabus chapter (2026-12-29)
In `topics`, `chapter_number` counts rows (1, 2, 3 ... 49 for cambridge_0620), while `code`
carries the real syllabus position (`1.1`, `1.2`, `2.1`, ... `12.5`). Never read
`chapter_number = 7` as "chapter 7": that row is `2.5 Simple molecules and covalent bonds`.
Join or filter on `code`.

## `questions.variant` is a number 1-3, not the Cambridge variant (2026-12-29)
Cambridge prints a paper variant as `41` = paper 4, variant 1. The column is a smallint
checked `between 1 and 3`, so the paper identity lives in `paper` and only the variant digit
survives in `variant`. A row imported with `variant = '41'` is rejected. Store `paper = 'paper_4'`
and `variant = 1`. Nothing records that the printed variant was 41.

## `correct_option` is free text now (2026-12-29)
It was `character(1)` with a check limited to A-D, which cannot hold a bank key like `10` or a
word. It is now `text` with a check for A-J and 1-10. A bank question's key may be a letter or a
number depending on how the printed paper labels the list (`keyLabel`), so read `options.keyLabel`
rather than assuming letters.

## Revision view renders only A-D table options (2026-12-29)
`src/components/RevisionQuestionItem.jsx` parses `options` as an A-D table for `mcq_table`. A
`bank_selection` question reaching the revision page renders no options there: not broken, but
empty. Handle it before bank questions reach revision.

## A figure file is owned by one question, not by whichever row names it (2026-12-29)
`bio_2021_june_trial-12.webp` belongs to `bio_2021_june_trial` q12 (the figure map names that
paper and that part). `bio_earth_science_collection` q53 — a hand specimen of cemented grains —
also carried the same `image`, so it showed a plant-reproduction figure. The link was removed and
`needs_figure` set to true: the question does need a figure, it just has not been cut yet.
Before binding a file, check `tools/figure-maps/` for the paper and part it was cut for.

## `image = ''` is not the same as `image is null` (2026-12-29)
675 rows carry an empty string, not null. `image is not null` counts them and overstates how many
figures the site has. Count with `coalesce(nullif(image,''), null) is not null`.

## Curriculum gaps found by sampling (2026-12-29)
- English (lang1): grammar units have no lesson for conditionals (if-clauses), yet they are
  tested; conditional items are currently parked under 2-1 reading comprehension.
- History: no lesson for French colonisation of Morocco (Algeria 5-1, Tunisia 5-2, Libya 5-3,
  Gulf 5-4); a 1906 Algeciras/Tangier item sits under 5-3.
- applied-math: "resultant of forces in space" had no lesson; 6-2 was created by hand.
- Geology: 16 geology lessons (س-1..س-16) and 197 questions live under `biology`, while the
  `geology` subject has no chapters/lessons and 23 unplaced questions.
- Lesson numbers/slugs are coupled (slug embeds the number), so new lessons go at the end of
  their chapter and are positioned by sort_order only.
- `papers` had no `updated_at`; its audit trigger failed every papers update (42703) until
  2026-12-29.

## No carbohydrate topic in 0620, and the history paper's numbering (2026-12-29)
The dehydration of glucose (`0620_41_on21_q4c`) has no home: 11.1-11.8 cover formulae, naming,
fuels, alkanes, alkenes, alcohols, carboxylic acids and polymers, and none of them is a
carbohydrate or a decomposition. It stays on 11.7 for now; the split needs a sub-topic.
History papers number the printed page p as q(4p+1)..q(4p+4), and the PDF page is the printed
page + 2. Match the question text against `question_no`, never the page arithmetic.

## Figures with no source, closed on purpose (2026-12-29)
29 rows were closed as `no_source_available` in `figure-status.csv`; do not search for them again.
- 10 rows from 2025/2026: no ministry original online at all — the archive, the ministry server
  and every blob tried return 404.
- 5 geography 2024 rows: the paper exists but carries a publisher watermark inside the map
  itself, which is not usable.
- 2 second-session 2023 papers: not in any source.
- 10 biology 2023 trial rows: the ministry 2023 paper has 46 questions and the trial has 40, so
  the trial is not that paper at all.
`bio_2023_trial` still needs a source of its own; that is an open question, not a figure gap.

## `bio_earth_science_collection` returns 404, and that is on purpose for now (2026-12-29)
The paper is the collection that holds the 16 geology lessons (س-1..س-16) and 197 questions filed
under `biology`, plus the 23 unplaced geology questions. It is not an ordinary paper, so it has no
page. Whether geology stays inside biology (as the printed book has it) or becomes a subject of its
own is an open question put to the owner at 20:12. When that is answered the collection is either
removed or turned into a subject, and the page resolves then. Do not "fix" the 404 before that.

## Bank lists print an internal key the paper never prints (2026-12-29)
`BankSelectionQuestion.jsx` draws `{item.key}` beside every bank item, whatever `keyLabel` is. On a
`name` or `symbol` bank the printed paper has no numbers, so the list shows "1 ammonia · 2 carbon
dioxide" — a number the student cannot find on the paper. The chips below are right (they show the
name). Fix: draw the key badge only when `keyLabel === 'letter'`.

## Equation inputs carry a hand-written placeholder, one of them an answer (2026-12-29)
`EquationAnswer.jsx`:
```
balance:  "5, 4, 6"
complete: "2ZnO, 4NO2, O2, 12H2O"
```
The `complete` placeholder is the exact answer to `0620_41_mj21_q5bii` (hydrated zinc nitrate), so
that student reads the answer in the empty box. The `balance` placeholder shows three numbers where
a balance needs four coefficients. A placeholder must be a shape ("numbers separated by commas"),
never a worked answer.

## Answers that are images, not text (2026-12-29)
Some multiple-choice questions have drawn options (`physics_2023_moe_en` q23, q29, q32: four graphs
or circuit diagrams as the choices). The site renders choices as text, so those questions cannot be
answered. The real fix is `options[].image` per choice; until then the whole option block can be
carried as one image on the stem so the question is at least readable. Not done yet.

## A bank block lost its instruction sentence (2026-12-29)
`0620_41_on23_q1a` stores `stem = "(a) causes acid rain"` and `shared_stem` is null. The sentence the
part belongs to — "Give the name of the gas that:" — is nowhere on the row, so the part reads as a
fragment and cannot be answered on its own. The block structure lives in `options.bank` and
`options.bankHeader` only. Every bank row needs its group instruction in `shared_stem`, or the block
needs a group row that carries it.

## Six stems begin at part (٢) — part (١) was never imported (2026-12-30)
Scanned all 9,689 `questions` rows: six stems carry a "(٢)" part marker, hold no "(١)" part anywhere
in the text, and no sibling row in the same paper carries it. A student reads a question that starts
mid-sentence ("… : (٢) ما النتيجة المتوقعة …") and the printed first part cannot be recovered from
the row. The fix is to re-import the full stem from the printed paper — do not rewrite the text by hand.

| paper | q | stored stem (start) |
|---|---|---|
| `bio_2023_trial` | 1 | ادرس الشكل المقابل الذى يوضح أحد مفاصل جسم الإنسان : (٢) ما النتيجة المتوقعة عند غياب المادة (٢) ؟ |
| `bio_2023_trial` | 29 | لاحظ الشكل المقابل الذى يوضح تركيب أحد أنواع الأجسام المضادة … ثم استنتج : (٢) ما التركيب الكيميائى … |
| `bio_2021_second_session` | 5 | الرسم البيانى المقابل يعبر عن تركيز حمض اللاكتيك … :(٢) أى الأفراد يستهلك أقل كمية من الجليكوچين ؟ |
| `bio_2021_second_session` | 9 | المخطط المقابل يمثل تأثير ثلاثة هرمونات … ادرسه ثم أجب :(٢) ما الغدد التى تفرز الهرمونين … |
| `bio_2024_first_session` | 42 | ادرس الشكل المقابل لإحدى تقنيات التكنولوچيا الجزيئية، ثم حدد: (٢) ما الذى يمكن استنتاجه … |
| `bio_2025_second_session` | 27 | الشكل المقابل يمثل خلية بكتيرية ومادتها الوراثية، (٢) أى مما يلى صحيح عن جزيئات الحمض النووى … |

Papers whose two parts sit on separate rows are NOT in this list — both halves are present, each on
its own row: `chem-week-13-home-1` q1 "(i)" / q2 "(ii)", `physics_bac2_week-4-c` q3 "(1)" / q4 "(2)",
`math-ar-week-16-home-4` q2 "(أ)" / q3 "(ب)".
