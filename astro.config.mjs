import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: process.env.SITE_URL || 'https://7lha-site.mahmedmostafa970-9ab.workers.dev',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'always' },
  // The ministry model slices became one paper each; keep the old links alive.
  redirects: {
    '/الفيزياء/الورقة/physics-batch1': '/الفيزياء/الورقة/physics_model1_2026',
    '/الفيزياء/الورقة/physics-batch2': '/الفيزياء/الورقة/physics_model1_2026',
    '/الفيزياء/الورقة/physics-batch3': '/الفيزياء/الورقة/physics_model1_2026',
    '/الفيزياء/الورقة/physics-batch4': '/الفيزياء/الورقة/physics_model2_2026',
    '/الفيزياء/الورقة/physics-batch5': '/الفيزياء/الورقة/physics_model2_2026',
    '/الفيزياء/الورقة/physics-batch6': '/الفيزياء/الورقة/physics_model2_2026',
  },
  integrations: [react()],
});
