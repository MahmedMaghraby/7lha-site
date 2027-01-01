// كتالوج صناديق صفحة «حلّها» (صفحة الدعم). الترتيب هو اللي محمد طلبه بالحرف.
// كل صندوق: مسار الصفحة، العنوان بالعربي والإنجليزي، سطر قصير، وأيقونة SVG.
export const BOXES = [
  // «أسئلة حلّيتها» كان مكتوب بالإيد في صفحة «حلّها». بقى في الكتالوج زي الباقي،
  // وبيرسم كرسم بياني مش كارت (kind: 'chart') عشان شكله يفضل زي ما هو.
  {
    id: 'solved',
    href: '/أخطائي/',
    kind: 'chart',
    title: 'أسئلة حلّيتها',
    titleEn: 'Questions you solved',
    lead: 'آخر ٧ أيام',
    leadEn: 'Last 7 days',
    icon: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15v-3M12 15V8M16 15v-5"/>',
  },
  // ١ يناير ٢٠٢٧: محمد سأل «هي بندخلها منين» — التاب كان موجود ومحدش يقدر يوصله.
  // الزرار ده أول حاجة في الشبكة عشان يبان من غير سكرول على الموبايل.
  {
    id: 'tricks',
    href: '/تريكات/',
    title: 'تريكات',
    titleEn: 'Tricks',
    lead: 'العلاقات اللي بتتكرر في الامتحان، من أسئلة السنين.',
    leadEn: 'The relations that keep showing up in exams, from past papers.',
    icon: '<path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8z"/>',
  },
  {
    id: 'summaries',
    href: '/لوحتي/ملخصات/',
    title: 'مراجعات To-the-point',
    titleEn: 'To-the-point summaries',
    lead: 'ملخص PDF قصير لكل درس، من غير حشو.',
    leadEn: 'A short PDF summary for every lesson.',
    icon: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h6M10 16h6"/>',
  },
  {
    id: 'notes',
    href: '/لوحتي/نوتس/',
    title: 'ملاحظاتي',
    titleEn: 'My notes',
    lead: 'نوتس بتكتبها بنفسك وتفضل محفوظة.',
    leadEn: 'Notes you write yourself, kept for later.',
    icon: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/>',
  },
  {
    id: 'review-tips',
    href: '/لوحتي/نصائح-المراجعة/',
    title: 'نصائح المراجعة',
    titleEn: 'Revision tips',
    lead: 'إزاي تراجع بسرعة وانت فاهم، مش بتحفظ.',
    leadEn: 'How to revise fast, understanding first.',
    icon: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3 11v2h6v-2a6 6 0 0 0-3-11z"/>',
  },
  {
    id: 'behind-tips',
    href: '/لوحتي/نصائح-المراكم/',
    title: 'نصائح المراكم',
    titleEn: 'Catch-up tips',
    lead: 'متأخر ومش عارف تبدأ منين؟ ابدأ من هنا.',
    leadEn: 'Behind schedule? Start here.',
    icon: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  },
  {
    id: 'review-plan',
    href: '/لوحتي/خطة-المراجعة/',
    title: 'خطة المراجعة',
    titleEn: 'Revision plan',
    lead: 'خطة مراجعة على موادك، يوم بيوم.',
    leadEn: 'A day-by-day revision plan for your subjects.',
    icon: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9 15l2 2 4-4"/>',
  },
  {
    id: 'laws',
    href: '/لوحتي/القوانين/',
    title: 'القوانين والعلاقات',
    titleEn: 'Laws & relationships',
    lead: 'علاقات المواد مرسومة: الجراف، والفخ الشائع، وسؤال من الموقع.',
    leadEn: 'Relationships drawn out: the graph, the common trap, and a real question.',
    icon: '<path d="M12 4v16M6 8h12"/><path d="M6 8l-3 6h6z"/><path d="M18 8l-3 6h6z"/><path d="M9 20h6"/>',
  },
  {
    id: 'cards',
    href: '/لوحتي/بطاقات/',
    title: 'بطاقات سريعة',
    titleEn: 'Flashcards',
    lead: 'كروت سؤال وجواب، تقلّبها وتقيّم نفسك.',
    leadEn: 'Flip cards, rate yourself, repeat the ones you miss.',
    icon: '<rect x="3" y="8" width="12" height="12" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>',
  },
  {
    id: 'timetable',
    href: '/لوحتي/الجدول/',
    title: 'الجدول',
    titleEn: 'Timetable',
    lead: 'جدولك الأسبوعي على موادك.',
    leadEn: 'Your weekly timetable.',
    icon: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M9 5v14M15 5v14"/>',
  },
  {
    id: 'grade-calc',
    href: '/لوحتي/حاسبة/',
    title: 'حاسبة الدرجة',
    titleEn: 'Grade calculator',
    lead: 'احسب درجتك المتوقعة من غير وجع دماغ.',
    leadEn: 'Work out your expected grade.',
    icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/>',
  },
  {
    id: 'my-plan',
    href: '/لوحتي/خطتي/',
    title: 'خطتي',
    titleEn: 'My plan',
    lead: 'اكتب اللي عايز تعمله، وشيّك عليه.',
    leadEn: 'Write what you want to do, tick it off.',
    icon: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 5.5 5.5 7 8 4.5"/><path d="M4 11.5 5.5 13 8 10.5"/><path d="M4 17.5 5.5 19 8 16.5"/>',
  },
  {
    id: 'my-lessons',
    href: '/لوحتي/دروسي/',
    title: 'دروسي',
    titleEn: 'My lessons',
    lead: 'يوم كل مادة، ووصلت لحد فين.',
    leadEn: 'Your subject days and where you got to.',
    icon: '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
  },
  {
    id: 'encourage',
    href: '/لوحتي/تشجيع/',
    title: 'تشجيع',
    titleEn: 'Encouragement',
    lead: 'كلام يشدّك لما تحس إنك مش قادر، وإزاي تتعامل مع التوتر.',
    leadEn: 'A push when it feels heavy, and how to handle exam nerves.',
    icon: '<path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9z"/>',
  },
];

export const boxById = (id) => BOXES.find((b) => b.id === id);

// مفاتيح تشغيل/إيقاف الأقسام: مصدرها الوحيد public/site-flags.json في الريبو.
// البناء بيقراها، فأي قسم متقفول بيختفي من الصفحة للطلبة كلهم (مش للأدمن بس).
// أي مفتاح مش موجود = مفتوح، عشان إضافة قسم جديد ماتحتاجش تعديل في ملف المفاتيح.
import fs from 'node:fs';
import path from 'node:path';

export function readSiteFlags() {
  const out = {};
  let raw = {};
  try {
    raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'site-flags.json'), 'utf8'));
  } catch (e) {
    raw = {};
  }
  for (const b of BOXES) out[b.id] = raw[b.id] !== false;
  return out;
}
