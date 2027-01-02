#!/bin/bash
cd /workspace/app || exit 1
for i in $(seq 1 40); do
  if grep -q "\[build\] Complete!" /tmp/build.log 2>/dev/null; then break; fi
  sleep 3
done
tail -3 /tmp/build.log
if ! grep -q "\[build\] Complete!" /tmp/build.log; then echo "BUILD NOT DONE"; exit 1; fi

# public/figures gained files after the build started, so make dist match
mkdir -p dist/figures
cp -n public/figures/*.webp dist/figures/ 2>/dev/null
echo "dist figures: $(ls dist/figures/*.webp 2>/dev/null | wc -l)"

rm -f /downloads/halha-dist.zip
(cd dist && zip -q -9 -r /downloads/halha-dist.zip .)
echo "dist zip: $(du -h /downloads/halha-dist.zip | cut -f1)"

rm -f /downloads/halha-astro-utf8-v3.zip
zip -q -9 -r /downloads/halha-astro-utf8-v3.zip . -x "node_modules/*" -x "dist/*" -x ".git/*" -x ".astro/*"
echo "source zip: $(du -h /downloads/halha-astro-utf8-v3.zip | cut -f1)"
grep -c "prov" "src/pages/[subject]/الورقة/[paper].astro" || true
