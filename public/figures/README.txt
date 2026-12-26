Figures for questions live here.

One file per question, named after the question id: <paper-file>-<question number>
  public/figures/bio_model1_2026-12.webp
  public/figures/chem_model3_2026-7.webp

Then reference it from the question row in src/data/questions/<file>.json:
  "image": "/figures/bio_model1_2026-12.webp",
  "image_alt": "رسم تخطيطي ل..."

webp or png, cropped to the figure only (no page margin), max width 1200px.
