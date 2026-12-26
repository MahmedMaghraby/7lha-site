// One interface for grading an essay answer:
//   grade(question, answerText) -> { score 0..1, found[], missed[], by }
//
// Today the keyword grader runs: every essay question carries key_terms, the
// terms a correct answer must contain, and the answer is scored by how many of
// them appear. An AI grader plugs in behind the same signature later — the
// waterfall lives in graders.ai and ACTIVE_GRADER decides which one runs, so
// switching is a one-line change and nothing in the UI moves.

const strip = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const keywordGrader = (question, text) => {
  const terms = question.keyTerms || [];
  const hay = strip(text);
  const found = [];
  const missed = [];
  for (const term of terms) {
    if (!term) continue;
    if (hay.indexOf(strip(term)) > -1) found.push(term);
    else missed.push(term);
  }
  const score = terms.length ? found.length / terms.length : 0;
  return { score, found, missed, by: 'keywords' };
};

// The waterfall (three models now, more later by config) goes here later.
export const graders = { keywords: keywordGrader, ai: null };

export const ACTIVE_GRADER = 'keywords';

export const gradeEssay = (question, text) => {
  if (!question || !question.keyTerms || !question.keyTerms.length) return null;
  const g = graders[ACTIVE_GRADER];
  if (!g) return null;
  return g(question, text);
};
