// JSON-LD للأسئلة: Quiz + Question + Answer زي ما جوجل موثّق للـEducation Q&A.
// كل حاجة بتتبني من الداتا نفسها (نفس اللي الصفحة بتعرضه)، مش مكتوبة بالإيد،
// فأي سؤال بيتحجب أو يتغير نصه بيتغير الـstructured data معاه.
import { SITE_URL } from '../data/index.js';

const abs = (u) => (u ? new URL(u, SITE_URL).href : undefined);

const answerLd = (text, position, comment) => ({
  '@type': 'Answer',
  position,
  text,
  ...(comment ? { comment: { '@type': 'Comment', text: comment } } : {}),
});

// شرح السؤال: خطوات الحل لو موجودة، وإلا الإجابة النهائية
const explanationOf = (q) => {
  const steps = (q.steps || []).filter(Boolean);
  if (steps.length) return steps.join('\n');
  return String(q.final || '').trim();
};

export const questionLd = (q, { url, subjectName, chapterName, paperLabel } = {}) => {
  const choices = (q.choices || []).filter((c) => c !== null && c !== undefined && String(c).trim() !== '');
  const explanation = explanationOf(q);
  const node = {
    '@type': 'Question',
    eduQuestionType: 'Flashcard',
    learningResourceType: 'Practice problem',
    name: String(q.text || '').slice(0, 300),
    text: q.text,
    ...(explanation ? { comment: { '@type': 'Comment', text: explanation } } : {}),
    ...(url ? { url: abs(url) } : {}),
    ...(chapterName || subjectName
      ? { educationalAlignment: [{
          '@type': 'AlignmentObject',
          alignmentType: 'educationalSubject',
          targetName: [subjectName, chapterName].filter(Boolean).join(' — '),
        }] }
      : {}),
  };
  if (q.type === 'mcq' && choices.length) {
    // الاختيارات كلها suggestedAnswer، والصح منها في acceptedAnswer
    node.suggestedAnswer = choices.map((c, i) => answerLd(c, i));
    if (q.answer !== null && q.answer !== undefined && choices[q.answer] !== undefined) {
      node.acceptedAnswer = answerLd(choices[q.answer], Number(q.answer), explanation || undefined);
    }
  } else if (String(q.final || '').trim()) {
    node.acceptedAnswer = answerLd(String(q.final).trim(), 0, explanation || undefined);
  }
  return node;
};

export const quizLd = ({ name, description, url, questions, about }) => ({
  '@context': 'https://schema.org',
  '@type': 'Quiz',
  name,
  ...(description ? { description } : {}),
  ...(url ? { url: abs(url) } : {}),
  ...(about ? { about: { '@type': 'Thing', name: about } } : {}),
  educationalLevel: 'secondary',
  inLanguage: 'ar',
  hasPart: questions,
});

// صفحة سؤال واحدة: Quiz فيه سؤال واحد، عشان جوجل يقراها كوحدة كاملة
export const singleQuestionLd = (q, meta) =>
  quizLd({ ...meta, questions: [questionLd(q, meta)] });

export const jsonLdScript = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
