#!/bin/bash
set -e
cd /workspace/repo
git checkout -B content/supabase-2026-12-26 >/dev/null 2>&1 || true
for d in src tools content; do
  if [ -d "/workspace/app/$d" ]; then
    mkdir -p "$d"
    rsync -a --delete "/workspace/app/$d/" "$d/"
  fi
done
for f in package.json astro.config.mjs; do
  [ -f "/workspace/app/$f" ] && cp "/workspace/app/$f" "$f"
done
mkdir -p public/figures
rsync -a /workspace/app/public/figures/ public/figures/
cat > .gitignore <<'EOF'
node_modules/
dist/
.astro/
.env
EOF
git add -A
git -c user.email=agent@instinct.local -c user.name="Instinct agent" commit -q -m "Content pipeline: Supabase loader/poster, full question pages, five-option support, Latin/Arabic answer letters, paper PDF links" || echo "nothing to commit"
git status --short | head -5
echo "branch: $(git branch --show-current)"
echo "commits: $(git rev-list --count HEAD)"
echo "files changed vs main: $(git diff --name-only main | wc -l)"
