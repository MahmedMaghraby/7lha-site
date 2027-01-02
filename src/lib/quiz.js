// قواعد الكويز المشتركة بين بناء الفهارس والصفحة: إيه السؤال اللي ينفع
// يدخل كويز، وإزاي بنقسّم الأسئلة على دروس.
export const QUIZ_MAX = 10;

// اختيار من متعدد بإجابة مقروءة واختيارين على الأقل. المقالي والصور الناقصة
// والسؤال اللي إجابته مش مقروءة مالهمش مكان في كويز بيتصحّح آلي.
export const quizReady = (x) => String(x.type || 'mcq') === 'mcq'
  && Array.isArray(x.choices) && x.choices.length >= 2
  && typeof x.answer === 'number' && x.answer >= 0;

// مفتاح الدرس في المسار: رقم الدرس، و«x» للسؤال اللي ملهوش درس.
export const lessonKeyOf = (x) => (x.lesson && x.lesson.number != null ? String(x.lesson.number) : 'x');
