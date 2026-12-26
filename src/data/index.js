// One door to the content. Every page and component imports from here.
// To move the questions into a database later, change these functions to query
// it — nothing else in src/ reads content.js directly.
import { QUESTIONS, CHAPTERS, PAPERS, SUBJECT_INFO, SUBJECTS, HELD } from './content.js';
import * as S from '../lib/site.js';

export * from '../lib/site.js';

export const allQuestions = () => QUESTIONS;
export const heldCountOf = (sid) => HELD.bySubject[sid] || 0;
export const heldCountOfPaper = (pid) => HELD.byPaper[pid] || 0;
export const questionsOf = (sid) => QUESTIONS.filter((q) => q.subject === sid);
export const chapterQuestions = (sid, ch) => questionsOf(sid).filter((q) => q.ch === ch);
export const paperQuestions = (pid) => QUESTIONS.filter((q) => q.paper === pid).sort((a, b) => a.qno - b.qno);
export const chaptersOf = (sid) => CHAPTERS[sid] || [];
export const chapterById = (sid, id) => chaptersOf(sid).find((c) => c.id === id);
export const chapterBySlug = (sid, s) => chaptersOf(sid).find((c) => S.slug(c.name) === s);
// A paper whose every question is held has nothing to show, so it is not
// listed and its page is not built: an empty paper is worse than a missing one.
export const papersOf = (sid) => (SUBJECT_INFO[sid] ? SUBJECT_INFO[sid].papers.filter((pid) => paperQuestions(pid).length) : []);
export const paperOf = (pid) => S.paperOf(pid);
export const paperYear = (pid) => (PAPERS[pid] && PAPERS[pid].year) || '٢٠٢٦';
export const paperKind = (pid) => (PAPERS[pid] && PAPERS[pid].kind) || 'model';
export const questionYear = (q) => paperYear(q.paper);
export const yearsIn = (list) => [...new Set(list.map(questionYear))];
export const paperBySlug = (sid, s) => papersOf(sid).map((p) => PAPERS[p]).find((p) => S.slug(p.label) === s);
export const subjectInfo = (sid) => SUBJECT_INFO[sid];
export const subjectBySlug = (name) => Object.values(SUBJECT_INFO).find((s) => s.name === name);
export const questionByNo = (sid, pid, qno) => QUESTIONS.find((q) => q.subject === sid && q.paper === pid && String(q.qno) === String(qno));

// أوراق المادة مجمّعة بالشكل اللي صفحة الامتحانات محتاجاه: سنة → نماذج
export const paperTree = (sid) =>
  papersOf(sid).reduce((years, pid) => {
    const y = paperYear(pid);
    const bucket = years.find((x) => x.year === y);
    const entry = { pid, label: paperOf(pid).label, unofficial: S.paperIsUnofficial(pid), kind: paperKind(pid), count: paperQuestions(pid).length, url: S.paperUrl(sid, pid) };
    if (bucket) bucket.papers.push(entry);
    else years.push({ year: y, papers: [entry] });
    return years;
  }, []);

export { SUBJECTS };
