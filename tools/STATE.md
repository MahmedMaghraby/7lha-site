# State at end of the 26 Dec 10:32 run

## Live database
1750 published, 214 held, 53 papers (12 with a ministry PDF url), 102 chapters, 12 subjects.
physics-batch9 retired (duplicate of physics-model3, same printed model from a second mirror).
Content-level duplicate scan across every subject: no other pair shares five or more identical stems.

## Two site defects found and fixed today (both mine)
1. src/pages/[subject]/الورقة/[paper]/[qno].astro built only every other question page when
   BUILD_PART was unset (BUILD_PARTS=2 with empty BUILD_PART made the slice index 0).
   Now: no BUILD_PART means one full build. Question pages 958 -> 1840, search index 916 -> 1798.
2. 882 of 1759 rows store correct_choice as a Latin letter (a-d) while the site compared against
   Arabic letters, so they were silently dropped from the site. content.auto.js now reads answers
   through answerIndex() which accepts أ ب ج د هـ, a b c d e and 1-5 in either digit set; the loader
   writes the Arabic letter from now on. Verified: history_all-6 publishes 37 of 38 rows and has 37 pages.

## choice_e
Column exists (alter table questions add column choice_e text, run in the dashboard SQL editor).
Loader, poster, fetch-content and four renderers carry a fifth choice and show it only when present.
Q15 of chem2025_model1 still waits for that bank, which has not arrived.

## Ministry PDFs (papers.url)
Eight PDFs exist in .../2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/ and nowhere else:
Biology/Chemistry/Physics _AR_3_Secondary_1,2 and History_3_Secondary_1,2 (no _AR_ for history).
Math, Statistics, Geology: nothing. Models 3-10: nothing. Term2 path: nothing.
Loader PAPER_PDF maps slugs to those URLs; 12 paper rows carry one (the six physics slices share two).

## Staged / pending
- banks/chem2025_model1_2025-26.webp (replacement crop, bank not delivered yet)
- chemistry 2025 model 1 bank: not delivered; Q15 (five options) publishes on arrival
- physics model 6: only rows 39-46 loaded so far
- five more chemistry 2026 model 9/10 figures still being re-cut

## Do not build or send dist
The deploy agent owns the build. A local build is only for validating my code changes.

## Useful commands
tools/load-supabase.py, tools/post-supabase.py --reset --key-file <vault path>,
tools/fetch-content.mjs (env: SUPABASE_URL, SUPABASE_ANON_KEY - anon key at /workspace/anon.key),
bash tools/start_build.sh then poll /tmp/build_check.log, tools/zip_figures.sh, tools/finish5.sh.
Vault: tools vault write-file --key password --name "Supabase service role" --return-channel telegram,
then delete /home/sandbox/.vault/supabase-service-role-250ba7/password after the post.
