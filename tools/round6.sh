#!/bin/bash
cd /workspace || exit 1
rm -rf /tmp/st4
unzip -o -q /downloads/statistics-figures-180419b8.zip -d /tmp/st4
find /tmp/st4 -name '*.webp' -exec cp {} banks/ \;
cp /downloads/figures_statistics-mapping-03ccbeee.csv maps/figures_statistics-mapping.csv
echo "stat files $(ls banks/statistics_model*.webp | wc -l)"
cd app || exit 1
python3 tools/load-supabase.py 2>&1 | grep -E "statistics |TOTAL|figures ref"
python3 tools/post-supabase.py --reset --key-file /home/sandbox/.vault/supabase-service-role-250ba7/password 2>&1 | tail -2
rm -f /home/sandbox/.vault/supabase-service-role-250ba7/password
rmdir /home/sandbox/.vault/supabase-service-role-250ba7 2>/dev/null
echo key-gone
SUPABASE_URL='https://ylsxufyurxyfojgwywbg.supabase.co' SUPABASE_ANON_KEY="$(cat /workspace/anon.key)" node tools/fetch-content.mjs 2>&1 | tail -1
cp /workspace/load-out/held-back.json content/held-back.json
ps -ef | grep "[a]stro" | awk '{print $2}' | xargs -r kill
sleep 1
setsid nohup npm run build > /tmp/build.log 2>&1 < /dev/null &
sleep 1
echo build-launched
