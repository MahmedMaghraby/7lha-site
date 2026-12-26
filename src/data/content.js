import { AUTO } from './content.auto.js';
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
const CHAPTERS_MANUAL = {
  "history": [
    {
      "id": 1,
      "name": "الحملة الفرنسية على مصر والشام",
      "page": 1
    },
    {
      "id": 2,
      "name": "بناء الدولة الحديثة فى مصر",
      "page": 13
    },
    {
      "id": 3,
      "name": "مصر منذ الثورة العرابية حتى الحرب العالمية الأولى",
      "page": 43
    },
    {
      "id": 4,
      "name": "مصر بعد الحرب العالمية الأولى",
      "page": 67
    },
    {
      "id": 5,
      "name": "التوسع الاستعمارى فى البلاد العربية قبل الحرب العالمية الأولى حتى الاستقلال",
      "page": 89
    },
    {
      "id": 6,
      "name": "التوسع الاستعمارى فى البلاد العربية الواقعة تحت الحكم العثمانى بعد الحرب العالمية الأولى وحتى الاستقلال",
      "page": 100
    },
    {
      "id": 7,
      "name": "مصر وقضايا العالم العربى المعاصر",
      "page": 108
    },
    {
      "id": 8,
      "name": "ثورتا ٢٥ يناير ٢٠١١م و٣٠ يونيه ٢٠١٣م",
      "page": 140
    }
  ],
  "physics": [
    {
      "id": 1,
      "name": "التيار الكهربي وقانون أوم وقانون كيرتشوف",
      "page": 2,
      "unit": "الوحدة الأولى: الكهربية التيارية والكهرومغناطيسية"
    },
    {
      "id": 2,
      "name": "التأثير المغناطيسي والتيار الكهربي",
      "page": 25,
      "unit": "الوحدة الأولى: الكهربية التيارية والكهرومغناطيسية"
    },
    {
      "id": 3,
      "name": "الحث الكهرومغناطيسي",
      "page": 54,
      "unit": "الوحدة الأولى: الكهربية التيارية والكهرومغناطيسية"
    },
    {
      "id": 4,
      "name": "دوائر التيار المتردد",
      "page": 90,
      "unit": "الوحدة الأولى: الكهربية التيارية والكهرومغناطيسية"
    },
    {
      "id": 5,
      "name": "ازدواجية الموجة والجسيم",
      "page": 107,
      "unit": "الوحدة الثانية: مقدمة في الفيزياء الحديثة"
    },
    {
      "id": 6,
      "name": "الأطياف الذرية",
      "page": 121,
      "unit": "الوحدة الثانية: مقدمة في الفيزياء الحديثة"
    },
    {
      "id": 7,
      "name": "الليزر",
      "page": 134,
      "unit": "الوحدة الثانية: مقدمة في الفيزياء الحديثة"
    },
    {
      "id": 8,
      "name": "الإلكترونيات الحديثة",
      "page": 154,
      "unit": "الوحدة الثانية: مقدمة في الفيزياء الحديثة"
    }
  ]
};
const QUESTIONS_MANUAL = [
{
    "id": "p07",
    "subject": "physics",
    "lang": "ar",
    "ch": 3,
    "paper": "p1",
    "qno": 13,
    "type": "mcq",
    "diff": "متوسط",
    "text": "يسقط مغناطيس رأسيًا داخل ملف لولبي متصل بجلفانومتر حساس، وعند استقراره في منتصف الملف ينحرف مؤشر الجلفانومتر ثم يعود إلى الصفر. ما التفسير الصحيح لعودة المؤشر إلى الصفر؟",
    "fig": "مغناطيس يسقط داخل ملف لولبي رأسي، والملف موصول بجلفانومتر.",
    "choices": [
      "توقف المغناطيس عن العمل كمصدر للمجال المغناطيسي",
      "انعدام كمية الحركة بين المغناطيس والملف",
      "انعدام السرعة النسبية بين المغناطيس والملف",
      "مقاومة الملف للتيار المستحث أصبحت كبيرة جدًا عند استقرار المغناطيس"
    ],
    "answer": 2,
    "steps": [
      "انحراف الجلفانومتر يحتاج تيارًا مستحثًا، والتيار المستحث يحتاج قوة دافعة كهربية مستحثة.",
      "القوة الدافعة المستحثة emf = −N dΦ/dt، أي لازم الفيض المغناطيسي الذي يخترق الملف يتغير مع الزمن.",
      "عند استقرار المغناطيس في منتصف الملف تصبح السرعة النسبية بينه وبين الملف = صفر، فيثبت الفيض عند قيمة عظمى ثابتة ولا يتغير، فتصبح emf = صفر والتيار = صفر ويعود المؤشر إلى الصفر.",
      "إذن التفسير هو انعدام السرعة النسبية، وليس توقف المغناطيس عن توليد المجال (المجال موجود لكنه ثابت)."
    ],
    "final": "ج — انعدام السرعة النسبية بين المغناطيس والملف"
  }
];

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

export const QUESTIONS = [...QUESTIONS_MANUAL, ...autoQuestions];
// Held questions stay in the data and out of the site.
export const HELD = AUTO.HELD || { bySubject: {}, byPaper: {} };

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
