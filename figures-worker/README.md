# Worker الصور (7lha-figures)

الموقع الأساسي واقف على حد Cloudflare للخطة المجانية: **٢٠٬٠٠٠ ملف static asset لكل Worker version**.
`dist` عندنا ٢٠٬٤٨٥ ملف، منهم **٢٬٩٩٢ صورة** في `figures/`. لو الصور اتخدمت من Worker تاني على
نفس الحساب، الموقع الأساسي ينزل لـ**١٧٬٤٩٣ ملف** — تحت الحد، ومفيش أي فلوس.

## الخطوات (بالترتيب — متعكسهم)

1. **اعمل الـWorker التاني** (مرة واحدة من لوحة Cloudflare):
   - Workers & Pages → Create → Workers → Connect to Git → نفس ريبو `7lha-site`.
   - اسم الـWorker: `7lha-figures`.
   - Build command: `echo skip`
   - Deploy command: `npx wrangler deploy --config figures-worker/wrangler.jsonc`
   - Root directory: `/` (جذر الريبو).
   - بعد أول نشر هيبقى على: `https://7lha-figures.mahmedmostafa970-9ab.workers.dev`

2. **اتأكد إنه بيخدم صورة** قبل أي حاجة تانية:
   `curl -I https://7lha-figures.mahmedmostafa970-9ab.workers.dev/acc-ar-week-15-assess-1.webp`
   لازم يرجع 200 و`content-type: image/webp`.

3. **انقل الصور بره `public/`** (في ريبو الموقع):
   `git mv public/figures figures`
   ده اللي بينزّل عدد ملفات الموقع الأساسي. أي حاجة في `public/` بتتنسخ في `dist/`.

4. **ضيف الـredirect** في `public/_redirects` (سطر واحد، ديناميكي):
   ```
   /figures/* https://7lha-figures.mahmedmostafa970-9ab.workers.dev/:splat 302
   ```
   مسارات الصور في الداتابيز تفضل زي ما هي (`/figures/...`) — الـredirect هو اللي بيحوّل.

5. **بعد النشر:** اختبر ٢٠ صورة عشوائية + صور المحاسبة `acc-ar-week-15-assess-*` + صور فيزياء لغات.

## ليه الترتيب مهم
لو نقلت الصور أو ضفت الـredirect قبل ما الـWorker التاني يشتغل، كل الصور على الموقع تبقى 404.
