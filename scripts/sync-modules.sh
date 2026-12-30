#!/bin/bash
# Pull latest assets from each individual atlas repo into combined app.
set -e
for pair in "ares-atlas mars" "luna-atlas moon" "mercury-atlas mercury" "rhea-atlas rhea"; do
  set -- $pair
  rm -rf /tmp/$1 && git clone --depth 1 https://github.com/Superdrizzle/$1 /tmp/$1
  rsync -a --delete /tmp/$1/app/src/main/assets/ app/src/main/assets/$2/
  echo "$1 -> $2 synced $(git -C /tmp/$1 rev-parse --short HEAD)"
done
