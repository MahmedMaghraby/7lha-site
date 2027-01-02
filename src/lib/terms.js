// تعريب المصطلحات في مسار العربي للأحياء — وقت التحميل، مش في الداتابيز.
// كل عربي هنا مأخوذ حرفياً من كتاب الوزارة (Biology_ARABIC_Sec3.pdf) والصفحة
// جنبه، عشان أي مصطلح يتسأل عنه نلاقي إحنا جبناه منين.
//
// القاعدة اللي بنمشي عليها: الرموز (DNA/RNA/mRNA/tRNA/rRNA/ATP/ADP/NAD/ADH/
// TSH/ACTH/FSH/LH/GH/PCR) بتفضل لاتيني زي ما الكتاب بيعمل. اللي مش في القاموس
// بيفضل إنجليزي وبيتحسب في الاستثناءات — مش بنخترع ترجمة.
export const TERMS = {
  // الصفحة | العربي
  'lactic acid': ['حمض اللاكتيك', 20],
  'spinous process': ['النتوء الشوكي', 9],
  'transverse process': ['النتوء المستعرض', 9],
  'pectoral girdle': ['الحزام الصدري', 22],
  'pelvic girdle': ['الحزام الحوضي', 22],
  'synovial joints': ['المفاصل الزلالية', 22],
  'cruciate ligaments': ['الأربطة الصليبية', 22],
  'pituitary gland': ['الغدة النخامية', 27],
  'growth hormone': ['هرمون النمو', 29],
  'exocrine glands': ['الغدد القنوية', 27],
  'endocrine glands': ['الغدد الصماء', 27],
  'mixed glands': ['الغدد المشتركة أو المختلطة', 27],
  'islets of langerhans': ['جزر لانجرهانز', 34],
  'alpha cells': ['خلايا ألفا', 34],
  'beta cells': ['خلايا بيتا', 34],
  'diabetes mellitus': ['داء البول السكري', 34],
  'self-pollination': ['التلقيح الذاتي', 56],
  'cross-pollination': ['التلقيح الخلطي', 56],
  'pollen tube': ['أنبوبة اللقاح', 56],
  'tube nucleus': ['النواة الأنبوبية', 56],
  'generative nucleus': ['النواة المولدة', 56],
  'false fruit': ['الثمرة الكاذبة', 58],
  'vas deferens': ['الوعاء الناقل', 58],
  'seminal vesicles': ['الحويصلتان المنويتان', 58],
  'leading strand': ['الشريط القائد', 114],
  'lagging strand': ['الشريط المتأخر', 114],
  'okazaki fragments': ['قطع أوكازاكي', 114],
  'replication fork': ['شوكة التضاعف', 112],
  'negative feedback': ['التغذية الراجعة السالبة', 31],
  'b-lymphocytes': ['الخلايا البائية', 85],
  'adenohypophysis': ['الجزء الغدي', 28],
  'neurohypophysis': ['الجزء العصبي', 28],
  'parthenocarpy': ['الثمار العذرية', 58],
  'spermatogenesis': ['تكوين الحيوانات المنوية', 60],
  'fertilization': ['الإخصاب', 49],
  'reproduction': ['التكاثر', 42],
  'pollination': ['التلقيح', 54],
  'transcription': ['النسخ', 124],
  'translation': ['الترجمة', 128],
  'replication': ['التضاعف', 124],
  'sporogony': ['التكاثر بالجراثيم', 44],
  'regeneration': ['التجدد', 44],
  'epididymis': ['البربخ', 58],
  'progesterone': ['البروجسترون', 35],
  'testosterone': ['التستوستيرون', 35],
  'androsterone': ['الأندروستيرون', 35],
  'aldosterone': ['الألدوستيرون', 33],
  'parathormone': ['الباراثورمون', 32],
  'calcitonin': ['الكالسيتونين', 30],
  'thyroxine': ['الثيروكسين', 30],
  'oestradiol': ['الإستراديول', 35],
  'oestrogen': ['الإستروجين', 35],
  'androgens': ['الأندروجينات', 35],
  'glucagon': ['الجلوكاجون', 34],
  'insulin': ['الأنسولين', 34],
  'glycogen': ['الجليكوجين', 20],
  'glucose': ['الجلوكوز', 34],
  'acromegaly': ['الأكروميجالي', 29],
  'gigantism': ['العملقة', 29],
  'dwarfism': ['القزامة', 29],
  'prolactin': ['الهرمون المنبه لإفراز اللبن', 29],
  'gonads': ['الغدد التناسلية', 35],
  'relaxin': ['الريلاكسين', 35],
  'endosperm': ['الإندوسبيرم', 57],
  'cotyledon': ['الفلقة', 57],
  'micropyle': ['النقير', 57],
  'testa': ['غلاف البذرة', 57],
  'prostate': ['غدة البروستاتا', 58],
  'scrotum': ['الصفن', 58],
  'urethra': ['مجرى البول', 58],
  'testes': ['الخصيتان', 59],
  'testis': ['الخصية', 60],
  'thymus': ['الغدة التيموسية', 27],
  'pituitary': ['الغدة النخامية', 27],
  'pancreas': ['البنكرياس', 34],
  'histones': ['الهستونات', 116],
  'plasmodium': ['البلازموديوم', 50],
  'macrophages': ['الخلايا البلاعمية', 86],
  'antibodies': ['الأجسام المضادة', 85],
  'antibody': ['جسم مضاد', 85],
  'immunity': ['المناعة', 77],
  'innate': ['المناعة الطبيعية', 77],
  'adaptive': ['المناعة المكتسبة', 77],
  'antigen': ['مولد الضد', 85],
  'ligase': ['إنزيم الربط', 114],
  'helicase': ['إنزيم فك اللولب', 112],
  'polymerase': ['إنزيم البلمرة', 113],
  'primase': ['إنزيم البريميز', 113],
  'primers': ['البادئ', 113],
  'mitosis': ['الانقسام الميتوزي', 46],
  'meiosis': ['الانقسام الميوزي', 45],
  'sperm': ['الحيوانات المنوية', 60],
  'embryo': ['الجنين', 46],
  'zygote': ['الزيجوت', 57],
  'ovules': ['البويضات', 55],
  'ovule': ['البويضة', 55],
  'ovary': ['المبيض', 55],
  'budding': ['التبرعم', 42],
  'seeds': ['البذور', 57],
  'pollen': ['حبوب اللقاح', 56],
  'anther': ['المتك', 56],
  'stigma': ['الميسم', 56],
  'fruit': ['الثمرة', 57],
  'muscles': ['العضلات', 16],
  'muscle': ['العضلة', 16],
  'movement': ['الحركة', 21],
  'skeletal': ['الهيكلي', 21],
  'sarcolemma': ['الساركوليما', 16],
  'sarcomeres': ['القطعة العضلية', 16],
  'actin': ['الأكتين', 16],
  'myosin': ['الميوسين', 16],
  'tendon': ['الوتر', 11],
  'ligaments': ['الأربطة', 11],
  'cartilage': ['الغضروف', 11],
  'articular': ['مفصلي', 11],
  'vertebra': ['الفقرة', 9],
  'sternum': ['عظمة القص', 9],
  'clavicle': ['الترقوة', 9],
  'scapula': ['لوح الكتف', 9],
  'humerus': ['العضد', 10],
  'radius': ['الكعبرة', 10],
  'ulna': ['الزند', 10],
  'glenoid': ['التجويف الحقاني', 10],
  'nervous': ['العصبي', 30],
  'gland': ['الغدة', 27],
  'glands': ['الغدد', 27],
  'system': ['الجهاز', 21],
  'cortex': ['القشرة', 32],
  'adrenal': ['الغدة الكظرية', 32],
  'thyroid': ['الغدة الدرقية', 30],
  'liver': ['الكبد', 33],
  'gene': ['الجين', 118],
  'cells': ['الخلايا', 105],
  'cell': ['الخلية', 105],
  'strand': ['الشريط', 124],
  'tubules': ['النبيبات', 30],
  'sexual': ['الجنسي', 49],
  'xylem': ['الخشب', 81],
  'cytoplasm': ['السيتوبلازم', 118],
  'metabolism': ['التمثيل الغذائي', 29],
  'feedback': ['التغذية الراجعة', 31],
  'ribosome': ['الريبوسوم', 125],
  'chloroplasts': ['البلاستيدات الخضراء', 10],
};

const KEYS = Object.keys(TERMS).sort((a, b) => b.length - a.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORD = new Map(KEYS.map((k) => [k, new RegExp(`(?<![A-Za-z\\-])${esc(k)}(?![A-Za-z\\-])`, 'gi')]));

// قاعدة واحدة: بنستبدل مصطلح إنجليزي بس لما يكون المصطلح كامل لوحده.
// ممنوع نستبدل كلمة جوه عبارة إنجليزي أطول — ده اللي كان بيطلع «الـsuperior مفصلي process».
const LATIN_RUN = /[A-Za-z][A-Za-z'\-]*(?: [A-Za-z][A-Za-z'\-]*)*/g;
const exact = (raw) => TERMS[String(raw || '').trim().toLowerCase()] || null;

export const arabizeTerms = (text) => {
  let s = String(text == null ? '' : text);
  if (!/[A-Za-z]/.test(s)) return s;
  // ١) «الـ» + مصطلح إنجليزي: بنحاول المصطلح كامل، ولو مش معروف بنسيبه زي ما هو.
  s = s.replace(/الـ\s*([A-Za-z][A-Za-z'\-]*(?: [A-Za-z][A-Za-z'\-]*){0,3})/g, (m, run) => {
    const hit = exact(run);
    if (!hit) return m;
    const ar = hit[0];
    return ar.startsWith('ال') ? ar : `ال${ar}`;
  });
  // ٢) مصطلح إنجليزي لوحده، بشرط إنه المصطلح كله مش جزء من عبارة أطول.
  s = s.replace(LATIN_RUN, (run) => {
    const hit = exact(run);
    return hit ? hit[0] : run;
  });
  return s;
};
