# حلّها ٣ث

موقع أسئلة النماذج الاسترشادية للصف الثالث الثانوي، مقسمة على أبواب كتاب الوزارة،
مع تدريب سؤال ورا سؤال وحل خطوة بخطوة.

مبني بـ Astro وReact: الكود مكوّنات، وكل صفحة بتطلع HTML جاهز وقت البناء عشان جوجل يقراها.

## التشغيل

```bash
npm install
npm run dev      # معاينة على http://localhost:4321
npm run build    # بيبني الموقع كامل
```

- **أمر البناء:** `npm run build`
- **فولدر المخرج:** `dist`
- **Node:** 18 أو أحدث

## المحتوى والنشر

البناء **مش بيقرا الداتابيز**. بيقرا ملف `tools/content-snapshot.json` المكوميت، عشان كوتة السحب تفضل قريبة من الصفر.

- **`npm run publish`** — الطريق اللي بيتنشر بيه: بيسحب الداتابيز **بس** لو السنابشوت مش موجود
  أو أقدم من ٢٤ ساعة، وغير كده بيبني من السنابشوت الموجود. كده أمر البناء في اللوحة (`build`
  أو `publish`) مش بيفرق، ومفيش سحب ١٧ ميجا مع كل بناء.
- **`npm run build`** — بناء من السنابشوت اللي في الريبو زي ما هو، من غير أي سحب.
- **`npm run content:pull`** — سحب من الداتابيز دلوقتي، مهما كان عمر السنابشوت. لو عدّلت في
  الداتابيز ومشغّلتش سحب، **التعديل مش هيظهر على الموقع**، لأن البناء بيقرا السنابشوت.
- **سحب يومي:** `tools/github-actions/content-pull.yml` (لازم ينتقل لـ`.github/workflows/`) بيسحب كل يوم ويكوميت السنابشوت **بس لو اتغيّر**؛
  البناء على `main` بيمشي لوحده بعده.
- **حراسة:** البناء بيرفض يشتغل لو السنابشوت مش موجود، أو `built_at` ناقص، أو أقل من ١٠٠٠ سؤال،
  أو أقل من ٥ مواد — بدل ما ينشر موقع فاضي ويطلع أخضر.
- **`src/data/supabase/index.js`** ملف مولّد من السنابشوت ومش متتبَّع في git. لو شغّلت
  `npm run dev` على نسخة نضيفة، شغّل `npm run content:pull` مرة الأول.

## النشر على Cloudflare Pages

- Framework preset: **Astro**
- Build command: `npm run build`
- Build output directory: `dist`

## شكل المشروع

```
src/data/content.js     المحتوى: المواد، الأبواب، الأوراق (وفيها السنة)، والأسئلة
src/data/index.js       البوابة الوحيدة للمحتوى — هنا تتحول لاستعلامات قاعدة بيانات بعدين
src/lib/site.js         الروابط، عناوين الصفحات، الأوصاف، الأرقام العربية
src/layouts/Base.astro  الهيدر والفوتر والـhead
src/components/         كل مكوّن مسؤول عن حاجة واحدة (هيدر، فوتر، كارت مادة، خيارات السؤال، التدريب، البحث…)
src/pages/              الصفحات: الرئيسية، المادة، الباب، الورقة، السؤال، التدريب، البحث، sitemap وrobots
src/styles/global.css   التصميم كله في ملف واحد
public/                 الخطوط والأيقونة
```

## إضافة سؤال

زوّد كائن في `QUESTIONS` جوه `src/data/content.js` بنفس الحقول:
`id, subject, ch, paper, qno, type, text, choices, answer, steps, final` واختياري `fig`.

الصفحات كلها بتتولد من الملف ده، فمش محتاج تلمس أي صفحة.

## السنة والباب

كل ورقة في `PAPERS` ليها `year`. صفحة الباب بتعرض كل أسئلة الباب من كل الأوراق والسنوات،
وفيها فلتر سنة فوق قايمة الأسئلة (لينكات `?year=`)، وكل سطر سؤال بيحمل السنة والورقة.

## ملاحظات

- مفيش حسابات ولا تسجيل. تقدم التدريب بيتحفظ في متصفح الطالب (localStorage).
- البحث شغال من غير سيرفر: بيقرا `/search-index.json` اللي بيتولد وقت البناء.

## المحتوى: من ملفات الأسئلة إلى سوبابيز

الأسئلة بتتخزن في سوبابيز، والموقع بيقراها وقت البناء. لو المتغيرات مش موجودة، بيرجع
للملفات المحلية، فمفيش بناء بيتوقف بسبب الداتابيز.

```
src/data/questions/*.json   ملفات الأسئلة الخام (الاحتياطي المحلي)
tools/load-supabase.py      يحوّل الملفات لصفوف الجداول ويطبع تقرير لكل مادة (dry run)
tools/post-supabase.py      يرفع الصفوف على سوبابيز بالترتيب: مواد ← أوراق ← أبواب ← أسئلة
tools/fetch-content.mjs     بينده قبل البناء، بيسحب المحتوى ويكتب src/data/supabase/index.js
```

### تشغيل التحميل

```bash
python3 tools/load-supabase.py                    # تقرير بس، مفيش كتابة
python3 tools/post-supabase.py --key-file PATH    # الرفع (مفتاح service role من الفولت)
python3 tools/post-supabase.py --reset --key-file PATH   # يمسح الأسئلة والأوراق والأبواب ويرفع من جديد
```

### قواعد النشر

- الصفوف المعلّمة `flagged` من جامع المحتوى مش بتتنشر.
- أي سؤال بيشاور على شكل (الشكل / المقابل / موضح بالشكل / figure / diagram) ولازمه صورة
  مش مربوطة، أو الصورة اللي بيسميها مش موجودة في `public/figures/`، بيتحجز ومش بيتنشر.
- المحجوز كله بيتكتب في `content/held-back.json`، والمحجوز بسبب الشكل في
  `content/held-back-figures.csv` (مادة، ورقة، رقم السؤال، السبب، نص السؤال).

### الصور

```
public/figures/<اسم ملف الأسئلة>-<رقم السؤال>.webp     مثال: public/figures/bio_model1_2026-12.webp
```

والصف بيعرّفها كده:

```json
"image": "/figures/bio_model1_2026-12.webp",
"image_alt": "رسم تخطيطي للجهاز العصبي"
```

الصورة مقصوصة على الشكل نفسه بس، مش الصفحة كلها، وبحد أقصى 1200 بكسل عرضًا.

### الأسئلة المقالية

`key_terms` هي الكلمات اللي لازم تكون في الإجابة. الشكل المعتمد:

```json
"key_terms": { "ar": ["البناء الضوئي", "الكلوروفيل"], "en": ["photosynthesis", "chlorophyll"] }
```

القائمة العادية أو النص المفصول بفاصلة بيشتغلوا كمان. الصف اللي مفيهوش `key_terms`
بيتقيّم يدويًا من الطالب.

## Content: the physics paper merge (done, 26 Dec 2026)

Ministry physics models 1 and 2 used to be imported as three slice papers each
(`physics-batch1`..`physics-batch6`), so the site showed three papers called
«النموذج الاسترشادي الأول». They were merged in the database into
`physics_model1_2026` and `physics_model2_2026`, rows and question numbers
untouched. The empty slice rows still exist so old links resolve, and the slice
URLs redirect from `astro.config.mjs`. The build-time merge map that stood in
for this is gone: the database is the single source. Do not re-import the
slices.
