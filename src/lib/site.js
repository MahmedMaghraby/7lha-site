import { PAPERS, SUBJECTS, SUBJECT_INFO, CHAPTERS, QUESTIONS } from '../data/content.js';

export const SITE_NAME = 'حلّها';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const ar = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);

export const subjectInfo = (sid) => SUBJECT_INFO[sid];
export const subjectName = (sid) => (SUBJECT_INFO[sid] ? SUBJECT_INFO[sid].name : '');
export const chaptersOf = (sid) => CHAPTERS[sid] || [];
export const questionsOf = (sid) => QUESTIONS.filter((q) => q.subject === sid);
export const paperOf = (pid) => PAPERS[pid];
export const questionCount = (sid) => questionsOf(sid).length;

export const allSubjects = () =>
  ['science', 'arts'].flatMap((stream) =>
    SUBJECTS[stream].map((s) => ({ ...s, stream, name: subjectName(s.id) || s.name }))
  );

export const chapterById = (sid, id) => chaptersOf(sid).find((c) => c.id === Number(id));

export function slug(text, max = 56) {
  const s = String(text)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[«»"'’‘.,،؛:!?()\[\]{}<>\/\\|+*=_~`^%$#@&]/g, ' ')
    .replace(/[\s\u00A0]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf('-'), 12)).replace(/-$/, '');
}

export const subjectUrl = (sid) => `/${subjectName(sid)}/`;
export const chapterUrl = (sid, ch) => `${subjectUrl(sid)}الباب/${slug(ch.name)}/`;
export const paperUrl = (sid, pid) => `${subjectUrl(sid)}الورقة/${slug(paperOf(pid).label)}/`;
export const questionUrl = (q) => `${paperUrl(q.subject, q.paper)}${q.qno}/`;
export const practiceUrl = (sid, ch) => `${subjectUrl(sid)}تدريب/${slug(ch.name)}/`;
export const chapterPath = (sid, chId) => chapterUrl(sid, chapterById(sid, chId));

const firstClause = (text, n = 60) => {
  const t = String(text).replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > 24 ? cut.slice(0, sp) : cut).replace(/[،.:؟]+$/, '') + '…';
};

export const questionTitle = (q) =>
  `${firstClause(q.text)} — ${subjectName(q.subject)} ٣ث`;

export const questionDescription = (q) => {
  const p = paperOf(q.paper);
  const ch = chapterById(q.subject, q.ch);
  return `${firstClause(q.text, 70)} سؤال ${ar(q.qno)} من ${p.full}، ${ch ? ch.name : ''}. الحل خطوة بخطوة والإجابة الصحيحة.`;
};

export const subjectDescription = (sid) => {
  const info = subjectInfo(sid);
  return `أسئلة ${info.name} للصف الثالث الثانوي مقسمة على ${ar(chaptersOf(sid).length)} أبواب من كتاب الوزارة، ${ar(questionCount(sid))} سؤالًا من النماذج الاسترشادية، بحث في نص السؤال وحل خطوة بخطوة لكل سؤال.`;
};

export const chapterDescription = (sid, ch) => {
  const n = questionsOf(sid).filter((q) => q.ch === ch.id).length;
  return `كل أسئلة ${ch.name} في ${subjectName(sid)} ٣ث: ${ar(n)} سؤالًا من نماذج الوزارة، مع الباب والورقة والسنة والحل خطوة بخطوة.`;
};

export const paperDescription = (pid) => {
  const p = paperOf(pid);
  const n = QUESTIONS.filter((q) => q.paper === pid).length;
  return `${p.full}: ${ar(n)} سؤالًا محلولًا، كل سؤال معلَّم ببابه ورقمه في الورقة، والحل خطوة بخطوة.`;
};

export const chapterQuestions = (sid, chId) => questionsOf(sid).filter((q) => q.ch === Number(chId));
export const paperQuestions = (pid) =>
  QUESTIONS.filter((q) => q.paper === pid).sort((a, b) => a.qno - b.qno);

export const neighbours = (q) => {
  const list = paperQuestions(q.paper);
  const i = list.findIndex((x) => x.id === q.id);
  return { prev: list[i - 1] || null, next: list[i + 1] || null, index: i + 1, total: list.length };
};

export const relatedInChapter = (q, limit = 4) =>
  chapterQuestions(q.subject, q.ch).filter((x) => x.id !== q.id).slice(0, limit);

export const answerLetter = (q) => ['أ', 'ب', 'ج', 'د'][q.answer] || '';
