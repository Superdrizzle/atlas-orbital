#!/usr/bin/env bash
# Pull latest assets from each individual atlas repo into combined app.
set -euo pipefail
export GIT_TERMINAL_PROMPT=0
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR/.."

WORK="$(mktemp -d "${TMPDIR:-/tmp}/atlas-sync.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

for pair in "ares-atlas mars" "luna-atlas moon" "mercury-atlas mercury" "rhea-atlas rhea"; do
  set -- $pair
  repo="$1"
  dest="$2"
  dir="$WORK/$repo"
  rm -rf "$dir"
  cloned=0
  for attempt in 1 2 3; do
    if timeout 300 git clone --depth 1 "https://github.com/Superdrizzle/$repo.git" "$dir"; then
      cloned=1
      break
    fi
    rm -rf "$dir"
    if [ "$attempt" -eq 3 ]; then
      echo "::error::Failed to clone $repo after 3 attempts" >&2
      exit 1
    fi
    sleep $((attempt * 5))
  done
  if [ "$cloned" -ne 1 ]; then
    echo "::error::$repo clone failed" >&2
    exit 1
  fi
  src="$dir/app/src/main/assets/"
  if [ ! -d "$src" ]; then
    echo "::error::$repo has no app/src/main/assets directory" >&2
    exit 1
  fi
  mkdir -p "app/src/main/assets/$dest"
  rsync -a --delete --exclude='.git' "$src" "app/src/main/assets/$dest/"
  echo "$repo -> $dest synced $(git -C "$dir" rev-parse --short HEAD)"
done

# Re-apply tablet landscape CSS (sync overwrites mars/moon/mercury/rhea)
for dest in mars moon mercury rhea; do
  css="app/src/main/assets/$dest/css/app.css"
  if [ -f "$css" ] && ! grep -q "Tablet landscape" "$css"; then cat "$SCRIPT_DIR/tablet-landscape.css" >> "$css"; echo "tablet CSS re-applied: $dest"; fi
done

# Re-apply controller support (sync overwrites mars/moon/mercury/rhea index.html)
for dest in mars moon mercury rhea; do
  idx="app/src/main/assets/$dest/index.html"
  if [ -f "$idx" ] && ! grep -q "controller.js" "$idx"; then
    python3 -c "import sys; p=sys.argv[1]; s=open(p).read(); open(p,'w').write(s.replace('</body>','<script src=\"../controller.js\"></script></body>',1))" "$idx"
    echo "controller.js re-applied: $dest"
  fi
done

# Re-apply pin 3D terrain support (sync overwrites mars/moon/mercury/rhea index.html)
for dest in mars moon mercury rhea; do
  idx="app/src/main/assets/$dest/index.html"
  if [ -f "$idx" ] && ! grep -q "terrain3d.js" "$idx"; then
    python3 -c "import sys; p=sys.argv[1]; s=open(p).read(); open(p,'w').write(s.replace('</body>','<script src=\"../terrain3d.js\"></script></body>',1))" "$idx"
    echo "terrain3d.js re-applied: $dest"
  fi
done

# Re-apply rover driving (sync overwrites mars/moon/mercury/rhea index.html)
for dest in mars moon mercury rhea; do
  idx="app/src/main/assets/$dest/index.html"
  if [ -f "$idx" ] && ! grep -q "drive.js" "$idx"; then
    python3 -c "import sys; p=sys.argv[1]; s=open(p).read(); open(p,'w').write(s.replace('</body>','<script src=\"../drive.js\"></script></body>',1))" "$idx"
    echo "drive.js re-applied: $dest"
  fi
done

# Keep the splash page's bundled labels in step with what was just synced.
python3 "$SCRIPT_DIR/update_world_versions.py"

# Materialize the README demo video/poster. The GitHub connector pushes text
# only, so the binaries are staged as base64 parts under docs/demo/; decode
# them here (the scheduled sync runs this every 6 hours) and, in CI, commit
# the real .mp4/.jpg so the README links resolve. No build is triggered by
# this alone: the workflow only builds when app assets changed.
if ls docs/demo/*.b64.part* >/dev/null 2>&1 || ls docs/demo/*.b64 >/dev/null 2>&1; then
  for part in docs/demo/*.mp4.b64.part00; do
    [ -e "$part" ] || continue
    base="${part%.b64.part00}"
    cat "$base".b64.part* | base64 -d > "$base"
    rm -f "$base".b64.part*
    echo "demo video materialized: $base"
  done
  for b64 in docs/demo/*.jpg.b64; do
    [ -e "$b64" ] || continue
    base64 -d "$b64" > "${b64%.b64}"
    rm -f "$b64"
    echo "demo poster materialized: ${b64%.b64}"
  done
  if [ "${GITHUB_ACTIONS:-}" = "true" ]; then
    git config user.name github-actions
    git config user.email actions@github.com
    git add docs/demo
    if git commit -m "Add Atlas Orbital v1.3.1 demo video and poster"; then
      git push origin HEAD:main || echo "::warning::demo video commit push failed; will retry on next sync"
    fi
  fi
fi
