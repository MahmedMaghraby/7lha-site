// One door to the content. Every page and component imports from here.
// To move the questions into a database later, change these functions to query
// it — nothing else in src/ reads content.js directly.
import { QUESTIONS, CHAPTERS, PAPERS, SUBJECT_INFO, SUBJECTS } from './content.js';
import * as S from '../lib/site.js';

export * from '../lib/site.js';

export const allQuestions = () => QUESTIONS;
export const questionsOf = (sid) => QUESTIONS.filter((q) => q.subject === sid);
export const chapterQuestions = (sid, ch) => questionsOf(sid).filter((q) => q.ch === ch);
export const paperQuestions = (pid) => QUESTIONS.filter((q) => q.paper === pid);
export const chaptersOf = (sid) => CHAPTERS[sid] || [];
export const chapterById = (sid, id) => chaptersOf(sid).find((c) => c.id === id);
export const chapterBySlug = (sid, s) => chaptersOf(sid).find((c) => S.slug(c.name) === s);
export const papersOf = (sid) => SUBJECT_INFO[sid].papers;
export const paperOf = (pid) => PAPERS[pid];
// The year a paper belongs to. Papers carry it in content.js so a database can
// supply the same field; the fallback keeps older rows working.
export const paperYear = (pid) => (PAPERS[pid] && PAPERS[pid].year) || '٢٠٢٦';
export const questionYear = (q) => paperYear(q.paper);
export const yearsIn = (list) => [...new Set(list.map(questionYear))];
export const paperBySlug = (sid, s) => papersOf(sid).map((p) => PAPERS[p]).find((p) => S.slug(p.label) === s);
export const subjectInfo = (sid) => SUBJECT_INFO[sid];
// Subjects that actually have content: SUBJECT_INFO, enriched with the
// ready/stream flags from lib/site.js.
export const allSubjects = () => S.allSubjects().filter((s) => SUBJECT_INFO[s.id]).map((s) => ({ ...SUBJECT_INFO[s.id], ...s }));
// Every subject shown on the home page, including the coming-soon ones.
export const subjectList = () => S.allSubjects();

export const subjectBySlug = (name) => Object.values(SUBJECT_INFO).find((s) => s.name === name);
export const questionByNo = (sid, pid, qno) => QUESTIONS.find((q) => q.subject === sid && q.paper === pid && String(q.qno) === String(qno));
export { SUBJECTS };

// The shape the question runner (QuizApp) expects on the client.
export const forQuiz = (q) => ({
  id: q.id, qno: q.qno, text: q.text, type: q.type,
  choices: q.choices || null,
  answer: typeof q.answer === 'number' ? q.answer : null,
  steps: q.steps || [], final: q.final || '', fig: q.fig || null,
  hint: q.hint || '', source: q.source || '', figNote: !!q.figNote,
  img: q.img || '', imgAlt: q.imgAlt || '',
  paperUrl: paperOf(q.paper).url || '', paperLabel: paperOf(q.paper).label,
  chapterName: (chapterById(q.subject, q.ch) || {}).name || '',
  sid: q.subject, ch: q.ch,
  href: S.questionUrl(q),
});
