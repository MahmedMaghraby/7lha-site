// بيانات صفحة السؤال وقت الطلب.
//
// صفحة السؤال بقت SSR (عشان الـ١٣ ألف ملف الثابت كانوا بيعدّوا حد Cloudflare).
// يعني الـWorker لازم يجيب السؤال من الداتابيز بنفسه: السنابشوت ١٧ ميجا ومش
// هينفع يتحمّل مع السكربت. الشكل اللي بنرجّعه هو نفسه اللي كان بيتبني وقت
// البناء (نفس أسماء الحقول)، عشان الصفحة والكروت ماتتغيّرش.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-public.js';
import { CHAPTERS } from '../data/meta.generated.js';
import { splitSteps } from './steps.js';
import { stripEnglishGloss } from './arabic.js';
import { arabizeTerms } from './terms.js';
import { subjectPath } from './site.js';
import { isHiddenPaper } from './hidden-papers.js';

const HDR = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };
// مهلة قصيرة: لو سوبابيز وقعت أو بطّأت، الصفحة تفشل بسرعة وتعرض رسالة بدل ما تعلّق.
const SB_TIMEOUT_MS = 2500;
const sb = async (path) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: HDR,
    signal: AbortSignal.timeout(SB_TIMEOUT_MS),
  });
  if (!r.ok) throw new Error(`supabase ${r.status}: ${path.slice(0, 80)}`);
  return r.json();
};

const ANSWER_LETTERS = {
  'أ': 0, 'ا': 0, 'a': 0, 'A': 0, '1': 0, '١': 0,
  'ب': 1, 'b': 1, 'B': 1, '2': 1, '٢': 1,
  'ج': 2, 'c': 2, 'C': 2, '3': 2, '٣': 2,
  'د': 3, 'd': 3, 'D': 3, '4': 3, '٤': 3,
  'هـ': 4, 'ه': 4, 'e': 4, 'E': 4, '5': 4, '٥': 4,
};
const answerIndex = (v) => {
  const t = String(v ?? '').trim();
  return t in ANSWER_LETTERS ? ANSWER_LETTERS[t] : -1;
};
const FIGURE = /الشكل|المقابل|الرسم|قطاع|منظر|المخطط/;
const isEnSubject = (sid) => /_en$/.test(String(sid));

// نفس اللي بيحصل وقت البناء في content.js: العربي بيتشال منه الشرح الإنجليزي
// بين قوسين، ومصطلحات الأحياء بتتعرب.
const arabicOnly = (q) => {
  if (isEnSubject(q.subject)) return q;
  const ar = q.subject === 'biology' ? (t) => arabizeTerms(stripEnglishGloss(t)) : stripEnglishGloss;
  return {
    ...q,
    text: ar(q.text),
    choices: (q.choices || []).map((c) => ar(c)),
    steps: (q.steps || []).map((s) => ar(s)),
    hint: ar(q.hint),
    final: ar(q.final),
  };
};

export async function loadQuestion(params) {
  const paperSlug = String(params.paper || '');
  const qno = Number(params.qno);
  if (!paperSlug || !Number.isFinite(qno)) return null;

  // ورقة مخفية = مفيش صفحة، حتى في الـSSR. الحجب في البناء لوحده ماكانش كفاية:
  // صفحة السؤال بتقرا من الداتابيز مباشرة، فكانت بتخدم أسئلة الأوراق المخفية.
  if (isHiddenPaper(paperSlug)) return null;
  const papers = await sb(`papers?select=id,slug,subject_id&slug=eq.${encodeURIComponent(paperSlug)}`);
  const paper = papers[0];
  if (!paper) return null;

  const [subjects, rows, numbers] = await Promise.all([
    sb(`subjects?select=id,slug&id=eq.${paper.subject_id}`),
    sb(`questions?select=*,chapters(number,name_ar)&paper_id=eq.${paper.id}&question_no=eq.${qno}`),
    sb(`questions?select=external_id,question_no,printed_number&paper_id=eq.${paper.id}&flagged=eq.false&order=question_no`),
  ]);
  const subject = subjects[0];
  const row = rows[0];
  if (!subject || !row) return null;
  // المسار في اللينك لازم يطابق المادة الصح، وإلا الصفحة دي بتتخدم من مسار تاني.
  if (String(params.subject || '') !== subjectPath(subject.slug)) return null;
  // السؤال المحجوب مالوش صفحة، زي ما كان وقت البناء.
  if (row.flagged === true) return null;

  const sid = subject.slug;
  const chapters = CHAPTERS[sid] || [];
  const chName = String((row.chapters && row.chapters.name_ar) || '').trim();
  let ch = (chapters.find((c) => String(c.name || '').trim() === chName) || {}).id;
  if (!ch) ch = chapters[0] ? chapters[0].id : 1;

  const rawType = String(row.type || '').trim();
  const type = rawType === 'essay' || rawType === 'short_answer' || rawType === 'short' ? 'essay' : 'mcq';
  const choices = type === 'mcq'
    ? (() => {
        const c = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'choice_e'].map((k) => String(row[k] ?? '').trim());
        while (c.length && !c[c.length - 1]) c.pop();
        return c;
      })()
    : null;
  // مفتاح الوزارة ممكن يقبل أكتر من إجابة: "A|B". بنحفظهم كلهم في answers،
  // وأول واحد في answer عشان أي كود قديم لسه شغال.
  const answerList = type === 'mcq'
    ? String(row.correct_choice || '').split(/[|,\/]+/).map((x) => answerIndex(x)).filter((i) => i >= 0)
    : [];
  const answer = answerList.length ? answerList[0] : null;
  // سؤال اختيار من متعدد مفيهوش مفتاح منشور (ورقة needs_key) ليه صفحة برضه:
  // الصفحة بتعرض السؤال والاختيارات، والتصحيح بيتخطاه. الشرط الوحيد إن الاختيارات موجودة.
  if (type === 'mcq' && choices.some((c) => !c)) return null;

  const text = String(row.question_text || '').trim();
  const img = String(row.image || '').trim();
  const note = (() => {
    const m = String(row.answer_provenance || '').trim().match(/^note:\s*([\s\S]+)$/i);
    return m ? m[1].trim() : '';
  })();

  const q = arabicOnly({
    id: row.external_id,
    subject: sid,
    lang: 'ar',
    ch,
    paper: paper.slug,
    qno: Number(row.question_no),
    marks: Number(row.marks || 0),
    passageId: String(row.passage_id || ''),
    type,
    text,
    choices,
    answer,
    answers: answerList,
    steps: splitSteps(row.solution_ar),
    final: String(row.final_answer || '').trim(),
    hint: String(row.hint_ar || '').trim(),
    solutionEn: String(row.solution_en || '').trim(),
    hintEn: String(row.hint_en || '').trim(),
    keyTerms: Array.isArray(row.key_terms) ? row.key_terms : [],
    lesson: null,
    source: '',
    img: img ? (img.startsWith('/') ? img : `/${img}`) : '',
    imgAlt: String(row.image_alt || '').trim() || `شكل سؤال ${row.question_no}`,
    figNote: FIGURE.test(text) && !img,
    disputed: row.has_dispute === true || row.has_dispute === 'true',
    // نسب الطلاب مجمّعة وقت البناء في السنابشوت؛ هنا مفيش، فالكارت بيخفي الجزء ده.
    stats: null,
    note,
  });

  return {
    q,
    // الترتيب برقم الورقة المطبوعة: الأسئلة المضافة في آخر الجدول (question_no كبير)
    // لازم تظهر في مكانها المطبوع، مش في آخر الورقة. لو printed_number فاضي نرجع
    // لرقم السؤال — ٦٠٨ ورقة عندها printed_number فاضي، فالـfallback ضروري.
    numbers: numbers
      .slice()
      .sort((a, b) => (Number(a.printed_number) || Number(a.question_no)) - (Number(b.printed_number) || Number(b.question_no)))
      .map((n) => ({ id: n.external_id, qno: n.question_no, subject: sid, paper: paper.slug })),
  };
}
