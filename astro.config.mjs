import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';

// رقم نسخة واحد لكل بيلد. كل الصفحات بتاخده من نفس القيمة، فأي تاب قديم
// بيقدر يعرف إن الموقع اتنشر من جديد.
const BUILD_ID = Date.now().toString(36);

export default defineConfig({
  site: process.env.SITE_URL || 'https://7lha-site.mahmedmostafa970-9ab.workers.dev',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'always' },
  adapter: cloudflare({ platformProxy: { enabled: false } }),
  integrations: [react()],
  vite: { define: { __BUILD_ID__: JSON.stringify(BUILD_ID) } },
  // التحميل المسبق: صفحات الأسئلة بتتسحب قبل ما الطالب يدوس «التالي».
  // hover = أول ما الماوس/الإصبع يقرب على اللينك، tap لللمس.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
});
