import { AUTO } from './content.auto.js';
import { stripEnglishGloss } from '../lib/arabic.js';
import { arabizeTerms } from '../lib/terms.js';
// Content source: ministry model papers, extracted by the content build.
// physics: 8 chapters / 20 questions from the first 2025-26 guidance model.
// history: 8 chapters / 19 questions from the two 2025-26 guidance models.
const PAPERS_MANUAL = {
  "h1": {
    "id": "h1",
    "year": "٢٠٢٦",
    "subject": "history",
    "label": "النموذج الأول",
    "short": "تاريخ — استرشادي أول",
    "full": "النموذج الاسترشادي الأول — التاريخ — ٢٠٢٥/٢٠٢٦",
    "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/History_3_Secondary_1.pdf"
  },
  "h2": {
    "id": "h2",
    "year": "٢٠٢٦",
    "subject": "history",
    "label": "النموذج الثاني",
    "short": "تاريخ — استرشادي ثانٍ",
    "full": "النموذج الاسترشادي الثاني (اختبار نوفمبر) — ٢٠٢٥/٢٠٢٦",
    "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/History_3_Secondary_2.pdf"
  },
  "p1": {
    "id": "p1",
    "year": "٢٠٢٦",
    "subject": "physics",
    "label": "النموذج الأول",
    "short": "فيزياء — استرشادي أول",
    "full": "النموذج الاسترشادي الأول — الفيزياء — ٢٠٢٥/٢٠٢٦",
    "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_1.pdf"
  },
  "p2": {
    "id": "p2",
    "year": "٢٠٢٦",
    "subject": "physics",
    "label": "النموذج الثاني",
    "short": "فيزياء — استرشادي ثانٍ",
    "full": "النموذج الاسترشادي الثاني — الفيزياء — ٢٠٢٥/٢٠٢٦",
    "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026/Secondry/Secondry3/Term1/Guidance_models_2025_2026/Physics_AR_3_Secondary_2.pdf"
  }
};
const SUBJECTS_MANUAL = {
  "arts": [
    {
      "id": "history",
      "name": "التاريخ",
      "ready": true,
      "count": 19,
      "chapters": 8
    },
    {
      "id": "geography",
      "name": "الجغرافيا",
      "ready": false
    },
    {
      "id": "stats",
      "name": "الإحصاء",
      "ready": false
    }
  ],
  "science": [
    {
      "id": "physics",
      "name": "الفيزياء",
      "ready": true,
      "count": 20,
      "chapters": 8
    },
    {
      "id": "chemistry",
      "name": "الكيمياء",
      "ready": false
    },
    {
      "id": "biology",
      "name": "الأحياء",
      "ready": false
    },
    {
      "id": "math",
      "name": "الرياضيات",
      "ready": false
    }
  ]
};
const SUBJECT_INFO_MANUAL = {
  "history": {
    "id": "history",
    "name": "التاريخ",
    "stream": "arts",
    "title": "التاريخ — الصف الثالث الثانوي (أدبي)",
    "unitName": "فصل",
    "unitPlural": "فصول",
    "bookTitle": "كتاب الوزارة — تاريخ مصر والعرب الحديث والمعاصر",
    "bookUrl": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry3/Term1/StudentBook/History_Sec3.pdf",
    "papers": [
      "h1",
      "h2"
    ]
  },
  "physics": {
    "id": "physics",
    "name": "الفيزياء",
    "stream": "science",
    "title": "الفيزياء — الصف الثالث الثانوي (علمي)",
    "unitName": "باب",
    "unitPlural": "أبواب",
    "bookTitle": "كتاب الوزارة — الفيزياء للصف الثالث الثانوي",
    "bookUrl": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry3/Term1/StudentBook/Physics_Arabic_Sec3.pdf",
    "papers": [
      "p1",
      "p2"
    ]
  }
};
const CHAPTERS_MANUAL = {};
const QUESTIONS_MANUAL = [];

// ---------------------------------------------------------------------------
// Final content: the hand-written subjects above, plus every subject built
// from src/data/questions/*.json (see content.auto.js). Adding a question file
// is enough; nothing below needs to change.
// ---------------------------------------------------------------------------
const autoChapters = { ...AUTO.CHAPTERS };
const autoQuestions = [];

// A subject that already has hand-written chapters (physics, history) keeps
// them: generated chapter ids are shifted past the hand-written ones and the
// generated questions follow the shift.
for (const [sid, list] of Object.entries(AUTO.CHAPTERS)) {
  const manual = CHAPTERS_MANUAL[sid];
  if (!manual || !manual.length) continue;
  const offset = Math.max(...manual.map((c) => c.id), 0);
  const remap = new Map();
  autoChapters[sid] = list.map((c) => {
    remap.set(c.id, c.id + offset);
    return { ...c, id: c.id + offset };
  });
  for (const q of AUTO.QUESTIONS) {
    if (q.subject === sid) autoQuestions.push({ ...q, ch: remap.get(q.ch) || q.ch });
  }
}
const moved = new Set(autoQuestions.map((q) => q.id));
for (const q of AUTO.QUESTIONS) if (!moved.has(q.id)) autoQuestions.push(q);

export const PAPERS = { ...PAPERS_MANUAL, ...AUTO.PAPERS };
export const CHAPTERS = { ...CHAPTERS_MANUAL };
for (const [sid, list] of Object.entries(autoChapters)) {
  CHAPTERS[sid] = CHAPTERS_MANUAL[sid] ? [...CHAPTERS_MANUAL[sid], ...list] : list;
}

export const SUBJECT_INFO = { ...SUBJECT_INFO_MANUAL };
for (const [sid, info] of Object.entries(AUTO.SUBJECT_INFO)) {
  const manual = SUBJECT_INFO_MANUAL[sid];
  SUBJECT_INFO[sid] = manual
    ? {
        ...manual,
        ...info,
        name: manual.name,
        title: manual.title,
        bookTitle: manual.bookTitle,
        bookUrl: manual.bookUrl || info.bookUrl,
        papers: [...manual.papers, ...info.papers],
      }
    : info;
}

// مسار العربي عربي بالكامل: الأقواس الإنجليزية اللي هي ترجمة لكلمة عربية بتتشال
// هنا وقت التحميل (مش في الداتابيز). مسار اللغات (_en) زي ما هو، والرموز
// والصيغ والوحدات بتفضل — القاعدة في src/lib/arabic.js.
// الأحياء كمان بتتعرب مصطلحاتها من قاموس الكتاب (src/lib/terms.js): الشرح
// العربي مكانش يبقى عربي بالكامل وهو فيه مصطلح إنجليزي جوّه الجملة.
const arabicOnly = (q) => {
  if (String(q.subject || '').endsWith('_en')) return q;
  const ar = q.subject === 'biology'
    ? (t) => arabizeTerms(stripEnglishGloss(t))
    : stripEnglishGloss;
  return {
    ...q,
    text: ar(q.text),
    choices: (q.choices || []).map((c) => ar(c)),
    steps: (q.steps || []).map((s) => ar(s)),
    hint: ar(q.hint),
    final: ar(q.final),
  };
};

export const QUESTIONS = [...QUESTIONS_MANUAL, ...autoQuestions].map(arabicOnly);
// Held questions stay in the data and out of the site.
export const HELD = AUTO.HELD || { bySubject: {}, byPaper: {} };
// نسب الطلاب لكل سؤال (محسوبة وقت البناء).
export const STATS = AUTO.STATS || {};

const countOf = (sid) => AUTO.QUESTIONS.filter((q) => q.subject === sid).length;

export const SUBJECTS = Object.fromEntries(
  Object.entries(SUBJECTS_MANUAL).map(([stream, list]) => [
    stream,
    list.map((s) => {
      const info = AUTO.SUBJECT_INFO[s.id];
      if (!info) return s;
      return {
        ...s,
        name: info.name,
        ready: true,
        count: countOf(s.id),
        chapters: (AUTO.CHAPTERS[s.id] || []).length,
      };
    }),
  ])
);
