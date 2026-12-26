
## 2026-12-26 — figure manifest `question_no` column is not the printed question number
`figures_manifest_2025-2270a99b.csv` carries a note saying the DB link must be made by matching
`question_no` ("the printed question number in the paper"). That column just repeats N from the
filename: checked all 36 rows against the DB `questions.question_no`, 1 of 36 agrees (file 1 -> q1,
coincidence) and the other 35 are exactly N vs the row's real number (file 85 -> q15, file 127 ->
geology q4, file 149 -> q89). Do not map by that column. The only valid link stays an exact
question-text match, which is what `bio_2025_models_id_map.csv` is built on.
